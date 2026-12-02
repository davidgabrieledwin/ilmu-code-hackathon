import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ArticleStatus, BiasLean } from "@prisma/client";

export const dynamic = "force-dynamic";

const LEAN_LABELS: Record<BiasLean, string> = {
  LEFT: "Leans Left",
  LEAN_LEFT: "Leans Left",
  CENTER: "Center",
  LEAN_RIGHT: "Leans Right",
  RIGHT: "Leans Right",
  UNKNOWN: "Not rated",
};

function biasPosition(score: number | null) {
  const pct = score === null ? 50 : Math.round(((score + 1) / 2) * 100);
  return `${pct}%`;
}

export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = await prisma.article.findUnique({
    where: { id: Number(id) },
    include: { topic: true, source: true },
  });

  if (!article || article.status === ArticleStatus.REJECTED) notFound();

  const related = article.topicId
    ? await prisma.article.findMany({
        where: { topicId: article.topicId, status: ArticleStatus.PUBLISHED, id: { not: article.id } },
        include: { source: true },
        take: 3,
        orderBy: { publishedAt: "desc" },
      })
    : [];

  return (
    <article className="mx-auto max-w-3xl">
      <Link href="/" className="text-sm text-blue-600 hover:underline">
        ← Back to feed
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        {article.topic && (
          <span
            className="rounded-full px-2 py-0.5 font-medium text-white"
            style={{ backgroundColor: article.topic.color }}
          >
            {article.topic.name}
          </span>
        )}
        <span className="text-slate-400">{article.source.name}</span>
        {article.publishedAt && (
          <span className="text-slate-400">
            {article.publishedAt.toLocaleDateString("en-MY", { year: "numeric", month: "long", day: "numeric" })}
          </span>
        )}
        {article.aiProcessed && (
          <span className="rounded bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800">AI processed</span>
        )}
      </div>

      <h1 className="mt-3 text-3xl font-bold leading-tight">{article.title}</h1>

      {article.summary && (
        <p className="mt-4 rounded-lg border-l-4 border-blue-600 bg-blue-50 p-4 text-slate-700">{article.summary}</p>
      )}

      {/* Bias meter */}
      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-2 flex items-center justify-between text-sm font-medium">
          <span>Bias placement: {LEAN_LABELS[article.biasLean]}</span>
          <span className="text-slate-400">
            score {article.biasScore?.toFixed(2) ?? "—"}
          </span>
        </div>
        <div className="relative h-2 rounded-full bg-gradient-to-r from-blue-500 via-slate-300 to-red-500">
          <div
            className="absolute -top-1 h-4 w-1.5 rounded-full bg-slate-900"
            style={{ left: biasPosition(article.biasScore) }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] uppercase tracking-wide text-slate-400">
          <span>Left</span>
          <span>Center</span>
          <span>Right</span>
        </div>
      </div>

      {article.content && (
        <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-slate-800">
          {article.content.split(/(?<=[.!?])\s+(?=[A-Z])/).reduce<string[][]>((paras, s, i) => {
            if (i % 3 === 0) paras.push([]);
            paras[paras.length - 1].push(s);
            return paras;
          }, []).map((para, i) => (
            <p key={i}>{para.join(" ")}</p>
          ))}
        </div>
      )}

      <a
        href={article.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-block text-sm text-blue-600 hover:underline"
      >
        View original source ↗
      </a>

      {related.length > 0 && (
        <section className="mt-10 border-t border-slate-200 pt-6">
          <h2 className="mb-3 font-semibold">More in {article.topic?.name}</h2>
          <ul className="space-y-2">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={`/article/${r.id}`} className="text-sm text-blue-700 hover:underline">
                  {r.title}
                </Link>
                <span className="ml-2 text-xs text-slate-400">{r.source.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
