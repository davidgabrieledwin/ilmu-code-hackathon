import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ArticleStatus } from "@prisma/client";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { status } = (await req.json()) as { status?: ArticleStatus };
  if (!status || !Object.values(ArticleStatus).includes(status)) {
    return NextResponse.json({ error: "invalid status" }, { status: 400 });
  }
  const article = await prisma.article.update({
    where: { id: Number(id) },
    data: { status },
  });
  return NextResponse.json({ id: article.id, status: article.status });
}
