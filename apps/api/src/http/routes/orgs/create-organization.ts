  import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';

import { auth } from '@/http/middlewares/auth';
import { BadRequestError } from '../errors/bad-request-error';
import { createSlug } from '@/utils/create-slug';

async function createOrganization(app: FastifyInstance) {
  app.withTypeProvider<ZodTypeProvider>()
  .register(auth)
  .post(
    '/organizations',
    {
      schema: {
        tags: ['Organizations'],
        summary: 'Crete a new organization.',
        security: [
          { bearerAuth: [] },
        ],
        body: z.object({
          name: z.string(),
          domain: z.string().optional(),
          shouldAttachUsersByDomain: z.boolean().optional(),
        }),
        response: {
          201: z.object({
            organizationId: z.uuid(),
          }),
        }
      }
    },
    async (request, reply)=> {
      const userId = await request.getCurrentUserId();
      const { name, domain, shouldAttachUsersByDomain } = request.body;
      
      if(domain) {
        const organizationByDomain = await prisma.organization.findUnique({
          where: {
            domain,
          },
        });

        if(organizationByDomain) {
          throw new BadRequestError('This domain is already registered to another organization.');
        }
      }
      
      const organization = await prisma.organization.create({
        data: {
          name,
          slug: createSlug(name),
          domain,
          shouldAttachUsersByDomain,
          ownerId: userId,
          members: {
            create: {
              userId,
              role: 'ADMIN',
            },
          },
        },
      });

      console.log(organization);

      reply.send({
        organizationId: organization.id,
      });
    }
  )
}

export { createOrganization };