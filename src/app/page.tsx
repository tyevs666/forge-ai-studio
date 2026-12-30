export default function Home() {
  return (
    <div className="studio">
      <aside className="rail" aria-label="Primary">
        <a className="brand" href="#" aria-label="Forge AI Studio home">
          <span className="brand-mark">F</span>
          <span className="brand-name">Forge</span>
        </a>
        <nav className="rail-nav">
          <a className="rail-link active" href="#" aria-label="Workspace">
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

        <section className="workspace">
          <div className="welcome">
            <p className="eyebrow">FORGE AI STUDIO</p>
            <h1>What do you want to build?</h1>
            <p className="subtitle">Describe an idea, inspect the plan, and turn it into working software.</p>
          </div>

          <form className="prompt-card" action="#" aria-label="Create project prompt">
            <label className="sr-only" htmlFor="project-prompt">Project prompt</label>
            <textarea
              id="project-prompt"
              placeholder="Build a customer support dashboard with a live inbox..."
              rows={4}
            />
            <div className="prompt-actions">
              <div className="prompt-tools">
                <button type="button" aria-label="Attach files">＋</button>
                <button type="button" aria-label="Add context">Context</button>
              </div>
              <button className="send-button" type="submit" aria-label="Submit prompt">
                ↑
              </button>
            </div>
          </form>

          <div className="section-heading">
            <h2>Recent workspaces</h2>
            <button type="button">View all</button>
          </div>
          <div className="workspace-grid">
            <article className="workspace-card">
              <div className="card-icon coral">A</div>
              <div>
                <h3>Analytics dashboard</h3>
                <p>Updated 2 hours ago</p>
              </div>
              <button type="button" aria-label="Analytics dashboard options">•••</button>
            </article>
            <article className="workspace-card">
              <div className="card-icon blue">S</div>
              <div>
                <h3>Support portal</h3>
                <p>Updated yesterday</p>
              </div>
              <button type="button" aria-label="Support portal options">•••</button>
            </article>
            <article className="workspace-card">
              <div className="card-icon violet">W</div>
              <div>
                <h3>Workflow builder</h3>
                <p>Updated 3 days ago</p>
              </div>
              <button type="button" aria-label="Workflow builder options">•••</button>
            </article>
          </div>
        </section>
      </main>
    </div>
  );
}
