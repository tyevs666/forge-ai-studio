import type { PoolClient } from "pg";
import { z } from "zod";

export type ProjectStatus = "active" | "archived";
export type ProjectRecord = {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  status: ProjectStatus;
  createdAt: Date;
  updatedAt: Date;
};

type ProjectRow = {
  id: string;
  organization_id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  created_at: Date;
  updated_at: Date;
};

const PROJECT_COLUMNS = "id, organization_id, name, description, status, created_at, updated_at";

export const projectStatusSchema = z.enum(["active", "archived"]);
export const projectNameSchema = z
  .string()
  .trim()
  .min(1, "Project name must contain between 1 and 120 characters.")
  .max(120, "Project name must contain between 1 and 120 characters.");
export const projectDescriptionSchema = z
  .string()
  .trim()
  .max(10_000, "Project description must not exceed 10,000 characters.");

export const createProjectSchema = z.object({
  name: projectNameSchema,
  description: projectDescriptionSchema.optional(),
});

export const updateProjectFieldsSchema = z.object({
  name: projectNameSchema.optional(),
  description: projectDescriptionSchema.optional(),
  status: projectStatusSchema.optional(),
});

export const updateProjectSchema = updateProjectFieldsSchema.refine(
  (value) => value.name !== undefined || value.description !== undefined || value.status !== undefined,
  { message: "At least one project field must be provided." },
);

export class ProjectValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectValidationError";
  }
}

function mapProject(row: ProjectRow): ProjectRecord {
  return {
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    description: row.description,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parseProjectName(value: string): string {
  const parsed = projectNameSchema.safeParse(value);
  if (!parsed.success) {
    throw new ProjectValidationError(parsed.error.issues[0]?.message ?? "Invalid project name.");
  }
  return parsed.data;
}

function parseProjectDescription(value: string): string {
  const parsed = projectDescriptionSchema.safeParse(value);
  if (!parsed.success) {
    throw new ProjectValidationError(parsed.error.issues[0]?.message ?? "Invalid project description.");
  }
  return parsed.data;
}

function parseProjectStatus(value: string): ProjectStatus {
  const parsed = projectStatusSchema.safeParse(value);
  if (!parsed.success) {
    throw new ProjectValidationError("Project status must be either active or archived.");
  }
  return parsed.data;
}

export async function listProjects(
  client: PoolClient,
  input: { organizationId: string; limit?: number },
): Promise<ProjectRecord[]> {
  const requestedLimit = input.limit ?? 50;
  const safeLimit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.trunc(requestedLimit), 1), 100)
    : 50;
  const result = await client.query<ProjectRow>(
    `SELECT ${PROJECT_COLUMNS}
     FROM projects
     WHERE organization_id = $1
     ORDER BY updated_at DESC, id DESC
     LIMIT $2`,
    [input.organizationId, safeLimit],
  );
  return result.rows.map(mapProject);
}

export async function getProject(
  client: PoolClient,
  input: { organizationId: string; projectId: string },
): Promise<ProjectRecord | null> {
  const result = await client.query<ProjectRow>(
    `SELECT ${PROJECT_COLUMNS}
     FROM projects
     WHERE id = $1 AND organization_id = $2
     LIMIT 1`,
    [input.projectId, input.organizationId],
  );
  const row = result.rows[0];
  return row ? mapProject(row) : null;
}

export async function createProject(
  client: PoolClient,
  input: { organizationId: string; actorUserId: string; name: string; description?: string },
): Promise<ProjectRecord> {
  const name = parseProjectName(input.name);
  const description = parseProjectDescription(input.description ?? "");
  const result = await client.query<ProjectRow>(
    `INSERT INTO projects(organization_id, created_by, name, description)
     VALUES ($1, $2, $3, $4)
     RETURNING ${PROJECT_COLUMNS}`,
    [input.organizationId, input.actorUserId, name, description],
  );
  return mapProject(result.rows[0]);
}

export async function updateProject(
  client: PoolClient,
  input: {
    organizationId: string;
    projectId: string;
    name?: string;
    description?: string;
    status?: string;
  },
): Promise<ProjectRecord | null> {
  if (input.name === undefined && input.description === undefined && input.status === undefined) {
    throw new ProjectValidationError("At least one project field must be provided.");
  }

  const values: unknown[] = [input.organizationId, input.projectId];
  const assignments: string[] = [];
  if (input.name !== undefined) {
    values.push(parseProjectName(input.name));
    assignments.push(`name = $${values.length}`);
  }
  if (input.description !== undefined) {
    values.push(parseProjectDescription(input.description));
    assignments.push(`description = $${values.length}`);
  }
  if (input.status !== undefined) {
    values.push(parseProjectStatus(input.status));
    assignments.push(`status = $${values.length}`);
  }
  assignments.push("updated_at = now()");

  const result = await client.query<ProjectRow>(
    `UPDATE projects
     SET ${assignments.join(", ")}
     WHERE id = $2 AND organization_id = $1
     RETURNING ${PROJECT_COLUMNS}`,
    values,
  );
  const row = result.rows[0];
  return row ? mapProject(row) : null;
}

export async function lockProjectForDelete(
  client: PoolClient,
  input: { organizationId: string; projectId: string },
): Promise<boolean> {
  const result = await client.query("SELECT 1 FROM projects WHERE id = $1 AND organization_id = $2 FOR UPDATE", [
    input.projectId,
    input.organizationId,
  ]);
  return (result.rowCount ?? 0) > 0;
}

export async function deleteProject(
  client: PoolClient,
  input: { organizationId: string; projectId: string },
): Promise<boolean> {
  const result = await client.query("DELETE FROM projects WHERE id = $1 AND organization_id = $2", [
    input.projectId,
    input.organizationId,
  ]);
  return (result.rowCount ?? 0) > 0;
}
