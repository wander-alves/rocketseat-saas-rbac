import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { auth } from '@/http/middlewares/auth';
import { prisma } from '@/lib/prisma';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';
import { getUserPermissions } from '@/utils/get-user-permissions';

async function removeMember(app:FastifyInstance) {
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .delete(
      '/organizations/:slug/membership/:memberId',
      {
        schema: {
          tags: ['Members'],
          summary: 'Delete member details from organization.',
          security: [
            { bearerAuth: [] },
          ],
          params: z.object({
            slug: z.string(),
            memberId: z.uuid(),
          }),
          response: {
            204: z.null(),
          },
        },
      },
      async (request, reply)=> {
        const { slug, memberId } = request.params;
        const userId = await request.getCurrentUserId();
        const { membership, organization } = await request.getUserMembership(slug);
        
        const { cannot } = getUserPermissions(userId, membership.role);

        if(cannot('delete', 'User')) { 
          throw new UnauthorizedError('Your account cannot delete this member.');
        }

        await prisma.member.delete({
          where: {
            id: memberId,
            organizationId: organization.id,
          },
        });

        return reply.status(204).send(null);
      }
    );
}

export { removeMember };
