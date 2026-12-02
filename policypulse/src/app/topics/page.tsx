import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ArticleStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function TopicsPage() {
  const topics = await prisma.topic.findMany({
    orderBy: { name: "asc" },
    include: {
      articles: { where: { status: ArticleStatus.PUBLISHED } },
    },
  });

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Policy Topics</h1>
      <p className="mt-1 text-slate-600">Coverage by policy area, classified automatically by the AI pipeline.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {topics.map((t) => (
          <Link
            key={t.id}
            href={`/?topic=${t.slug}`}
            className="rounded-lg border border-slate-200 bg-white p-5 transition hover:border-blue-400 hover:shadow-sm"
          >
            <div className="mb-2 h-2 w-10 rounded-full" style={{ backgroundColor: t.color }} />
            <h2 className="font-semibold">{t.name}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {t.articles.length} article{t.articles.length === 1 ? "" : "s"}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
