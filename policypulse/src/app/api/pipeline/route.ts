import { NextRequest, NextResponse } from "next/server";
import { runIngestionPipeline } from "@/lib/pipeline";

export const maxDuration = 120;

export async function POST(_req: NextRequest) {
  try {
    const result = await runIngestionPipeline();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "pipeline failed" },
      { status: 500 },
    );
  }
}
