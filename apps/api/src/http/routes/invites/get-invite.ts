import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import { ResourceNotFoundError } from '@/http/routes/errors/resource-not-found-error';
import { roleSchema } from '@rbac/auth';

async function getInvite(app: FastifyInstance) {
  app
    .withTypeProvider<ZodTypeProvider>()
    .get(
      '/invites/:inviteId',
      {
        schema: {
          tags: ['Invites'],
          summary: 'Get invite details.',
          params: z.object({
            inviteId: z.string(),
          }),
          response: {
            200: z.object({
              invite: z.object({
                id: z.uuid(),
                email: z.string(),
                role: roleSchema,
                createdAt: z.date(),
                authorName: z.string().nullable(),
                authorAvatarUrl: z.string().nullable(),
                organizationName: z.string(),
              }),
            }),
          },
        },
      },
      async (request, reply)=> {
        const { inviteId } = request.params;
        
        const queryResult = await prisma.invite.findUnique({
          where: {
            id: inviteId,
          },
          select: {
            id: true,
            email: true,
            role: true,
            createdAt: true,
            author: {
              select: {
                name: true,
                avatarUrl: true,
              },
            },
            organization: {
              select: {
                name: true,
              },
            },
          },
        });

        if(!queryResult) {
          throw new ResourceNotFoundError('Invite not found.');
        }

        const invite = {
          id: queryResult.id,
          email: queryResult.email,
          role: queryResult.role,
          createdAt: queryResult.createdAt,
          authorName: queryResult.author.name,
          authorAvatarUrl: queryResult.author.avatarUrl,
          organizationName: queryResult.organization.name,
        };

        return reply.status(200).send({
          invite,
        });
      }
    );
}

export { getInvite };
