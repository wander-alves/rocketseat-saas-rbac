import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { auth } from '@/http/middlewares/auth';
import { prisma } from '@/lib/prisma';
import { getUserPermissions } from '@/utils/get-user-permissions';
import { BadRequestError } from '@/http/routes/errors/bad-request-error';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';
import { roleSchema } from '@rbac/auth';

async function createInvite(app: FastifyInstance) {
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .post(
      '/organizations/:slug/invites',
      {
        schema: {
          tags: ['Invites'],
          summary: 'Create a member invite for an organization.',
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
            201: z.object({
              inviteId: z.uuid(),
            }),
          },
        },
      },
      async (request, reply)=> { 
        const { slug } = request.params;
        const userId = await request.getCurrentUserId();
        const { membership, organization } = await request.getUserMembership(slug);
      
        const { cannot } = getUserPermissions(userId, membership.role);
        
        if(cannot('create', 'Invite')) {
          throw new UnauthorizedError('You are not authorized to create new invites.');
        }

        const { email, role } = request.body;
        const [, domain] = email.split('@');

        if(
          organization.shouldAttachUsersByDomain
          && email === organization.domain
        ) {
          throw new BadRequestError(
            `Users with '${domain}' domain will join your organization automatically on login.`,
          );
        }
        
        const isEmailAlreadyInvited = await prisma.invite.findUnique({
          where: {
            email_organizationId: {
              email,
              organizationId: organization.id,
            },
          },
        });

        if(isEmailAlreadyInvited) {
          throw new BadRequestError('This email is already invited.');
        }

        const hasEmailMember = await prisma.member.findFirst({
          where: {
            organizationId: organization.id,
            user: {
              email,
            },
          },
        });

        if(hasEmailMember) {
          throw new BadRequestError(
            'A member with this email already belongs to your organization.',
          );
        }

        const invite = await prisma.invite.create({
          data: {
            organizationId: organization.id,
            email,
            role,
            authorId: userId,
          },
        });

        return reply.status(201).send({
          inviteId: invite.id,
        });
      }
    );
}

export { createInvite };
