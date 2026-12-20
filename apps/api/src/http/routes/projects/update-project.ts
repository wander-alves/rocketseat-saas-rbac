import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { projectSchema } from '@rbac/auth';
import { auth } from '@/http/middlewares/auth';
import { prisma } from '@/lib/prisma';
import { getUserPermissions } from '@/utils/get-user-permissions';
import { ResourceNotFoundError } from '@/http/routes/errors/resource-not-found-error';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';

async function updateProject(app: FastifyInstance) {
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .patch(
      '/organizations/:organizationSlug/projects/:projectSlug',
      {
        schema: {
          tags: ['Projects'],
          summary: 'Update project details by id.',
          security: [
            { bearerAuth: [] },
          ],
          params: z.object({
            organizationSlug: z.string(),
            projectSlug: z.string(),
          }),
          body: z.object({
            name: z.string(),
            description: z.string(),
          }),
          response: {
            204: z.null(),
          },
        },
      },
      async (request, reply)=> {
        const { organizationSlug, projectSlug } = request.params;
        const { name, description } = request.body;
        const userId = await request.getCurrentUserId();
        const { membership, organization } = await request.getUserMembership(organizationSlug);

        
        const project = await prisma.project.findUnique({
          where: {
            slug: projectSlug,
            organizationId: organization.id,
          },
        });
        
        if(!project) {
          throw new ResourceNotFoundError('This project does not exist.');
        }

        const projectAuthorization = projectSchema.parse(project);

        const { cannot } = getUserPermissions(userId, membership.role);

        if(cannot('update', projectAuthorization)) {
          throw new UnauthorizedError('Your account are not authorized to update this project.');
        }

        await prisma.project.update({
          where: {
            id: project.id,
          },
          data: {
            name, 
            description,
          }
        });

        return reply.status(204).send(null);
      }
    );
}

export { updateProject };
