import { WorkspaceClient } from "./workspace-client";
import { auth } from "../../auth";
import { redirect } from "next/navigation";
import { logoutAction } from "./logout/actions";

export const instant = false;

export default async function Home() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="studio">
      <aside className="rail" aria-label="Primary">
        <a className="brand" href="#workspace" aria-label="Forge AI Studio home">
          <span className="brand-mark">F</span>
          <span className="brand-name">Forge</span>
        </a>
        <nav className="rail-nav">
          <a className="rail-link active" href="#workspace" aria-label="Workspace" aria-current="page">
            <span className="rail-icon" aria-hidden="true">⌂</span>
            <span>Workspace</span>
          </a>
          <button className="rail-link" type="button" disabled title="Projects (coming soon)">
            <span className="rail-icon" aria-hidden="true">◇</span>
            <span>Projects</span>
          </button>
          <button className="rail-link" type="button" disabled title="Agents (coming soon)">
            <span className="rail-icon" aria-hidden="true">✦</span>
            <span>Agents</span>
          </button>
          <button className="rail-link" type="button" disabled title="Deployments (coming soon)">
            <span className="rail-icon" aria-hidden="true">↗</span>
            <span>Deploy</span>
          </button>
        </nav>
        <div className="rail-footer">
          <form action={logoutAction}>
            <button className="avatar" type="submit" aria-label="Sign out">
              {session.user?.name?.slice(0, 2).toUpperCase() ?? "U"}
            </button>
          </form>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="project-switcher" type="button" disabled title="Project switcher (coming soon)">
            <span>
              <span className="project-kicker">Project</span>
              <strong>My workspace</strong>
            </span>
            <span aria-hidden="true">⌄</span>
          </button>
          <div className="topbar-actions">
            <span className="environment"><span className="status-dot" aria-hidden="true" /> Local</span>
            <button
              className="icon-button"
              type="button"
              disabled
              title="Notifications (coming soon)"
              aria-label="Notifications (coming soon)"
            >
              ○
            </button>
          </div>
        </header>

        <WorkspaceClient />
      </main>
    </div>
  );
}
