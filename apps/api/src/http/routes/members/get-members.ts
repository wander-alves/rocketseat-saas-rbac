import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { auth } from '@/http/middlewares/auth';
import { getUserPermissions } from '@/utils/get-user-permissions';
import { prisma } from '@/lib/prisma';
import { roleSchema } from '@rbac/auth';
import { UnauthorizedError } from '../errors/unauthorized-error';

async function getMembers(app: FastifyInstance) {
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .get(
      '/organizations/:slug/members',
      {
        schema: {
          tags: ['Members'],
          summary: 'Get organization members.',
          params: z.object({
            slug: z.string(),
          }),
          response: {
            200: z.object({
              members: z.array(z.object({
              id: z.uuid(),
              role: roleSchema,
              userId: z.uuid(),
              name: z.string().nullable(),
              avatarUrl: z.url().nullable(),
            })),
          })
          },
        },
      },
      async (request, reply)=> {
        const { slug } = request.params;
        const userId = await request.getCurrentUserId();
        const { membership, organization } = await request.getUserMembership(slug);
        
        const { cannot } = getUserPermissions(userId, membership.role);

        if(cannot('get', 'User')) { 
          throw new UnauthorizedError('Your account cannot list this organization members.');
        }

        const membersQuery = await prisma.member.findMany({
          where: {
            organizationId: organization.id,
          },
          select: {
            id: true,
            role: true,
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: {
            role: 'asc',
          },
        });

        const members = membersQuery.map(({ user: {id: userId, ...user }, ...member})=> {
          return { 
            ...user,
            ...member,
            userId,
          };
        });

        return reply.status(200).send({
          members,
        });
      },
    );
}

export { getMembers };
