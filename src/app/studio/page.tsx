import { AppShell } from "../_components/app-shell";
import { CodeStudioClient } from "./code-studio-client";

export const instant = false;

export default function StudioPage() {
  return (
    <AppShell activeNav="studio" topbarKicker="Code Studio" topbarTitle="Projects & files">
      <CodeStudioClient />
    </AppShell>
  );
}
