import assert from "node:assert/strict";
import test from "node:test";
import {assertOrganizationPermission,hasOrganizationPermission} from "../src/server/auth/authorization";
test("owners can perform all organization and project actions",()=>{assert.equal(hasOrganizationPermission("owner","organization:delete"),true);assert.equal(hasOrganizationPermission("owner","ownership:transfer"),true);assert.equal(hasOrganizationPermission("owner","project:delete"),true);});
test("admins can manage members but cannot delete organizations or transfer ownership",()=>{assert.equal(hasOrganizationPermission("admin","membership:manage"),true);assert.equal(hasOrganizationPermission("admin","organization:delete"),false);assert.equal(hasOrganizationPermission("admin","ownership:transfer"),false);});
test("members cannot administer organizations or delete projects",()=>{assert.equal(hasOrganizationPermission("member","project:read"),true);assert.equal(hasOrganizationPermission("member","project:create"),true);assert.equal(hasOrganizationPermission("member","project:delete"),false);assert.equal(hasOrganizationPermission("member","membership:manage"),false);});
test("assertion rejects a permission not granted to the role",()=>{assert.throws(()=>assertOrganizationPermission("member","organization:update"),/Forbidden/);});
