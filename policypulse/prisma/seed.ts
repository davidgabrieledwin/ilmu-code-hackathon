import { PrismaClient, ArticleStatus, BiasLean } from "@prisma/client";

const prisma = new PrismaClient();

const TOPICS = [
  { slug: "economy", name: "Economy & Finance", color: "#2563eb" },
  { slug: "health", name: "Healthcare Policy", color: "#059669" },
  { slug: "education", name: "Education", color: "#d97706" },
  { slug: "defense", name: "Defense & Security", color: "#dc2626" },
  { slug: "foreign-affairs", name: "Foreign Affairs", color: "#7c3aed" },
  { slug: "climate", name: "Climate & Energy", color: "#0d9488" },
  { slug: "digital-policy", name: "Digital & Tech Policy", color: "#db2777" },
  { slug: "justice", name: "Justice & Rights", color: "#4f46e5" },
];

const SOURCES = [
  { name: "The National Ledger", url: "https://nationalledger.example", rssUrl: "https://nationalledger.example/rss", country: "MY" },
  { name: "Policy Wire", url: "https://policywire.example", rssUrl: "https://policywire.example/rss", country: "MY" },
  { name: "The Civic Observer", url: "https://civicobserver.example", rssUrl: "https://civicobserver.example/rss", country: "SG" },
];

type SeedArticle = {
  title: string;
  url: string;
  source: number; // index into SOURCES
  topic: string;
  summary: string;
  content: string;
  biasLean: BiasLean;
  biasScore: number;
  daysAgo: number;
};

const ARTICLES: SeedArticle[] = [
  {
    title: "Government unveils RM380 billion budget with focus on subsidy reform and digital economy",
    url: "https://nationalledger.example/budget-380b",
    source: 0,
    topic: "economy",
    summary:
      "The treasury tabled a record RM380 billion national budget, redirecting blanket fuel subsidies toward targeted cash assistance for lower-income households. Analysts say the fiscal discipline plan aims to trim the deficit to 3.2% of GDP while funding digital economy grants for small businesses.",
    content:
      "The treasury tabled a record RM380 billion national budget, redirecting blanket fuel subsidies toward targeted cash assistance for lower-income households. The finance minister defended the subsidy reform as a matter of fiscal discipline, arguing that blanket subsidies disproportionately benefit higher-income households and that deficit reduction must come before new spending programs. Critics from the opposition countered that targeted aid risks leaving out gig workers and rural families who fall outside database coverage, calling instead for public investment in wage supports and stronger welfare safeguards. The budget also allocates RM12 billion for digital economy grants for small businesses, tax incentives for renewable energy manufacturing, and a modest minimum wage adjustment. Economists broadly welcomed the path toward a 3.2% deficit-to-GDP ratio but warned that inflation in food prices could pressure the government to expand cash transfers mid-year.",
    biasLean: "CENTER",
    biasScore: 0.05,
    daysAgo: 1,
  },
  {
    title: "Health ministry announces free screening programme for diabetes and hypertension",
    url: "https://policywire.example/free-screening",
    source: 1,
    topic: "health",
    summary:
      "A national screening programme will offer free diabetes and hypertension tests at government clinics starting next quarter. Public health officials estimate 1 in 5 adults lives with undiagnosed hypertension, and early treatment could cut hospital costs significantly.",
    content:
      "A national screening programme will offer free diabetes and hypertension tests at government clinics starting next quarter, the health ministry announced. Public health officials estimate one in five adults lives with undiagnosed hypertension, and early treatment could reduce long-run hospital costs by as much as 30%. The programme expands public investment in preventive care, pairing screenings with subsidised medication follow-ups and community health worker home visits in lower-income districts. Private hospital associations welcomed the screening push but asked for clearer referral pathways so public investment does not crowd out existing insurance-covered checkups. Patient advocacy groups said the announcement was long overdue and urged the ministry to also regulate sugary drink marketing aimed at children.",
    biasLean: "LEAN_LEFT",
    biasScore: -0.3,
    daysAgo: 2,
  },
  {
    title: "New AI in schools pilot raises data privacy questions among parents and teachers",
    url: "https://civicobserver.example/ai-schools-pilot",
    source: 2,
    topic: "education",
    summary:
      "An AI tutoring pilot across 200 schools promises personalised learning, but parents and teacher unions are pressing the ministry over how student data is stored and used. The education ministry says no data leaves national servers and contracts include strict privacy clauses.",
    content:
      "An AI tutoring pilot across 200 schools promises personalised learning paths for mathematics and languages, but the rollout has raised data privacy questions among parents and teachers. Teacher unions pressed the education ministry during a parliamentary hearing, asking how long student records are retained and whether vendor staff can access them. The ministry says all data stays on national servers, vendor contracts include strict privacy clauses, and the curriculum committee reviews all AI-generated material. Digital rights groups called for independent audits and a transparent opt-out for families, framing the debate as a test case for how the country regulates artificial intelligence in public services. The pilot's RM40 million price tag drew criticism from opposition lawmakers who argued teacher hiring would do more for learning outcomes than platform licences.",
    biasLean: "CENTER",
    biasScore: -0.05,
    daysAgo: 3,
  },
  {
    title: "Defense white paper commits to cyber command and regional naval partnerships",
    url: "https://nationalledger.example/defense-white-paper",
    source: 0,
    topic: "defense",
    summary:
      "The defense white paper prioritises a standing cyber command, drone surveillance, and joint naval exercises with neighbours. Spending rises 4% annually, with officials citing border security and critical infrastructure protection as core missions.",
    content:
      "The defense white paper prioritises a standing cyber command, drone surveillance capabilities, and joint naval exercises with neighbouring states. Defense spending rises 4% annually over the next five years, with officials citing border security and protection of critical infrastructure as the core missions. The paper stresses national sovereignty in the exclusive economic zone and proposes a cyber defence corps recruited directly from universities. Opposition security spokespersons questioned procurement transparency and urged parliamentary oversight of drone contracts, while regional partners welcomed the emphasis on combined maritime patrols. Analysts noted the pivot to cybersecurity signals recognition that the most likely conflicts are now fought over networks and data rather than territory.",
    biasLean: "LEAN_RIGHT",
    biasScore: 0.3,
    daysAgo: 4,
  },
  {
    title: "Foreign minister pushes ASEAN digital economy framework agreement forward",
    url: "https://policywire.example/asean-digital-framework",
    source: 1,
    topic: "foreign-affairs",
    summary:
      "At the regional summit, the foreign minister argued a unified ASEAN digital economy framework would unlock cross-border e-commerce and harmonise data rules. Negotiations continue on dispute settlement and mutual recognition of digital identities.",
    content:
      "At the regional summit in the capital, the foreign minister argued that a unified ASEAN digital economy framework agreement would unlock cross-border e-commerce worth billions and harmonise conflicting data localisation rules. Bilateral meetings on the summit's sidelines produced draft language on mutual recognition of digital identities and an embryo dispute-settlement mechanism. Smaller member states pushed for capacity-building funds so they can implement cross-border data standards, while larger economies debated tariff treatment of digital services. Diplomats described the mood as constructive, with a treaty text targeted for signature at next year's summit. Trade analysts said harmonised rules would particularly benefit small exporters who currently face a patchwork of national platform regulations.",
    biasLean: "CENTER",
    biasScore: 0,
    daysAgo: 5,
  },
  {
    title: "Carbon tax expansion to manufacturing cleared for 2027, rebates for exporters promised",
    url: "https://civicobserver.example/carbon-tax-expansion",
    source: 2,
    topic: "climate",
    summary:
      "The carbon tax will extend to heavy manufacturing from 2027, with rebates designed to shield export competitiveness. Climate groups welcomed the timeline but warned that fossil fuel subsidies still dwarf the carbon price signal.",
    content:
      "The carbon tax will extend from the power sector to heavy manufacturing from 2027, the climate ministry confirmed, with a rebate mechanism designed to shield export competitiveness under emerging cross-border carbon tariffs. Revenue will fund flood resilience projects and public transport electrification, anchoring the policy in a climate justice framing that directs proceeds to the most exposed communities. Industry chambers asked for a longer transition and warned about carbon leakage, while climate groups welcomed the timeline but warned that fossil fuel subsidies still dwarf the carbon price signal and undermine emission targets. Energy analysts said pairing the expansion with accelerated renewable energy permitting would matter more than the tax rate itself. The ministry also flagged a national carbon credit registry to prevent double counting.",
    biasLean: "LEAN_LEFT",
    biasScore: -0.25,
    daysAgo: 6,
  },
  {
    title: "Parliament passes data protection amendment adding breach notification duties",
    url: "https://nationalledger.example/data-protection-amendment",
    source: 0,
    topic: "digital-policy",
    summary:
      "Amendments to the data protection act introduce mandatory breach notification within 72 hours and higher fines for platform violations. Startups receive a compliance grace period and simplified registration.",
    content:
      "Parliament passed amendments to the data protection act introducing mandatory breach notification within 72 hours and fines of up to 4% of annual turnover for platform violations. The digital economy minister said the regulation brings the country in line with international norms and strengthens trust in cross-border data flows. Opposition speakers pressed unsuccessfully for an independent data authority rather than ministerial enforcement, and civil society groups noted the amendment still lacks a dedicated right to data portability. Startups receive a two-year compliance grace period and a simplified registration track, which tech industry groups called a reasonable balance between regulation and innovation. Legal experts warned that artificial intelligence training on scraped personal data remains a grey area the amendment does not resolve.",
    biasLean: "CENTER",
    biasScore: 0.1,
    daysAgo: 7,
  },
  {
    title: "Electoral reform bill introduces automatic voter registration",
    url: "https://civicobserver.example/automatic-voter-registration",
    source: 2,
    topic: "justice",
    summary:
      "A reform bill will automatically register eligible citizens using national database records, expected to add 3 million voters. Civil society groups welcomed the change while pressing for independent boundary redrawing next.",
    content:
      "A reform bill passed its second reading with automatic voter registration drawn from national database records, a change the election commission estimates will add three million voters to the rolls. The justice minister framed the reform as restoring trust in institutions after previous corruption scandals depressed turnout. Civil society groups welcomed the change but pressed for independent boundary redrawing as the next reform, arguing constituency malapportionment still distorts representation. Opposition lawmakers demanded audit trails for the automated registration pipeline and raised constitution amendment questions about the commission's powers. Constitutional lawyers said the bill survives scrutiny as long as registration remains administratively automatic rather than compulsory voting, which would need a separate amendment.",
    biasLean: "LEAN_LEFT",
    biasScore: -0.2,
    daysAgo: 8,
  },
];

async function main() {
  console.log("Seeding PolicyPulse database...");

  for (const t of TOPICS) {
    await prisma.topic.upsert({ where: { slug: t.slug }, update: {}, create: t });
  }
  console.log(`Topics: ${TOPICS.length}`);

  const sourceIds: number[] = [];
  for (const s of SOURCES) {
    const src = await prisma.source.upsert({ where: { url: s.url }, update: {}, create: s });
    sourceIds.push(src.id);
  }
  console.log(`Sources: ${SOURCES.length}`);

  for (const a of ARTICLES) {
    const topic = await prisma.topic.findUnique({ where: { slug: a.topic } });
    await prisma.article.upsert({
      where: { url: a.url },
      update: {},
      create: {
        title: a.title,
        url: a.url,
        sourceId: sourceIds[a.source],
        topicId: topic?.id,
        summary: a.summary,
        content: a.content,
        publishedAt: new Date(Date.now() - a.daysAgo * 24 * 60 * 60 * 1000),
        status: ArticleStatus.PUBLISHED,
        biasLean: a.biasLean,
        biasScore: a.biasScore,
        aiProcessed: true,
      },
    });
  }
  console.log(`Articles: ${ARTICLES.length}`);
  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
