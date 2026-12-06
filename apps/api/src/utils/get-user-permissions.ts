import { defineAbilityFor, userSchema, type Role } from '@rbac/auth';

function getUserPermissions(userId: string, role: Role) {
  const userAuthorization = userSchema.parse({
    id: userId,
    role,
  });

  
  const userPermissions = defineAbilityFor(userAuthorization);

  return userPermissions;
}

export { getUserPermissions };
