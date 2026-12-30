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
        <a className="brand" href="#" aria-label="Forge AI Studio home">
          <span className="brand-mark">F</span>
          <span className="brand-name">Forge</span>
        </a>
        <nav className="rail-nav">
          <a className="rail-link active" href="#workspace" aria-label="Workspace">
            <span className="rail-icon">⌂</span><span>Workspace</span>
          </a>
          <a className="rail-link" href="#" aria-label="Projects">
            <span className="rail-icon">◇</span><span>Projects</span>
          </a>
          <a className="rail-link" href="#" aria-label="Agents">
            <span className="rail-icon">✦</span><span>Agents</span>
          </a>
          <a className="rail-link" href="#" aria-label="Deployments">
            <span className="rail-icon">↗</span><span>Deploy</span>
          </a>
        </nav>
        <div className="rail-footer">
          <form action={logoutAction}>
            <button className="avatar" type="submit" aria-label="Sign out">{session.user?.name?.slice(0,2).toUpperCase() ?? "U"}</button>
          </form>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button className="project-switcher" type="button">
            <span><span className="project-kicker">Project</span><strong>My workspace</strong></span>
            <span aria-hidden="true">⌄</span>
          </button>
          <div className="topbar-actions">
            <span className="environment"><span className="status-dot" /> Local</span>
            <button className="icon-button" type="button" aria-label="Notifications">○</button>
          </div>
        </header>
        <WorkspaceClient />
      </main>
    </div>
  );
}
