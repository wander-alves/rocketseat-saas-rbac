import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z }  from 'zod';

import { auth } from '@/http/middlewares/auth';
import { prisma } from '@/lib/prisma';
import { ResourceNotFoundError } from '@/http/routes/errors/resource-not-found-error';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';


async function acceptInvite(app: FastifyInstance) {
	app
		.withTypeProvider<ZodTypeProvider>()
		.register(auth)
		.post(
			'/invites/:inviteId/accept',
			{
				schema: {
					tags: ['Invites'],
					summary: 'Accept organization invite',
					security: [
						{ bearerAuth: [] },
					],
					params: z.object({
						inviteId: z.uuid(),
					}),
					response: {
						204: z.void(),
					},
				},
			},
			async (request, reply)=> {
				const userId = await request.getCurrentUserId();
				const { inviteId } = request.params;
				
				const invite = await prisma.invite.findUnique({
					where: {
						id: inviteId,
					},
				});

				if(!invite) {
					throw new ResourceNotFoundError('Invite not found.');
				}

				const user = await prisma.user.findUnique({
					where: {
						id: userId,
					},
				});

				if(!user) {
					throw new UnauthorizedError('Your account has been revoked.');
				}

				if(user.email !== invite.email) {
					throw new UnauthorizedError('This invite belongs to another user.');
				}

				await prisma.$transaction([
					prisma.member.create({
						data: {
							userId,
							organizationId: invite.organizationId,
							role: invite.role,
						},
					}),
					prisma.invite.delete({
						where: {
							id: inviteId,
						},
					}),
				]); 

				return reply.status(204).send();
			},
		);
}

export { acceptInvite };
