import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { organizationSchema } from '@rbac/auth';
import { auth } from '@/http/middlewares/auth';
import { prisma } from '@/lib/prisma';
import { getUserPermissions } from '@/utils/get-user-permissions';
import { BadRequestError } from '@/http/routes/errors/bad-request-error';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';

async function transferOrganization(app: FastifyInstance) {
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .patch(
      '/organizations/:slug/owner',
      {
        schema: {
          tags: ['Organizations'],
          summary: 'Transfer organization ownership.',
          security: [
            { bearerAuth: [] },
          ],
          params: z.object({
            slug: z.string(),
          }),
          body: z.object({
            ownerId: z.uuid(),
          }),
          response: {
            204: z.null(),
          },
        },
      },
      async(request, reply)=> {
        const { slug } = request.params;
        const userId = await request.getCurrentUserId();
        const { membership, organization } = await request.getUserMembership(slug);

        const organizationAuthorization = organizationSchema.parse(organization);
        const { cannot } = getUserPermissions(userId, membership.role);

        if(cannot('transfer_ownership', organizationAuthorization)) {
          throw new UnauthorizedError('You are not authorized to transfer this organization ownership.');
        }

        const { ownerId } = request.body;

        if( ownerId === organization.ownerId) {
          throw new BadRequestError('The provided account is already organization owner.');
        }

        const organizationMember = await prisma.member.findUnique({
          where: {
            organizationId_userId: {
              userId: ownerId,
              organizationId: organization.id,
            },
          },
        });

        if(!organizationMember) {
          throw new BadRequestError('The new owner account must be a member of the organization.');
        }

        await prisma.$transaction([
          prisma.member.update({
            where: {
              organizationId_userId: {
                userId: ownerId,
                organizationId: organization.id,
              },
            },
            data: {
              role: 'ADMIN',
            },
          }),
          prisma.organization.update({
            where: {
              id: organization.id,
            },
            data: {
              ownerId,
            },
          }),
        ]);
        
        return reply.status(204).send(null);
      }
    );
}

export { transferOrganization };
