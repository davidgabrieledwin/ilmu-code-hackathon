import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const { name, rssUrl, country } = (await req.json()) as {
    name?: string;
    rssUrl?: string;
    country?: string;
  };
  if (!name || !rssUrl) {
    return NextResponse.json({ error: "name and rssUrl are required" }, { status: 400 });
  }
  const source = await prisma.source.create({
    data: { name, url: new URL(rssUrl).origin, rssUrl, country: country ?? null },
  });
  return NextResponse.json(source, { status: 201 });
}
