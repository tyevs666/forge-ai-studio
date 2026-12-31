import { AppShell } from "./_components/app-shell";
import { WorkspaceClient } from "./workspace-client";

export const instant = false;

export default function Home() {
  return (
    <AppShell activeNav="workspace" topbarKicker="Project" topbarTitle="My workspace">
      <WorkspaceClient />
    </AppShell>
  );
}
