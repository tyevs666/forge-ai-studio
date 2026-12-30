export type OrganizationRole="owner"|"admin"|"member";
export type OrganizationAction="organization:read"|"organization:update"|"organization:delete"|"membership:manage"|"ownership:transfer"|"project:read"|"project:create"|"project:update"|"project:delete";
const permissions:Record<OrganizationRole,ReadonlySet<OrganizationAction>>={
 owner:new Set(["organization:read","organization:update","organization:delete","membership:manage","ownership:transfer","project:read","project:create","project:update","project:delete"]),
 admin:new Set(["organization:read","organization:update","membership:manage","project:read","project:create","project:update","project:delete"]),
 member:new Set(["organization:read","project:read","project:create","project:update"]),
};
export function hasOrganizationPermission(role:OrganizationRole,action:OrganizationAction):boolean{return permissions[role].has(action);}
export function assertOrganizationPermission(role:OrganizationRole,action:OrganizationAction):void{if(!hasOrganizationPermission(role,action))throw new Error("Forbidden: organization permission required.");}
