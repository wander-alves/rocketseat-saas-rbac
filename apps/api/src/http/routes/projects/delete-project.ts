import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { projectSchema } from '@rbac/auth';

import { getUserPermissions } from '@/utils/get-user-permissions';
import { auth } from '@/http/middlewares/auth';
import { prisma } from '@/lib/prisma';

import { ResourceNotFoundError } from '@/http/routes/errors/resource-not-found-error';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';

async function deleteProject(app: FastifyInstance) { 
  app
    .withTypeProvider<ZodTypeProvider>()
    .register(auth)
    .delete(
      '/organizations/:slug/projects/:projectId',
      {
        schema: {
          tags: ['Projects'],
          summary: 'Delete organization project by id.',
          security: [
            { bearerAuth: [] },
          ],
          params: z.object({
            slug: z.string(),
            projectId: z.uuid(),
          }),
          response: {
            204: z.null(),
          },
        },
      },
      async (request,  reply)=> {
        const { slug, projectId } = request.params;
        const userId = await request.getCurrentUserId();
        const { membership, organization } = await request.getUserMembership(slug)

        const project = await prisma.project.findUnique({
          where: {
            id: projectId,
            organizationId: organization.id,
          },
        });

        if(!project) {
          throw new ResourceNotFoundError('This project does not exist.');
        }

        const projectAuthorization = projectSchema.parse(project);
        
        const { cannot } = getUserPermissions(userId, membership.role);
        
        if(cannot('delete', projectAuthorization)) {
          throw new UnauthorizedError('Your account are not authorized to delete this project.');
        }

        await prisma.project.delete({
          where: {
            id: projectId,
          },
        });

        return reply.status(204).send(null);
      }
    );
}

export { deleteProject };
