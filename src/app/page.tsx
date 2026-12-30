import { WorkspaceClient } from "./workspace-client";

export default function Home() {
  return (
    <div className="studio">
      <aside className="rail" aria-label="Primary">
        <a className="brand" href="#" aria-label="Forge AI Studio home">
          <span className="brand-mark">F</span>
          <span className="brand-name">Forge</span>
        </a>
        <nav className="rail-nav">
          <a className="rail-link active" href="#workspace" aria-label="Workspace">
            <span className="rail-icon">⌂</span>
            <span>Workspace</span>
          </a>
          <a className="rail-link" href="#" aria-label="Projects">
            <span className="rail-icon">◇</span>
            <span>Projects</span>
          </a>
          <a className="rail-link" href="#" aria-label="Agents">
            <span className="rail-icon">✦</span>
            <span>Agents</span>
          </a>
          <a className="rail-link" href="#" aria-label="Deployments">
            <span className="rail-icon">↗</span>
            <span>Deploy</span>
          </a>
        </nav>
        <div className="rail-footer">
          <button className="avatar" type="button" aria-label="Open account menu">TS</button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="project-switcher" type="button">
            <span>
              <span className="project-kicker">Project</span>
              <strong>My workspace</strong>
            </span>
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
