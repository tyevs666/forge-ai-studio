# Code Studio UI Mockups

Design mockups for the Code Studio workflow, styled to match the existing Forge shell (`#f7f7f5` canvas, `#fbfbf9` rail/panels, `#181817` ink, `#ff6b45` accent, Arial UI text, monospace code/terminal).

- [`code-studio-editor.svg`](code-studio-editor.svg) — Desktop workspace: left Forge rail, project file explorer, tabbed code editor with AI inline suggestion, sandbox terminal, project-aware assistant, and live preview panel.
- [`code-studio-workflow.svg`](code-studio-workflow.svg) — End-to-end workflow from Describe → Plan → Generate → Edit → Test → Preview → Approve → Deploy, including test/preview feedback loops and the control-plane / broker / sandbox security boundary.

## Design notes
- **Shell continuity:** Code Studio is an active item in the existing left rail; project switcher, environment pill and avatar stay in the top bar.
- **Sandbox truthfulness:** terminal and preview are visibly labeled as sandboxed/ephemeral and tenant-scoped; commands run outside the Next.js process through a broker.
- **Review first:** generated changes appear as a plan and diffs; deploy requires explicit approval after tests and preview.
- **Status cues:** orange marks the active Code Studio navigation and current workflow step; green marks saved/passing states; muted gray marks secondary actions.
- **Accessibility:** status is communicated with text labels in addition to color; interactive controls use clear verb labels (`Apply`, `Skip`, `Open preview`).

Mockups are static design references; see [`../CODE_STUDIO.md`](../CODE_STUDIO.md) for the architecture and phased implementation plan.
