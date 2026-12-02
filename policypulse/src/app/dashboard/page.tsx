import { prisma } from "@/lib/prisma";
import { aiMode } from "@/lib/ai";
import { ArticleStatus } from "@prisma/client";
import { AddSourceForm, RunPipelineButton, StatusButtons } from "./actions";

export const dynamic = "force-dynamic";

const STATUS_BADGES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  REVIEWED: "bg-sky-100 text-sky-800",
  PUBLISHED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-red-100 text-red-800",
};

export default async function DashboardPage() {
  const [articles, sources, runs] = await Promise.all([
    prisma.article.findMany({
      include: { topic: true, source: true },
      orderBy: { ingestedAt: "desc" },
      take: 30,
    }),
    prisma.source.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.pipelineRun.findMany({ orderBy: { startedAt: "desc" }, take: 5 }),
  ]);

  const counts = await prisma.article.groupBy({
    by: ["status"],
    _count: { status: true },
  });
  const countFor = (s: ArticleStatus) => counts.find((c) => c.status === s)?._count.status ?? 0;

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Editor Dashboard</h1>
      <p className="mt-1 text-slate-600">
        Manage sources, run the AI pipeline, and review articles before they go live. AI engine:{" "}
        <span className="font-medium text-blue-600">{aiMode() === "ilmu" ? "ILMU API" : "offline heuristics"}</span>
      </p>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["PENDING", "REVIEWED", "PUBLISHED", "REJECTED"] as ArticleStatus[]).map((s) => (
          <div key={s} className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-2xl font-bold">{countFor(s)}</p>
            <span className={`mt-1 inline-block rounded px-2 py-0.5 text-xs font-medium ${STATUS_BADGES[s]}`}>
              {s.toLowerCase()}
            </span>
          </div>
        ))}
      </div>

      {/* Pipeline controls */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold">Ingestion pipeline</h2>
          <RunPipelineButton />
          {runs.length > 0 && (
            <ul className="mt-4 space-y-1 text-xs text-slate-500">
              {runs.map((r) => (
                <li key={r.id}>
                  Run #{r.id} — {r.startedAt.toLocaleString()} · fetched {r.fetched}, processed {r.processed}
                  {r.errors > 0 && `, ${r.errors} errors`}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold">News sources ({sources.length})</h2>
          <AddSourceForm />
          <ul className="mt-4 space-y-1 text-sm">
            {sources.map((s) => (
              <li key={s.id} className="flex items-center justify-between">
                <span>
                  {s.name} <span className="text-xs text-slate-400">{s.rssUrl}</span>
                </span>
                <span className={s.active ? "text-xs text-emerald-600" : "text-xs text-slate-400"}>
                  {s.active ? "active" : "paused"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Review queue */}
      <section className="mt-8">
        <h2 className="mb-3 font-semibold">Review queue (latest 30)</h2>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2">Article</th>
                <th className="px-4 py-2">Topic</th>
                <th className="px-4 py-2">Bias</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((a) => (
                <tr key={a.id} className="border-b border-slate-100 last:border-0">
                  <td className="max-w-md px-4 py-2">
                    <a href={`/article/${a.id}`} className="line-clamp-1 text-blue-700 hover:underline">
                      {a.title}
                    </a>
                    <span className="block text-xs text-slate-400">{a.source.name}</span>
                  </td>
                  <td className="px-4 py-2 text-xs">{a.topic?.name ?? "—"}</td>
                  <td className="px-4 py-2 text-xs">
                    {a.biasScore !== null ? a.biasScore.toFixed(2) : "—"}
                  </td>
                  <td className="px-4 py-2">
                    <span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_BADGES[a.status]}`}>
                      {a.status.toLowerCase()}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <StatusButtons id={a.id} status={a.status} />
                  </td>
                </tr>
              ))}
              {articles.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No articles yet — add a source and run the pipeline.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
