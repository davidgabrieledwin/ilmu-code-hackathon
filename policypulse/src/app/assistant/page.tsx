"use client";

import { useRef, useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
  citations?: { id: number; title: string; url: string }[];
};

const SUGGESTED = [
  "What did the budget announce about subsidies?",
  "What are the concerns around AI in schools?",
  "Summarize the carbon tax expansion plan.",
  "What electoral reforms were proposed?",
];

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const sessionIdRef = useRef<string | undefined>(undefined);

  async function ask(question: string) {
    if (!question.trim() || loading) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: question }]);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, sessionId: sessionIdRef.current }),
      });
      const data = await res.json();
      sessionIdRef.current = data.sessionId;
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.answer ?? data.error ?? "Something went wrong.", citations: data.citations },
      ]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Network error — please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">Ask PolicyPulse</h1>
      <p className="mt-1 text-slate-600">
        A policy research assistant grounded in the ingested article corpus. Every answer cites its sources.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        {messages.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6">
            <p className="text-sm font-medium text-slate-500">Try asking:</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTED.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700 hover:border-blue-400 hover:text-blue-700"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={`rounded-lg p-4 text-sm leading-relaxed ${
              m.role === "user" ? "ml-auto max-w-[80%] bg-blue-600 text-white" : "max-w-[90%] border border-slate-200 bg-white"
            }`}
          >
            <p className="whitespace-pre-wrap">{m.content}</p>
            {m.citations && m.citations.length > 0 && (
              <div className="mt-3 border-t border-slate-100 pt-2">
                <p className="text-xs font-medium text-slate-400">Sources:</p>
                <ul className="mt-1 space-y-1">
                  {m.citations.map((c) => (
                    <li key={c.id}>
                      <a href={c.url} className="text-xs text-blue-600 hover:underline">
                        [{c.id}] {c.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="max-w-[90%] animate-pulse rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-400">
            Searching the corpus and composing an answer…
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="sticky bottom-4 mt-6 flex gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about any policy or news story…"
          className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
        >
          Ask
        </button>
      </form>
    </div>
  );
}
