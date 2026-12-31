-- Allow an authenticated user (app.current_user_id only) to read organizations
-- where they hold an active membership, so the app can list a user's organizations.
-- Tenant-context reads continue to be governed by organizations_tenant_isolation.
CREATE POLICY organizations_member_read ON organizations FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM organization_memberships m
    WHERE m.organization_id = organizations.id
      AND m.user_id = app_current_user_id()
      AND m.status = 'active'
  )
);
