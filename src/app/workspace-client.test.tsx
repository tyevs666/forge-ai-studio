import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const STORAGE_KEY = "forge-ai-studio.project-drafts.v1";

type Draft = {
  id: string;
  title: string;
  prompt: string;
  createdAt: string;
};

function makeDraft(index: number): Draft {
  return {
    id: `draft-${index}`,
    title: `Draft ${index}`,
    prompt: `Build project number ${index}`,
    createdAt: "2026-12-30T12:00:00.000Z",
  };
}

async function renderWorkspace() {
  vi.resetModules();
  const workspaceModule = await import("./workspace-client");
  const WorkspaceClient = workspaceModule.WorkspaceClient;
  const view = render(<WorkspaceClient />);
  return { ...view, workspaceModule };
}

function storedDrafts(): Draft[] {
  return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as Draft[];
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("WorkspaceClient project drafts", () => {
  it("creates a draft and reloads it from localStorage", async () => {
    const user = userEvent.setup();
    const first = await renderWorkspace();

    await user.type(
      screen.getByLabelText("Project prompt"),
      "Build a customer support dashboard with a live inbox",
    );
    await user.click(screen.getByRole("button", { name: "Save project draft" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Draft saved on this device. AI generation is not connected yet.",
    );
    expect(screen.getByRole("heading", { name: "Build a customer support dashboard with" })).toBeInTheDocument();
    expect(storedDrafts()).toHaveLength(1);
    first.unmount();

    await renderWorkspace();
    expect(screen.getByRole("heading", { name: "Build a customer support dashboard with" })).toBeInTheDocument();
  });

  it("reports malformed saved data instead of crashing", async () => {
    window.localStorage.setItem(STORAGE_KEY, "{not-json");
    await renderWorkspace();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Saved drafts could not be loaded from this browser.",
    );
    expect(screen.queryByRole("heading", { name: "Recent workspaces" })).toBeInTheDocument();
  });

  it("rejects saved drafts with an invalid item shape", async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([{ id: 1, title: "Bad" }]));
    await renderWorkspace();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Saved drafts could not be loaded from this browser.",
    );
  });

  it("explains when browser storage is full", async () => {
    const user = userEvent.setup();
    await renderWorkspace();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw Object.assign(new Error("Quota exceeded"), { name: "QuotaExceededError" });
    });

    await user.type(screen.getByLabelText("Project prompt"), "Build a dashboard");
    await user.click(screen.getByRole("button", { name: "Save project draft" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Changes not saved: this browser's storage is full. Remove a draft and try again.",
    );
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("reports a generic storage failure for non-quota errors", async () => {
    const user = userEvent.setup();
    await renderWorkspace();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage disabled");
    });

    await user.type(screen.getByLabelText("Project prompt"), "Build a dashboard");
    await user.click(screen.getByRole("button", { name: "Save project draft" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Changes not saved. Check browser storage permissions and try again.",
    );
  });

  it("removes a single draft", async () => {
    const user = userEvent.setup();
    await renderWorkspace();

    await user.type(screen.getByLabelText("Project prompt"), "First project");
    await user.click(screen.getByRole("button", { name: "Save project draft" }));
    await user.click(screen.getByRole("button", { name: "Remove draft: First project" }));

    expect(screen.getByRole("status")).toHaveTextContent("Draft removed from this device.");
    expect(screen.queryByRole("heading", { name: "First project" })).not.toBeInTheDocument();
    expect(storedDrafts()).toEqual([]);
  });

  it("clears all drafts", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([makeDraft(1), makeDraft(2)]));
    await renderWorkspace();

    expect(screen.getByRole("heading", { name: "Draft 1" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear all" }));

    expect(screen.getByRole("status")).toHaveTextContent("All drafts removed from this device.");
    expect(screen.queryByRole("heading", { name: "Draft 1" })).not.toBeInTheDocument();
    expect(storedDrafts()).toEqual([]);
  });

  it("enforces the draft count limit", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(Array.from({ length: 50 }, (_, index) => makeDraft(index))),
    );
    const { workspaceModule } = await renderWorkspace();

    expect(workspaceModule.MAX_DRAFTS).toBe(50);
    await user.type(screen.getByLabelText("Project prompt"), "One project too many");
    await user.click(screen.getByRole("button", { name: "Save project draft" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "You can keep up to 50 drafts on this device. Remove a draft first.",
    );
    expect(storedDrafts()).toHaveLength(50);
  });

  it("enforces the prompt length limit", async () => {
    const user = userEvent.setup();
    const { workspaceModule } = await renderWorkspace();
    const textarea = screen.getByLabelText("Project prompt");
    expect(textarea).toHaveAttribute("maxlength", String(workspaceModule.MAX_PROMPT_LENGTH));

    fireEvent.change(textarea, {
      target: { value: "x".repeat(workspaceModule.MAX_PROMPT_LENGTH + 1) },
    });
    await user.click(screen.getByRole("button", { name: "Save project draft" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Draft must be 8,000 characters or fewer.",
    );
  });

  it("re-reads localStorage before saving so another tab's draft is not overwritten", async () => {
    const user = userEvent.setup();
    await renderWorkspace();

    const otherTabDraft = makeDraft(99);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([otherTabDraft]));
    await user.type(screen.getByLabelText("Project prompt"), "Draft from this tab");
    await user.click(screen.getByRole("button", { name: "Save project draft" }));

    const drafts = storedDrafts();
    expect(drafts).toHaveLength(2);
    expect(drafts.map((draft) => draft.id)).toContain(otherTabDraft.id);
    expect(drafts.map((draft) => draft.title)).toContain("Draft from this tab");
  });

  it("falls back to a generated id when crypto.randomUUID is unavailable", async () => {
    const user = userEvent.setup();
    const originalCrypto = window.crypto;
    Object.defineProperty(window, "crypto", { value: {}, configurable: true });
    try {
      await renderWorkspace();
      await user.type(screen.getByLabelText("Project prompt"), "Works without randomUUID");
      await user.click(screen.getByRole("button", { name: "Save project draft" }));
    } finally {
      Object.defineProperty(window, "crypto", { value: originalCrypto, configurable: true });
    }

    expect(screen.getByRole("status")).toHaveTextContent("Draft saved on this device.");
    expect(storedDrafts()[0]?.id).toMatch(/^draft-/);
  });
});
