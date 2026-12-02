import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { roleSchema } from '@rbac/auth';

import { auth } from '@/http/middlewares/auth';
import { prisma } from '@/lib/prisma';

async function getOrganizations(app: FastifyInstance) { 
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .get(
      '/organizations',
      {
        schema:  {
          tags: ['Organizations'],
          summary: 'List member organizations.',
          security: [
            { bearerAuth: [] }
          ],
          response: {
            200: z.object({
              organizations: z.array(
                z.object({
                  id: z.uuid(),
                  name: z.string(),
                  slug: z.string(),
                  domain: z.string().nullable(),
                  avatarUrl: z.string().nullable(),
                  role: roleSchema,
                }),
              ),
            }),
          },
        },
      },
      async (request, reply)=> {
        const userId = await request.getCurrentUserId();

        const memberOrganizations = await prisma.organization.findMany({
          where: {
            members: {
              some: {
                userId,
              },
            },
          },
          select: {
            id: true,
            name: true,
            slug: true,
            domain: true,
            avatarUrl: true,
            members: {
              select: {
                role: true,
              },
            },
          },
        });

        const organizations = memberOrganizations.map(({members, ...org})=> {
          return {
            ...org,
            role: members[0].role,
          }
        });

        return reply.send({
          organizations,
        });
      }
    );
}
export { getOrganizations }