CREATE FUNCTION enforce_organization_has_active_owner() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  target_org uuid;
  org_ids uuid[];
BEGIN
  IF TG_OP = 'DELETE' THEN
    org_ids := ARRAY[OLD.organization_id];
  ELSIF OLD.organization_id = NEW.organization_id THEN
    org_ids := ARRAY[NEW.organization_id];
  ELSE
    org_ids := ARRAY[OLD.organization_id, NEW.organization_id];
  END IF;

  FOREACH target_org IN ARRAY org_ids LOOP
    IF NOT EXISTS (SELECT 1 FROM organizations WHERE id = target_org) THEN
      CONTINUE;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM organization_memberships
      WHERE organization_id = target_org AND role = 'owner' AND status = 'active'
    ) THEN
      RAISE EXCEPTION 'Organization must have at least one active owner.' USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;
  RETURN COALESCE(NEW, OLD);
END;
$$;
CREATE CONSTRAINT TRIGGER organization_memberships_require_owner
AFTER INSERT OR UPDATE OR DELETE ON organization_memberships
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION enforce_organization_has_active_owner();
