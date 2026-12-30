"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";

const STORAGE_KEY = "forge-ai-studio.project-drafts.v1";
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

function subscribeToDrafts(subscriber: () => void) {
  subscribers.add(subscriber);
  function handleStorage(event: StorageEvent) {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    currentSnapshot = null;
    notifySubscribers();
  }
  window.addEventListener("storage", handleStorage);

  return () => {
    subscribers.delete(subscriber);
    window.removeEventListener("storage", handleStorage);
  };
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

    const draft: ProjectDraft = {
      id: window.crypto.randomUUID(),
      title: titleFromPrompt(description),
      prompt: description,
      createdAt: new Date().toISOString(),
    };
    const updatedDrafts = [draft, ...drafts];

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedDrafts));
    } catch (error) {
      console.error("Could not save the project draft in this browser.", error);
      setMessage("Draft not saved. Check browser storage permissions and try again.");
      return;
    }

    currentSnapshot = { drafts: updatedDrafts, error: "" };
    notifySubscribers();
    setPrompt("");
    setMessage("Draft saved on this device. AI generation is not connected yet.");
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
        <span className="draft-count">{drafts.length}</span>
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
