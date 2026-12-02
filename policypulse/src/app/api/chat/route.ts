import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { answerPolicyQuestion } from "@/lib/ai";
import { ArticleStatus } from "@prisma/client";

export async function POST(req: NextRequest) {
  const { question, sessionId } = (await req.json()) as { question?: string; sessionId?: string };
  if (!question || !question.trim()) {
    return NextResponse.json({ error: "question is required" }, { status: 400 });
  }

  let session = sessionId
    ? await prisma.chatSession.findUnique({ where: { id: sessionId } })
    : null;
  if (!session) session = await prisma.chatSession.create({ data: {} });

  const articles = await prisma.article.findMany({
    where: { status: ArticleStatus.PUBLISHED },
    include: { topic: true, source: true },
    orderBy: { publishedAt: "desc" },
    take: 40,
  });

  const { answer, citedArticleIds } = await answerPolicyQuestion(
    question.trim(),
    articles.map((a) => ({
      id: a.id,
      title: a.title,
      summary: a.summary,
      content: a.content,
      topic: a.topic ? { name: a.topic.name } : null,
      source: { name: a.source.name },
    })),
  );

  const citations = citedArticleIds.length
    ? await prisma.article.findMany({ where: { id: { in: citedArticleIds } } })
    : [];

  await prisma.chatMessage.createMany({
    data: [
      { sessionId: session.id, role: "user", content: question.trim() },
      { sessionId: session.id, role: "assistant", content: answer },
    ],
  });

  const assistantMsg = await prisma.chatMessage.findFirst({
    where: { sessionId: session.id, role: "assistant" },
    orderBy: { createdAt: "desc" },
  });
  if (assistantMsg && citations.length) {
    await prisma.chatMessageCitation.createMany({
      data: citations.map((c) => ({ messageId: assistantMsg.id, articleId: c.id })),
    });
  }

  return NextResponse.json({
    sessionId: session.id,
    answer,
    citations: citations.map((c) => ({ id: c.id, title: c.title, url: `/article/${c.id}` })),
  });
}
