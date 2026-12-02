"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function RunPipelineButton() {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function run() {
    setRunning(true);
    setResult(null);
    try {
      const res = await fetch("/api/pipeline", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setResult(`Fetched ${data.fetched} items · processed ${data.processed} new · ${data.errors} errors`);
        router.refresh();
      } else {
        setResult(`Failed: ${data.error}`);
      }
    } catch {
      setResult("Network error while running pipeline.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div>
      <button
        onClick={run}
        disabled={running}
        className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
      >
        {running ? "Running pipeline…" : "Run ingestion pipeline"}
      </button>
      {result && <p className="mt-2 text-sm text-slate-600">{result}</p>}
    </div>
  );
}

export function AddSourceForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [rssUrl, setRssUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setError(null);
    try {
      const res = await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, rssUrl }),
      });
      if (res.ok) {
        setName("");
        setRssUrl("");
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error ?? "Failed to add source");
      }
    } catch {
      setError("Network error");
    } finally {
      setAdding(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Source name"
          className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />
        <input
          value={rssUrl}
          onChange={(e) => setRssUrl(e.target.value)}
          placeholder="RSS feed URL"
          className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={adding || !name || !rssUrl}
          className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
        >
          Add
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

export function StatusButtons({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function setStatus(next: string) {
    setBusy(true);
    try {
      await fetch(`/api/articles/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex gap-1">
      {status !== "PUBLISHED" && (
        <button
          onClick={() => setStatus("PUBLISHED")}
          disabled={busy}
          className="rounded bg-emerald-600 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-500"
        >
          Publish
        </button>
      )}
      {status !== "REJECTED" && (
        <button
          onClick={() => setStatus("REJECTED")}
          disabled={busy}
          className="rounded border border-red-300 px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
        >
          Reject
        </button>
      )}
      {status === "REJECTED" && (
        <button
          onClick={() => setStatus("PENDING")}
          disabled={busy}
          className="rounded border border-slate-300 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
        >
          Restore
        </button>
      )}
    </div>
  );
}
