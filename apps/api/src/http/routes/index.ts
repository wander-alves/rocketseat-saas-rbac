import type { FastifyInstance } from 'fastify';

import { createAccount } from '@/http/routes/auth/create-account';
import { authenticateWithPassword } from '@/http/routes/auth/authenticate-with-password';
import { getProfile } from '@/http/routes/auth/get-profile';
import { recoveryPassword } from '@/http/routes/auth/recovery-password';
import { resetPassword } from '@/http/routes/auth/reset-password';
import { authenticateWithGithub } from '@/http/routes/auth/authenticate-with-github';
import { createOrganization } from '@/http/routes/orgs/create-organization';
import { getMembership } from '@/http/routes/orgs/get-membership';

function routes(app: FastifyInstance) {
  app.register(createAccount);
  app.register(authenticateWithPassword);
  app.register(authenticateWithGithub);
  app.register(getProfile);
  app.register(recoveryPassword);
  app.register(resetPassword);
  app.register(createOrganization);
  app.register(getMembership);
}

export { routes }