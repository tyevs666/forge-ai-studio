export type OrganizationRole="owner"|"admin"|"member";
export type OrganizationAction="organization:read"|"organization:update"|"organization:delete"|"membership:manage"|"ownership:transfer"|"project:read"|"project:create"|"project:update"|"project:delete"|"ai:chat";
const permissions:Record<OrganizationRole,ReadonlySet<OrganizationAction>>={
 owner:new Set(["organization:read","organization:update","organization:delete","membership:manage","ownership:transfer","project:read","project:create","project:update","project:delete","ai:chat"]),
 admin:new Set(["organization:read","organization:update","membership:manage","project:read","project:create","project:update","project:delete","ai:chat"]),
 member:new Set(["organization:read","project:read","project:create","project:update","ai:chat"]),
};
export type OrganizationMembership={organizationId:string;userId:string;role:OrganizationRole};
export function hasOrganizationPermission(role:OrganizationRole,action:OrganizationAction):boolean{return permissions[role].has(action);}
export function assertOrganizationPermission(role:OrganizationRole,action:OrganizationAction):void{if(!hasOrganizationPermission(role,action))throw new Error("Forbidden: organization permission required.");}
export function assertMembershipAuthorizes(
  membership:OrganizationMembership|null|undefined,
  expected:{organizationId:string;userId:string},
  action:OrganizationAction,
):asserts membership is OrganizationMembership{
  if(!membership||membership.organizationId!==expected.organizationId||membership.userId!==expected.userId){
    throw new Error("Forbidden: active organization membership required.");
  }
  assertOrganizationPermission(membership.role,action);
}
