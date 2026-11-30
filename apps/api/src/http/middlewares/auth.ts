import { FastifyInstance } from 'fastify';
import { fastifyPlugin } from 'fastify-plugin';

import { prisma } from '@/lib/prisma';
import { UnauthorizedError } from '@/http/routes/errors/unauthorized-error';

async function authPlugin(app: FastifyInstance) {
  app.addHook('preHandler', async (request)=> {
    request.getCurrentUserId = async ()=> {
      try{
        const { sub } = await request.jwtVerify<{ sub: string }>();
        
        return sub;
      }catch {
        throw new UnauthorizedError('Invalid session token.');
      }
    }
  });
  app.addHook('preHandler', async (request)=> {
    request.getUserMembership = async (slug: string)=> {
      const userId = await request.getCurrentUserId();
      const member = await prisma.member.findFirst({
        where: {
          userId,
          organization: {
            slug,
          }
        },
        include: {
          organization: true
        }
      });

      if(!member) {
        throw new UnauthorizedError('Your account are not a member from this organization.');
      }

      const { organization, ...membership } = member;

      return {
        organization,
        membership,
      }
    }
  });
}

const auth = fastifyPlugin(authPlugin);

export { auth }