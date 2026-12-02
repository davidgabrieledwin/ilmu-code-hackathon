// AI engine for PolicyPulse.
//
// Two modes:
//  - "ilmu"   : calls the ILMU chat-completions API when ILMU_API_KEY is set.
//  - "heuristic" : offline fallback using keyword scoring, so the demo always runs.
//
// Every function returns a plain object so callers never need to know the mode.

export type TopicLabel = string;

export type ArticleAnalysis = {
  summary: string;
  topic: TopicLabel;
  biasScore: number; // -1 .. 1
  biasLean: "LEFT" | "LEAN_LEFT" | "CENTER" | "LEAN_RIGHT" | "RIGHT" | "UNKNOWN";
  keyPoints: string[];
};

export type ChatAnswer = {
  answer: string;
  citedArticleIds: number[];
};

export function aiMode(): "ilmu" | "heuristic" {
  return process.env.ILMU_API_KEY ? "ilmu" : "heuristic";
}

const TOPICS: { slug: string; name: string; keywords: string[] }[] = [
  {
    slug: "economy",
    name: "Economy & Finance",
    keywords: ["economy", "inflation", "budget", "tax", "gdp", "deficit", "subsidy", "ringgit", "fiscal", "stimulus", "trade", "tariff"],
  },
  {
    slug: "health",
    name: "Healthcare Policy",
    keywords: ["health", "hospital", "medicine", "vaccine", "covid", "patient", "clinic", "public health", "insurance"],
  },
  {
    slug: "education",
    name: "Education",
    keywords: ["education", "school", "university", "student", "curriculum", "teacher", "exam", "tuition", "scholarship"],
  },
  {
    slug: "defense",
    name: "Defense & Security",
    keywords: ["defense", "defence", "military", "security", "army", "navy", "air force", "cybersecurity", "terrorism", "border"],
  },
  {
    slug: "foreign-affairs",
    name: "Foreign Affairs",
    keywords: ["diplomacy", "ambassador", "treaty", "summit", "bilateral", "asean", "united nations", "embassy", "foreign minister"],
  },
  {
    slug: "climate",
    name: "Climate & Energy",
    keywords: ["climate", "carbon", "emission", "renewable", "solar", "energy", "flood", "sustainability", "paris agreement"],
  },
  {
    slug: "digital-policy",
    name: "Digital & Tech Policy",
    keywords: ["ai", "artificial intelligence", "data privacy", "digital", "internet", "social media", "regulation", "startup", "platform"],
  },
  {
    slug: "justice",
    name: "Justice & Rights",
    keywords: ["court", "law", "constitution", "rights", "election", "parliament", "corruption", "police", "reform", "amendment"],
  },
];

export const TOPIC_LIST = TOPICS.map(({ slug, name }) => ({ slug, name }));

const LEFT_CUES = ["inequality", "workers", "union", "welfare", "redistribute", "public investment", "regulate", "minimum wage", "climate justice"];
const RIGHT_CUES = ["deregulation", "free market", "tax cut", "private sector", "fiscal discipline", "border security", "national sovereignty", "deficit reduction"];

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function leanFromScore(score: number): ArticleAnalysis["biasLean"] {
  if (score <= -0.5) return "LEFT";
  if (score <= -0.15) return "LEAN_LEFT";
  if (score < 0.15) return "CENTER";
  if (score < 0.5) return "LEAN_RIGHT";
  return "RIGHT";
}

// ---------- Heuristic implementations ----------

function heuristicAnalyze(title: string, content: string): ArticleAnalysis {
  const text = `${title} ${content}`.toLowerCase();
  const words = text.split(/\W+/).filter(Boolean);

  // Topic: score by keyword hits.
  let best = TOPICS[0];
  let bestScore = 0;
  for (const topic of TOPICS) {
    const score = topic.keywords.reduce((acc, kw) => acc + (text.includes(kw) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      best = topic;
    }
  }

  // Bias: left/right cue density in the text.
  const leftHits = LEFT_CUES.filter((c) => text.includes(c)).length;
  const rightHits = RIGHT_CUES.filter((c) => text.includes(c)).length;
  const raw = (rightHits - leftHits) / Math.max(3, leftHits + rightHits);
  const biasScore = clamp(Number(raw.toFixed(2)), -1, 1);

  // Summary: first 2 sentences, trimmed to a readable length.
  const sentences = content
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 20);
  const summary = sentences.slice(0, 2).join(" ").slice(0, 400) || content.slice(0, 200);

  // Key points: longest distinct sentences.
  const keyPoints = [...sentences]
    .sort((a, b) => b.length - a.length)
    .slice(0, 3)
    .map((s) => s.trim());

  return {
    summary,
    topic: best.slug,
    biasScore,
    biasLean: leanFromScore(biasScore),
    keyPoints,
  };
}

function heuristicChat(question: string, articles: { id: number; title: string; summary: string | null; content: string | null; topic?: { name: string } | null; source: { name: string } }[]): ChatAnswer {
  const q = question.toLowerCase();
  const scored = articles
    .map((a) => {
      const text = `${a.title} ${a.summary ?? ""} ${a.content ?? ""}`.toLowerCase();
      const qWords = q.split(/\W+/).filter((w) => w.length > 3);
      const hits = qWords.filter((w) => text.includes(w)).length;
      return { a, hits };
    })
    .filter((x) => x.hits > 0)
    .sort((x, y) => y.hits - x.hits)
    .slice(0, 4);

  if (scored.length === 0) {
    return {
      answer:
        "I couldn't find relevant articles in the ingested corpus for that question. Try rephrasing it, or run the news pipeline first to ingest more coverage.",
      citedArticleIds: [],
    };
  }

  const lines = scored.map(
    ({ a }) => `• ${a.title} (${a.source.name}${a.topic ? `, ${a.topic.name}` : ""}) — ${a.summary ?? a.content?.slice(0, 140) ?? ""}`,
  );
  const answer = [
    `Based on ${scored.length} related article${scored.length > 1 ? "s" : ""} in the PolicyPulse corpus:`,
    ...lines,
    "",
    "Note: offline heuristic mode — connect an ILMU API key for full generative answers.",
  ].join("\n");

  return { answer, citedArticleIds: scored.map(({ a }) => a.id) };
}

// ---------- ILMU API implementations ----------

async function ilmuChat(messages: { role: string; content: string }[], json = false): Promise<string> {
  const baseUrl = process.env.ILMU_API_BASE_URL ?? "https://api.ilmu.my/v1";
  const model = process.env.ILMU_MODEL ?? "ilmu-v3.1";
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.ILMU_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.3,
      ...(json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) throw new Error(`ILMU API error ${res.status}: ${await res.text()}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content ?? "";
}

async function ilmuAnalyze(title: string, content: string): Promise<ArticleAnalysis> {
  const raw = await ilmuChat(
    [
      {
        role: "system",
        content:
          "You are a political news analyst. Given a news article, respond with JSON: {\"summary\": string (<=3 sentences, neutral), \"topic\": one of economy|health|education|defense|foreign-affairs|climate|digital-policy|justice, \"biasScore\": number -1..1 (-1 left, 1 right), \"keyPoints\": string[3]}.",
      },
      { role: "user", content: `TITLE: ${title}\n\nCONTENT: ${content.slice(0, 6000)}` },
    ],
    true,
  );
  const parsed = JSON.parse(raw) as Partial<ArticleAnalysis>;
  const biasScore = clamp(Number(parsed.biasScore ?? 0), -1, 1);
  return {
    summary: parsed.summary ?? content.slice(0, 300),
    topic: TOPICS.some((t) => t.slug === parsed.topic) ? parsed.topic! : "economy",
    biasScore,
    biasLean: leanFromScore(biasScore),
    keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints.slice(0, 3) : [],
  };
}

async function ilmuChatAnswer(question: string, articles: { id: number; title: string; summary: string | null; content: string | null; topic?: { name: string } | null; source: { name: string } }[]): Promise<ChatAnswer> {
  const context = articles
    .map((a, i) => `[${i + 1}] id=${a.id} | ${a.title} | ${a.source.name}${a.topic ? ` | ${a.topic.name}` : ""}\n${(a.summary ?? a.content ?? "").slice(0, 800)}`)
    .join("\n\n");

  const raw = await ilmuChat([
    {
      role: "system",
      content:
        'You are PolicyPulse, a policy research assistant. Answer ONLY from the provided articles. Always cite articles inline like [1], [2] matching the bracket numbers. If the corpus does not cover the question, say so. Respond with JSON: {"answer": string, "used": number[]} where used lists the article ids you cited.',
    },
    { role: "user", content: `ARTICLES:\n${context}\n\nQUESTION: ${question}` },
  ], true);

  const parsed = JSON.parse(raw) as { answer?: string; used?: number[] };
  const validIds = new Set(articles.map((a) => a.id));
  return {
    answer: parsed.answer ?? "",
    citedArticleIds: (parsed.used ?? []).filter((id) => validIds.has(id)),
  };
}

// ---------- Public API ----------

export async function analyzeArticle(title: string, content: string): Promise<ArticleAnalysis> {
  if (aiMode() === "ilmu") {
    try {
      return await ilmuAnalyze(title, content);
    } catch (err) {
      console.error("ILMU analyze failed, falling back to heuristics:", err);
    }
  }
  return heuristicAnalyze(title, content);
}

type ChatArticle = Parameters<typeof heuristicChat>[1][number];

export async function answerPolicyQuestion(question: string, articles: ChatArticle[]): Promise<ChatAnswer> {
  if (articles.length === 0) {
    return { answer: "The corpus is empty — ingest articles before asking questions.", citedArticleIds: [] };
  }
  if (aiMode() === "ilmu") {
    try {
      return await ilmuChatAnswer(question, articles);
    } catch (err) {
      console.error("ILMU chat failed, falling back to heuristics:", err);
    }
  }
  return heuristicChat(question, articles);
}
