"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";

const STORAGE_KEY = "forge-ai-studio.project-drafts.v1";
export const MAX_DRAFTS = 50;
export const MAX_PROMPT_LENGTH = 8000;
const EMPTY_DRAFTS: ProjectDraft[] = [];

type ProjectDraft = {
  id: string;
  title: string;
  prompt: string;
  createdAt: string;
};

type DraftSnapshot = {
  drafts: ProjectDraft[];
  error: string;
};

const EMPTY_SNAPSHOT: DraftSnapshot = { drafts: EMPTY_DRAFTS, error: "" };
let currentSnapshot: DraftSnapshot | null = null;
const subscribers = new Set<() => void>();

function isProjectDraftList(value: unknown): value is ProjectDraft[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.prompt === "string" &&
        typeof item.createdAt === "string" &&
        !Number.isNaN(Date.parse(item.createdAt)),
    )
  );
}

function getDraftSnapshot(): DraftSnapshot {
  if (typeof window === "undefined") return EMPTY_SNAPSHOT;
  if (currentSnapshot !== null) return currentSnapshot;

  try {
    const storedDrafts = window.localStorage.getItem(STORAGE_KEY);
    if (storedDrafts === null) {
      currentSnapshot = EMPTY_SNAPSHOT;
    } else {
      const parsed: unknown = JSON.parse(storedDrafts);
      if (!isProjectDraftList(parsed)) {
        throw new Error("Saved project drafts have an invalid format.");
      }
      currentSnapshot = { drafts: parsed, error: "" };
    }
  } catch (error) {
    console.error("Could not load project drafts from this browser.", error);
    currentSnapshot = {
      drafts: EMPTY_DRAFTS,
      error: "Saved drafts could not be loaded from this browser.",
    };
  }

  return currentSnapshot;
}

function notifySubscribers() {
  for (const subscriber of subscribers) subscriber();
}

function handleStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  currentSnapshot = null;
  notifySubscribers();
}

function subscribeToDrafts(subscriber: () => void) {
  subscribers.add(subscriber);
  if (subscribers.size === 1) {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    subscribers.delete(subscriber);
    if (subscribers.size === 0) {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function readCurrentDrafts(fallback: ProjectDraft[]): ProjectDraft[] {
  try {
    const storedDrafts = window.localStorage.getItem(STORAGE_KEY);
    if (storedDrafts === null) return [];
    const parsed: unknown = JSON.parse(storedDrafts);
    return isProjectDraftList(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function storageFailureMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED") {
    return "Changes not saved: this browser's storage is full. Remove a draft and try again.";
  }
  return "Changes not saved. Check browser storage permissions and try again.";
}

function saveDrafts(nextDrafts: ProjectDraft[]): string | null {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextDrafts));
  } catch (error) {
    console.error("Could not save project drafts in this browser.", error);
    return storageFailureMessage(error);
  }

  currentSnapshot = { drafts: nextDrafts, error: "" };
  notifySubscribers();
  return null;
}

function createDraftId() {
  if (typeof window.crypto?.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `draft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function titleFromPrompt(prompt: string) {
  const title = prompt.split(/\s+/).slice(0, 6).join(" ");
  return title.length > 42 ? `${title.slice(0, 39)}...` : title;
}

export function WorkspaceClient() {
  const [prompt, setPrompt] = useState("");
  const [message, setMessage] = useState("");
  const snapshot = useSyncExternalStore(
    subscribeToDrafts,
    getDraftSnapshot,
    () => EMPTY_SNAPSHOT,
  );
  const { drafts } = snapshot;

  function createDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const description = prompt.trim();
    if (!description) {
      setMessage("Describe what you want to build first.");
      return;
    }
    if (description.length > MAX_PROMPT_LENGTH) {
      setMessage(`Draft must be ${MAX_PROMPT_LENGTH.toLocaleString()} characters or fewer.`);
      return;
    }

    const currentDrafts = readCurrentDrafts(drafts);
    if (currentDrafts.length >= MAX_DRAFTS) {
      setMessage(`You can keep up to ${MAX_DRAFTS} drafts on this device. Remove a draft first.`);
      return;
    }

    const draft: ProjectDraft = {
      id: createDraftId(),
      title: titleFromPrompt(description),
      prompt: description,
      createdAt: new Date().toISOString(),
    };
    const errorMessage = saveDrafts([draft, ...currentDrafts]);
    if (errorMessage) {
      setMessage(errorMessage);
      return;
    }

    setPrompt("");
    setMessage("Draft saved on this device. AI generation is not connected yet.");
  }

  function removeDraft(id: string) {
    const currentDrafts = readCurrentDrafts(drafts);
    const updatedDrafts = currentDrafts.filter((draft) => draft.id !== id);
    if (updatedDrafts.length === currentDrafts.length) return;

    const errorMessage = saveDrafts(updatedDrafts);
    if (errorMessage) {
      setMessage(errorMessage);
      return;
    }
    setMessage("Draft removed from this device.");
  }

  function clearDrafts() {
    const currentDrafts = readCurrentDrafts(drafts);
    if (currentDrafts.length === 0) return;

    const errorMessage = saveDrafts([]);
    if (errorMessage) {
      setMessage(errorMessage);
      return;
    }
    setMessage("All drafts removed from this device.");
  }

  return (
    <section className="workspace" id="workspace">
      <div className="welcome">
        <p className="eyebrow">FORGE AI STUDIO</p>
        <h1>What do you want to build?</h1>
        <p className="subtitle">
          Describe an idea, inspect the plan, and turn it into working software.
        </p>
      </div>

      <form className="prompt-card" onSubmit={createDraft}>
        <label className="sr-only" htmlFor="project-prompt">
          Project prompt
        </label>
        <textarea
          id="project-prompt"
          value={prompt}
          maxLength={MAX_PROMPT_LENGTH}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Build a customer support dashboard with a live inbox..."
          rows={4}
        />
        <div className="prompt-actions">
          <span className="prompt-hint">Start with an idea or a project brief</span>
          <button className="send-button" type="submit" aria-label="Save project draft">
            ↑
          </button>
        </div>
      </form>
      <p className="workspace-message" role="status" aria-live="polite">
        {message ||
          snapshot.error ||
          "Drafts are saved in this browser; they are not synced to an account."}
      </p>

      <div className="section-heading">
        <h2>Recent workspaces</h2>
        <div className="section-heading-actions">
          <span className="draft-count">{drafts.length}</span>
          {drafts.length > 0 && (
            <button type="button" onClick={clearDrafts}>
              Clear all
            </button>
          )}
        </div>
      </div>
      {drafts.length > 0 ? (
        <div className="workspace-grid">
          {drafts.map((draft, index) => (
            <article className="workspace-card" key={draft.id}>
              <div className={`card-icon ${["coral", "blue", "violet"][index % 3]}`}>
                {draft.title.charAt(0).toUpperCase()}
              </div>
              <div className="workspace-card-copy">
                <h3>{draft.title}</h3>
                <p>Draft · {new Date(draft.createdAt).toLocaleDateString()}</p>
              </div>
              <button
                className="card-remove"
                type="button"
                onClick={() => removeDraft(draft.id)}
                aria-label={`Remove draft: ${draft.title}`}
              >
                ×
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-workspaces">
          <span className="empty-icon" aria-hidden="true">✦</span>
          <p>Your projects will show up here.</p>
          <span>Start with a description above. Drafts stay on this device for now.</span>
        </div>
      )}
    </section>
  );
}
