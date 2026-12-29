import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { auth } from '@/http/middlewares/auth';
import { prisma } from '@/lib/prisma';
import { getUserPermissions } from '@/utils/get-user-permissions';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';
import { roleSchema } from '@rbac/auth';

async function getInvites(app: FastifyInstance) {
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .get(
      '/organizations/:slug/invites',
      {
        schema: {
          tags: ['Invites'],
          summary: 'Get invites registered for an organization.',
          security: [
            { bearerAuth: [] },
          ],
          params: z.object({
            slug: z.string(),
          }),
          body: z.object({
            email: z.email(),
            role: roleSchema,
          }),
          response: {
            200: z.object({
              invites: z.array(z.object({
                id: z.string(),
                createdAt: z.date(),
                role: roleSchema,
                email: z.string(),
                name: z.string().nullable(),
                authorId: z.string(),
              })),
            }),
          },
        },
      },
      async (request, reply)=> { 
        const { slug } = request.params;
        const userId = await request.getCurrentUserId();
        const { membership, organization } = await request.getUserMembership(slug);
      
        const { cannot } = getUserPermissions(userId, membership.role);
        
        if(cannot('get', 'Invite')) {
          throw new UnauthorizedError('You are not authorized to list invites.');
        }

        const queryResult = await prisma.invite.findMany({
          where: {
            organizationId: organization.id,
          },
          select: {
            id: true,
            email: true,
            role: true,
            createdAt: true,
            author: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        });

        const invites = queryResult.map(({ author: { id: authorId, ...author }, ...invite})=> {
          return {
            authorId,
            ...author,
            ...invite
          }
        });
        
        return reply.status(200).send({
          invites,
        });
      }
    );
}

export { getInvites };
