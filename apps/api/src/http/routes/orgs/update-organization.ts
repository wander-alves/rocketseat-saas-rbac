import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { organizationSchema } from '@rbac/auth';

import { auth } from '@/http/middlewares/auth';
import { prisma } from '@/lib/prisma';
import { getUserPermissions } from '@/utils/get-user-permissions';
import { BadRequestError } from '@/http/routes/errors/bad-request-error';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';

async function updateOrganization(app: FastifyInstance) {
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .patch(
      '/organizations/:slug',
      {
        schema: {
          tags: ['Organizations'],
          summary: 'Update organization details by slug.',
          security: [
            { bearerAuth: [] }
          ],
          params: z.object({
            slug: z.string(),
          }),
          body: z.object({
            name: z.string(),
            domain: z.string().nullable(),
            shouldAttachUsersByDomain: z.boolean(),
          }),
          response: {
            204: z.null(),
          },
        },
      },
      async (request, reply)=> {
        const { slug } = request.params;
        const { name, domain, shouldAttachUsersByDomain } = request.body;
        
        const userId = await request.getCurrentUserId();
        const { membership, organization } = await request.getUserMembership(slug);

        const organizationAuthorization = organizationSchema.parse(organization);

        const userPermissions = getUserPermissions(userId, membership.role);

        if(!userPermissions || userPermissions.cannot('update', organizationAuthorization)) {
          throw new UnauthorizedError('Your account cannot update this organization.');
        }

        if(domain) {
          const organizationWithSameDomain = await prisma.organization.findFirst({
            where: {
              domain,
              id: {
                not: organization.id,
              },
            }
          });

          if(organizationWithSameDomain) {
            throw new BadRequestError('This domain is already registered for another organization.');
          }
        }

        await prisma.organization.update({
          where: {
            id: organization.id,
          },
          data: {
            name,
            domain,
            shouldAttachUsersByDomain,
          }
        });

        return reply.status(204).send(null);
      }
    );
}

export { updateOrganization };
