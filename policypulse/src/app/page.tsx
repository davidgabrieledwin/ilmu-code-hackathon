import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ArticleStatus, BiasLean } from "@prisma/client";
import { aiMode } from "@/lib/ai";

export const dynamic = "force-dynamic";

const LEAN_STYLES: Record<BiasLean, string> = {
  LEFT: "bg-blue-100 text-blue-800",
  LEAN_LEFT: "bg-sky-100 text-sky-800",
  CENTER: "bg-slate-100 text-slate-700",
  LEAN_RIGHT: "bg-orange-100 text-orange-800",
  RIGHT: "bg-red-100 text-red-800",
  UNKNOWN: "bg-slate-100 text-slate-500",
};

const LEAN_LABELS: Record<BiasLean, string> = {
  LEFT: "Left",
  LEAN_LEFT: "Lean Left",
  CENTER: "Center",
  LEAN_RIGHT: "Lean Right",
  RIGHT: "Right",
  UNKNOWN: "Unrated",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; q?: string }>;
}) {
  const { topic, q } = await searchParams;

  const articles = await prisma.article.findMany({
    where: {
      status: ArticleStatus.PUBLISHED,
      ...(topic ? { topic: { slug: topic } } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { summary: { contains: q } },
              { content: { contains: q } },
            ],
          }
        : {}),
    },
    include: { topic: true, source: true },
    orderBy: { publishedAt: "desc" },
    take: 50,
  });

  const topics = await prisma.topic.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <section className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Today&apos;s Political Pulse</h1>
        <p className="mt-1 text-slate-600">
          AI-ingested, summarized, and bias-scored coverage. Engine:{" "}
          <span className="font-medium text-blue-600">
            {aiMode() === "ilmu" ? "ILMU API" : "offline heuristics (no API key set)"}
          </span>
        </p>
        <form action="/" className="mt-4 flex max-w-md gap-2">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search articles…"
            className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
          <button className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500">
            Search
          </button>
        </form>
      </section>

      <nav className="mb-6 flex flex-wrap gap-2">
        <Link
          href="/"
          className={`rounded-full px-3 py-1 text-sm ${!topic ? "bg-blue-600 text-white" : "bg-white text-slate-700 hover:bg-slate-200"}`}
        >
          All
        </Link>
        {topics.map((t) => (
          <Link
            key={t.id}
            href={`/?topic=${t.slug}`}
            className={`rounded-full px-3 py-1 text-sm ${
              topic === t.slug ? "bg-blue-600 text-white" : "bg-white text-slate-700 hover:bg-slate-200"
            }`}
          >
            {t.name}
          </Link>
        ))}
      </nav>

      {articles.length === 0 ? (
        <p className="rounded border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No published articles match. Run the pipeline from the dashboard, or check back later.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {articles.map((a) => (
            <Link
              key={a.id}
              href={`/article/${a.id}`}
              className="group rounded-lg border border-slate-200 bg-white p-5 transition hover:border-blue-400 hover:shadow-sm"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                {a.topic && (
                  <span
                    className="rounded-full px-2 py-0.5 font-medium text-white"
                    style={{ backgroundColor: a.topic.color }}
                  >
                    {a.topic.name}
                  </span>
                )}
                <span className={`rounded-full px-2 py-0.5 font-medium ${LEAN_STYLES[a.biasLean]}`}>
                  {LEAN_LABELS[a.biasLean]}
                </span>
                <span className="text-slate-400">{a.source.name}</span>
                {a.publishedAt && (
                  <span className="text-slate-400">
                    {a.publishedAt.toLocaleDateString("en-MY", { month: "short", day: "numeric" })}
                  </span>
                )}
              </div>
              <h2 className="font-semibold leading-snug group-hover:text-blue-700">{a.title}</h2>
              {a.summary && <p className="mt-2 line-clamp-3 text-sm text-slate-600">{a.summary}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
