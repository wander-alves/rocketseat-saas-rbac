import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { auth } from '@/http/middlewares/auth';
import { getUserPermissions } from '@/utils/get-user-permissions';
import { prisma } from '@/lib/prisma';

import { ResourceNotFoundError } from '@/http/routes/errors/resource-not-found-error';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';

async function getProject(app: FastifyInstance) { 
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .get(
      '/organizations/:organizationSlug/projects/:projectSlug',
      {
        schema: {
          tags: ['Projects'],
          summary: 'Get project details.',
          security: [
            { bearerAuth: [] },
          ],
          params: z.object({
            organizationSlug: z.string(),
            projectSlug: z.string(),
          }),
          response: {
            200: z.object({
              project: z.object({
                id: z.uuid(),
                name: z.string(),
                slug: z.string(),
                avatarUrl: z.string().nullable(),
                ownerId: z.uuid(),
                organizationId: z.uuid(),
                description: z.string(),
                owner: z.object({
                  name: z.string().nullable(),
                  avatarUrl: z.string().nullable(),
                  email: z.email(),
                }),
              }),
            }),
          },
        },
      },
      async (request, reply)=> {
        const { organizationSlug, projectSlug } = request.params;
        const userId = await request.getCurrentUserId();
        const { membership, organization } = await request.getUserMembership(organizationSlug);

        const { cannot } = getUserPermissions(userId, membership.role);

        if(cannot('get', 'Project')) {
          throw new UnauthorizedError('Your are not allowed to access project details.');
        }

        const project = await prisma.project.findUnique({
          where: {
            slug: projectSlug,
            organizationId: organization.id,
          },
          select: {
            id: true,
            name: true,
            description: true,
            slug: true, 
            avatarUrl: true,
            ownerId: true,
            organizationId: true,
            owner: {
              select: {
                name: true,
                email: true,
                avatarUrl: true,
              }
            }
          }
        });

        if(!project) {
          throw new ResourceNotFoundError('Project not found.')
        }

        return reply.status(200).send({
          project,
        });
      }
    );
}

export { getProject };
