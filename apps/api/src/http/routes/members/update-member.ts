import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { auth } from '@/http/middlewares/auth';
import { prisma } from '@/lib/prisma';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';
import { roleSchema } from '@rbac/auth';
import { getUserPermissions } from '@/utils/get-user-permissions';

async function updateMember(app:FastifyInstance) {
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .patch(
      '/organizations/:slug/membership/:memberId',
      {
        schema: {
          tags: ['Members'],
          summary: 'Update member details from organization.',
          security: [
            { bearerAuth: [] },
          ],
          params: z.object({
            slug: z.string(),
            memberId: z.uuid(),
          }),
          body: z.object({
            role: roleSchema,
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

        if(cannot('update', 'User')) { 
          throw new UnauthorizedError('Your account cannot update this member.');
        }

        const { role } = request.body;

        await prisma.member.update({
          where: {
            id: memberId,
            organizationId: organization.id,
          },
          data: {
            role,
          },
        });

        return reply.status(204).send(null);
      }
    );
}

export { updateMember };
