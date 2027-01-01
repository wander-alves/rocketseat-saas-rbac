import type { FastifyInstance } from 'fastify';

import { createAccount } from '@/http/routes/auth/create-account';
import { authenticateWithPassword } from '@/http/routes/auth/authenticate-with-password';
import { getProfile } from '@/http/routes/auth/get-profile';
import { recoveryPassword } from '@/http/routes/auth/recovery-password';
import { resetPassword } from '@/http/routes/auth/reset-password';
import { authenticateWithGithub } from '@/http/routes/auth/authenticate-with-github';
import { createOrganization } from '@/http/routes/orgs/create-organization';
import { getMembership } from '@/http/routes/orgs/get-membership';
import { getOrganization } from '@/http/routes/orgs/get-organization';
import { getOrganizations } from '@/http/routes/orgs/get-organizations';
import { updateOrganization } from '@/http/routes/orgs/update-organization';
import { transferOrganization } from '@/http/routes/orgs/transfer-organization';
import { shutdownOrganization } from '@/http/routes/orgs/shutdown-organization';
import { createProject } from '@/http/routes/projects/create-project';
import { deleteProject } from '@/http/routes/projects/delete-project';
import { getProject } from '@/http/routes/projects/get-project';
import { getProjects } from '@/http/routes/projects/get-projects';
import { updateProject } from '@/http/routes/projects/update-project';
import { getMembers } from '@/http/routes/members/get-members';
import { updateMember } from '@/http/routes/members/update-member';
import { removeMember } from '@/http/routes/members/remove-member';
import { createInvite } from '@/http/routes/invites/create-invite';
import { getInvite } from '@/http/routes/invites/get-invite';
import { getInvites } from '@/http/routes/invites/get-invites';
import { acceptInvite } from '@/http/routes/invites/accept-invite';
import { rejectInvite } from '@/http/routes/invites/reject-invite';

function routes(app: FastifyInstance) {
  app.register(createAccount);
  app.register(authenticateWithPassword);
  app.register(authenticateWithGithub);
  app.register(recoveryPassword);
  app.register(getProfile);
  app.register(resetPassword);
  app.register(createOrganization);
  app.register(getMembership);
  app.register(getOrganization);
  app.register(getOrganizations);
  app.register(updateOrganization);
  app.register(transferOrganization);
  app.register(shutdownOrganization);
  app.register(createProject);
  app.register(deleteProject);
  app.register(getProject);
  app.register(getProjects);
  app.register(updateProject);
  app.register(getMembers);
  app.register(updateMember);
  app.register(removeMember);
  app.register(createInvite);
  app.register(getInvite);
  app.register(getInvites);
  app.register(acceptInvite);
  app.register(rejectInvite);
}

export { routes };
