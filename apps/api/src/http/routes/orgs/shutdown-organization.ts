import type { FastifyInstance } from 'fastify'; 
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { organizationSchema } from '@rbac/auth';

import { auth } from '@/http/middlewares/auth';
import { prisma } from '@/lib/prisma';
import { getUserPermissions } from '@/utils/get-user-permissions';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';

async function shutdownOrganization(app: FastifyInstance) {
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .delete(
      '/organizations/:slug',
      {
        schema: {
          tags: ['Organizations'],
          summary: 'Shutdown an organization by slug.',
          security: [
            { bearerAuth: [] },
          ],
          params: z.object({
            slug: z.string(),
          }),
          response: {
            204: z.null(),
          },
        },
      },
      async (request, reply)=> {
        const { slug } = request.params;
        const userId = await request.getCurrentUserId();
        const { membership, organization } = await request.getUserMembership(slug);
        
        const organizationAuthorization = organizationSchema.parse(organization);
        const { cannot } = getUserPermissions(userId, membership.role);

        if(cannot('delete', organizationAuthorization)) {
          throw new UnauthorizedError('Your user don not have the permission to delete this organization.');
        }

        await prisma.organization.delete({
          where: {
            id: organization.id,
          },
        });

        return reply.status(204).send(null);
      }
    );
}

export { shutdownOrganization };
