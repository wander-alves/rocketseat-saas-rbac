import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { auth } from '@/http/middlewares/auth';

import { roleSchema } from '@rbac/auth';


async function getMembership(app: FastifyInstance) {
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .get(
      '/organizations/:slug/membership',
      {
        schema: {
          tags: ['Organizations'],
          summary: 'Get user membership on organization.',
          security: [
            { bearerAuth: [] },
          ],
          params: z.object({
            slug: z.string(),
          }),
          response: {
            200: z.object({
              membership: z.object({
                id: z.uuid(),
                organizationId: z.uuid(),
                role: roleSchema,
              }),
            }),
          },
        },
      },
      async (request, reply)=> {
        const { slug } = request.params;
        const { membership } = await request.getUserMembership(slug);

        return reply.send({
          membership: {
            id: membership.id,
            organizationId: membership.organizationId,
            role: membership.role,
          }
        });
      }
    );
}

export { getMembership };