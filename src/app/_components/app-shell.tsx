import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { auth } from "../../../auth";
import { logoutAction } from "../logout/actions";

type ActiveNav = "workspace" | "studio";

export async function AppShell({
  activeNav,
  topbarKicker,
  topbarTitle,
  environmentLabel = "Local",
  children,
}: {
  activeNav: ActiveNav;
  topbarKicker: string;
  topbarTitle: string;
  environmentLabel?: string;
  children: ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="studio">
      <aside className="rail" aria-label="Primary">
        <Link className="brand" href="/" aria-label="Forge AI Studio home">
          <span className="brand-mark">F</span>
          <span className="brand-name">Forge</span>
        </Link>
        <nav className="rail-nav">
          <Link
            className={`rail-link${activeNav === "workspace" ? " active" : ""}`}
            href="/"
            aria-current={activeNav === "workspace" ? "page" : undefined}
          >
            <span className="rail-icon" aria-hidden="true">⌂</span>
            <span>Workspace</span>
          </Link>
          <button className="rail-link" type="button" disabled title="Projects (coming soon)">
            <span className="rail-icon" aria-hidden="true">◇</span>
            <span>Projects</span>
          </button>
          <Link
            className={`rail-link${activeNav === "studio" ? " active" : ""}`}
            href="/studio"
            aria-current={activeNav === "studio" ? "page" : undefined}
          >
            <span className="rail-icon" aria-hidden="true">▤</span>
            <span>Code Studio</span>
          </Link>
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
          <div className="project-switcher">
            <span>
              <span className="project-kicker">{topbarKicker}</span>
              <strong>{topbarTitle}</strong>
            </span>
          </div>
          <div className="topbar-actions">
            <span className="environment">
              <span className="status-dot" aria-hidden="true" /> {environmentLabel}
            </span>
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

        {children}
      </main>
    </div>
  );
}
