/**
 * Forge quote scraper.
 *
 * Collects short motivational quotations from public Wikiquote theme pages
 * and one ZenQuotes API batch. Article HTML on /wiki/ is allowed by
 * Wikiquote's robots.txt; /w/ (including the MediaWiki API) is not, so this
 * script never requests it. ZenQuotes publishes no robots.txt; their docs
 * allow the free API at 5 requests / 30s with a link back to zenquotes.io.
 * This script makes a single ZenQuotes call.
 *
 * Nothing here invents quotations. If a citation has no readable author,
 * the author is stored as "Unknown".
 *
 * Usage: node scripts/scrape.mjs
 *        node scripts/scrape.mjs --self-test
 *        node scripts/scrape.mjs --fixture /path/to/page.html
 */

import { createHash } from "node:crypto";
import { mkdir, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "cheerio";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, "../src/data/quotes.json");

const USER_AGENT =
  "ForgeQuoteScraper/1.0 (personal motivational quote collection; 1 request / 1.6s)";
const GAP_MS = 1600;
const PER_PAGE = 18;
const MIN_CHARS = 18;
const MAX_CHARS = 340;

const THEME_ORDER = [
  "growth-mindset",
  "resilience",
  "grit",
  "determination",
  "positive-mindset",
];

const THEME_PATTERNS = {
  "growth-mindset": [
    /\bgrowth mindset\b/i,
    /\blearn(ing|ed|er)?\b/i,
    /\bgrow(th|ing)?\b/i,
    /\bmindset\b/i,
    /\bimprov(e|ed|ement|ing)\b/i,
    /\bpotential\b/i,
    /\bpractice\b/i,
    /\bknowledge\b/i,
    /\bcurios(ity|ous)\b/i,
    /\bskills?\b/i,
    /\bdevelop(ing|ment|ed)?\b/i,
    /\bprogress\b/i,
    /\bwisdom\b/i,
  ],
  resilience: [
    /\bresilien(ce|t)\b/i,
    /\bbounce back\b/i,
    /\bendur(e|ance|ing|ed)?\b/i,
    /\badversity\b/i,
    /\bsetbacks?\b/i,
    /\brecover(y|ed|ing)?\b/i,
    /\bhardships?\b/i,
    /\bovercome\b/i,
    /\bpersever(e|ance|ing|ed)\b/i,
    /\bstruggles?\b/i,
    /\bsurviv(e|al|ed|ing)\b/i,
    /\bobstacles?\b/i,
    /\bwithstand\b/i,
    /\bunbreakable\b/i,
    /\bpatience\b/i,
    /\bpatient\b/i,
    /\bfail(ure|ures|ed|s)?\b/i,
    /\bstrength\b/i,
  ],
  grit: [
    /\bgrit\b/i,
    /\bcourage(ous)?\b/i,
    /\bbrave(ry)?\b/i,
    /\bfortitude\b/i,
    /\btenacit(y|ous)\b/i,
    /\bwillpower\b/i,
    /\bdisciplin(e|ed)\b/i,
    /\bbackbone\b/i,
    /\bdar(e|ing)\b/i,
    /\bundaunted\b/i,
    /\bsteadfast\b/i,
    /\bvalor\b/i,
    /\bvalour\b/i,
  ],
  determination: [
    /\bdetermin(e|ed|ation)\b/i,
    /\bresolute\b/i,
    /\bresolution\b/i,
    /\bresolves?\b/i,
    /\bpersist(ence|ent|ing)?\b/i,
    /\bcommit(ment|ted)?\b/i,
    /\bambiti(on|ous)\b/i,
    /\bstriv(e|ing|ed|es)\b/i,
    /\befforts?\b/i,
    /\bnever give up\b/i,
    /\bnever give in\b/i,
    /\bpurpose\b/i,
    /\bgoals?\b/i,
    /\brelentless\b/i,
    /\bdedicat(ed|ion)\b/i,
    /\bsuccess(ful|es)?\b/i,
  ],
  "positive-mindset": [
    /\boptimis(m|tic)\b/i,
    /\bhope(ful)?\b/i,
    /\battitude\b/i,
    /\bhappiness\b/i,
    /\bhappy\b/i,
    /\bjoy(ful)?\b/i,
    /\bgratitude\b/i,
    /\bgrateful\b/i,
    /\bpositive\b/i,
    /\bpositivity\b/i,
    /\bconfidence\b/i,
    /\bconfident\b/i,
    /\bcheerful(ness)?\b/i,
    /\bbright side\b/i,
    /\bbelie(f|ve|ves|ved)\b/i,
  ],
};

const ENGLISH_HITS =
  /\b(the|and|you|we|our|for|that|with|not|be|are|was|were|this|from|by|but|if|your|my|have|do|will|can|never|all|who|what|when|there|their|they|them|his|her|she|he|so|than|then|into|about|must|should|could|would|let|keep|make|made|know|think|life|time|way|own|every|always|still|even|back|too|very|much|many|been|being|had|has|its|it's|don't|me|us|am|is|it)\b/gi;

const PAGES = [
  { page: "Perseverance", tags: ["resilience", "grit", "determination"] },
  { page: "Adversity", tags: ["resilience"] },
  { page: "Endurance", tags: ["resilience", "grit"] },
  { page: "Patience", tags: ["resilience"] },
  { page: "Failure", tags: ["resilience", "growth-mindset"] },
  { page: "Strength", tags: ["resilience", "grit"] },
  { page: "Courage", tags: ["grit", "resilience"] },
  { page: "Fortitude", tags: ["grit", "resilience"] },
  { page: "Tenacity", tags: ["grit", "determination"] },
  { page: "Discipline", tags: ["grit", "determination"] },
  { page: "Willpower", tags: ["grit", "determination"] },
  { page: "Persistence", tags: ["determination", "grit", "resilience"] },
  { page: "Self-discipline", tags: ["grit", "determination"] },
  { page: "Determination", tags: ["determination"] },
  { page: "Ambition", tags: ["determination"] },
  { page: "Effort", tags: ["determination", "grit"] },
  { page: "Resolution", tags: ["determination"] },
  { page: "Purpose", tags: ["determination", "positive-mindset"] },
  { page: "Success", tags: ["determination", "positive-mindset"] },
  { page: "Learning", tags: ["growth-mindset"] },
  { page: "Knowledge", tags: ["growth-mindset"] },
  { page: "Practice", tags: ["growth-mindset", "grit"] },
  { page: "Mistakes", tags: ["growth-mindset"] },
  { page: "Curiosity", tags: ["growth-mindset"] },
  { page: "Improvement", tags: ["growth-mindset"] },
  { page: "Progress", tags: ["growth-mindset", "determination"] },
  { page: "Experience", tags: ["growth-mindset"] },
  { page: "Potential", tags: ["growth-mindset"] },
  { page: "Optimism", tags: ["positive-mindset"] },
  { page: "Hope", tags: ["positive-mindset", "resilience"] },
  { page: "Happiness", tags: ["positive-mindset"] },
  { page: "Attitude", tags: ["positive-mindset", "growth-mindset"] },
  { page: "Confidence", tags: ["positive-mindset", "grit"] },
  { page: "Gratitude", tags: ["positive-mindset"] },
  { page: "Joy", tags: ["positive-mindset"] },
  { page: "Cheerfulness", tags: ["positive-mindset"] },
  { page: "Positive_thinking", tags: ["positive-mindset", "growth-mindset"] },
  { page: "Belief", tags: ["positive-mindset"] },
];

const SKIP_HEADING =
  /see also|external link|references|notes|further reading|disputed|misattribut|unsourced|etymolog|pronunciat|definition|gallery|bibliography|contents|navigation/i;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function pathAllowed(robots, urlPath) {
  const lines = robots.split(/\r?\n/);
  let inStar = false;
  let sawStar = false;
  const disallows = [];
  const allows = [];
  for (const line of lines) {
    const trimmed = line.split("#")[0].trim();
    if (!trimmed) continue;
    const splitAt = trimmed.indexOf(":");
    if (splitAt === -1) continue;
    const key = trimmed.slice(0, splitAt).trim().toLowerCase();
    const val = trimmed.slice(splitAt + 1).trim();
    if (key === "user-agent") {
      inStar = val === "*";
      if (inStar) sawStar = true;
      continue;
    }
    if (!inStar) continue;
    if (key === "disallow" && val) disallows.push(val);
    if (key === "allow" && val) allows.push(val);
  }
  if (!sawStar) return true;
  let bestLen = -1;
  let allowed = true;
  for (const rule of disallows) {
    if (urlPath.startsWith(rule) && rule.length > bestLen) {
      bestLen = rule.length;
      allowed = false;
    }
  }
  for (const rule of allows) {
    if (urlPath.startsWith(rule) && rule.length > bestLen) {
      bestLen = rule.length;
      allowed = true;
    }
  }
  return allowed;
}

function wikiPath(page) {
  return `/wiki/${encodeURIComponent(page).replace(/%20/g, "_")}`;
}

function wikiUrl(page) {
  return `https://en.wikiquote.org${wikiPath(page)}`;
}

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function quoteId(text) {
  const digest = createHash("sha1").update(normalize(text)).digest("hex");
  return `q-${digest.slice(0, 10)}`;
}

function keywordTags(text) {
  const tags = [];
  for (const theme of THEME_ORDER) {
    if (THEME_PATTERNS[theme].some((pattern) => pattern.test(text))) tags.push(theme);
  }
  return tags;
}

function sortTags(tags) {
  return [...new Set(tags)].sort(
    (a, b) => THEME_ORDER.indexOf(a) - THEME_ORDER.indexOf(b),
  );
}

function cleanQuote(text) {
  return text
    .replace(/\[[0-9]+\]/g, "")
    .replace(/\[citation needed\]/gi, "")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[“"']+/, "")
    .replace(/[”"']+$/, "")
    .trim();
}

function cleanAuthor(name) {
  let author = name.replace(/\s+/g, " ").trim();
  author = author.replace(/^["“]+|["”]+$/g, "").trim();
  author = author.replace(/\s+in:.*$/i, "").trim();
  if (!author) return "Unknown";
  if (/unknown|misattributed|attributed to/i.test(author)) return "Unknown";
  if (author.length > 80) return "Unknown";
  if (author.split(/\s+/).length > 8) return "Unknown";
  if (/^(edit|citation needed|retrieved|source|http|www\.|quote|quotes)$/i.test(author)) {
    return "Unknown";
  }
  return author;
}

function looksLikeName(segment) {
  if (!segment || segment.length > 70) return false;
  if (/unknown|attributed|quoted|translated|retrieved|https?:|chapter|volume/i.test(segment)) return false;
  const words = segment.split(/\s+/);
  if (words.length < 1 || words.length > 7) return false;
  const particles = new Set(["of", "de", "da", "van", "von", "del", "la", "le", "st.", "bin", "ibn", "the"]);
  return words.every((word, index) => {
    const bare = word.replace(/[.,]+$/g, "");
    if (index > 0 && particles.has(bare.toLowerCase())) return true;
    return /^[\p{Lu}][\p{L}.'’-]*$/u.test(bare);
  });
}

function authorFromCite($, cite) {
  const links = cite
    .find("a")
    .toArray()
    .map((anchor) => ({
      href: $(anchor).attr("href") || "",
      text: $(anchor).text().replace(/\s+/g, " ").trim(),
    }))
    .filter((link) => link.text && !/\/wiki\/File:|\/wiki\/Category:|#cite/i.test(link.href));

  const clone = cite.clone();
  clone.children("ul, ol").remove();
  clone.find("sup, style, script").remove();
  const raw = clone.text().replace(/\s+/g, " ").trim();
  if (/unknown|misattributed|attributed to/i.test(raw)) return "Unknown";
  const segment = raw
    .split(/,|—|–|\||\(/)[0]
    .replace(/\s+in:?\s+.*/i, "")
    .split(/\s+to\s+/i)[0]
    .trim();
  if (looksLikeName(segment)) {
    const richer = links
      .map((link) => link.text)
      .find((text) => text.startsWith(segment) && text.length <= 80 && !/https?:|\bin:/i.test(text));
    return cleanAuthor(richer || segment);
  }

  const person = links.find((link) => looksLikeName(link.text.split(/,|\(/)[0]));
  if (person) return cleanAuthor(person.text.split(/\s+to\s+/i)[0]);
  return "Unknown";
}

function englishHits(text) {
  const pattern = new RegExp(ENGLISH_HITS.source, "gi");
  return [...text.matchAll(pattern)].length;
}

function polishQuote(text, author) {
  let nextText = text.trim();
  let nextAuthor = author;
  const trail = nextText.match(/^(.*)[”"]\s+([A-Z][\p{L}.'’-]+(?:\s+[A-Z][\p{L}.'’-]+){0,4})$/u);
  if (trail && nextAuthor === "Unknown") {
    const body = trail[1].replace(/\s*[“"']+\s*$/u, "").trim();
    const candidate = trail[2].trim();
    const stop = /^(The|And|But|For|With|From|This|That|When|What|Your|Not|All)$/;
    if (body.length >= MIN_CHARS && !stop.test(candidate)) {
      nextText = body;
      nextAuthor = candidate;
    }
  }
  if (nextAuthor === "Unknown") {
    const lead = nextText.match(/^([A-Z][\p{L}.'’-]+(?:\s+[A-Z][\p{L}.'’-]+){0,3}):\s+([\s\S]+)$/u);
    if (lead && lead[2].trim().length >= MIN_CHARS) {
      nextAuthor = lead[1];
      nextText = lead[2].trim();
    }
  }
  return { text: cleanQuote(nextText), author: cleanAuthor(nextAuthor) };
}

function acceptQuote(text) {
  if (!text) return "empty";
  if (/<|>|https?:|www\.|isbn|wikiquote|edit section|[+=]/i.test(text)) return "junk";
  if (/,\s*n\.\s|sonnet by|petrarchan/i.test(text)) return "junk";
  const words = text.split(/\s+/).filter(Boolean);
  if (text.length < MIN_CHARS || words.length < 3) return "short";
  if (text.length > MAX_CHARS) return "long";
  const digits = (text.match(/\d/g) || []).length;
  if (digits / text.length > 0.18) return "numeric";
  if (englishHits(text) < 1) return "junk";
  if (words.length <= 6 && /,\s+(The|A|An)\b/.test(text) && !keywordTags(text).length) return "junk";
  if (!keywordTags(text).length) return "junk";
  return null;
}

function headingFor($, ul) {
  const section = $(ul).parents("section").first();
  const inSection = section.find("h2").first().text().replace(/\s+/g, " ").trim();
  if (inSection) return inSection.replace(/\[edit\]/gi, "").trim();
  const previous = $(ul).prevAll("h2").first().text().replace(/\s+/g, " ").trim();
  return previous.replace(/\[edit\]/gi, "").trim();
}

export function parseWikiHtml(html, pageTags) {
  const $ = load(html);
  const root = $(".mw-parser-output");
  const found = [];
  const dropped = { empty: 0, junk: 0, short: 0, long: 0, numeric: 0, skip: 0 };

  root.find("ul").each((_, ul) => {
    const node = $(ul);
    if (node.parents("ul, ol, table, .navbox, .vertical-navbox, .mbox, .reflist").length) {
      return;
    }
    const heading = headingFor($, ul);
    if (heading && SKIP_HEADING.test(heading)) {
      dropped.skip += 1;
      return;
    }
    node.children("li").each((__, li) => {
      const item = $(li);
      const cite = item.children("ul, ol").first();
      const clone = item.clone();
      clone.children("ul, ol").remove();
      clone.find("sup, style, script, .mw-editsection, .noprint").remove();
      clone.find("br").replaceWith(" ");
      let text = cleanQuote(clone.text());
      let author = "Unknown";
      if (cite.length) {
        author = authorFromCite($, cite);
      } else {
        const parts = text.split(/\s+[~—–]\s+/);
        if (parts.length === 2 && parts[1].length > 0 && parts[1].length < 60) {
          text = cleanQuote(parts[0]);
          author = cleanAuthor(parts[1].split(",")[0]);
        }
      }
      ({ text, author } = polishQuote(text, author));
      if (author !== "Unknown" && author === author.toLowerCase()) {
        dropped.junk += 1;
        return;
      }
      const reason = acceptQuote(text);
      if (reason) {
        dropped[reason] += 1;
        return;
      }
      if (normalize(text) === normalize(author)) {
        dropped.junk += 1;
        return;
      }
      found.push({ text, author });
    });
  });

  return { found, dropped, tags: pageTags };
}

function takeSpread(items, max) {
  if (items.length <= max) return items;
  if (max <= 1) return items.slice(0, max);
  const used = new Set();
  const out = [];
  for (let i = 0; i < max; i += 1) {
    const idx = Math.round((i * (items.length - 1)) / (max - 1));
    if (used.has(idx)) continue;
    used.add(idx);
    out.push(items[idx]);
  }
  return out;
}

function remember(store, entry) {
  const key = normalize(entry.text);
  const existing = store.get(key);
  if (existing) {
    existing.tags = sortTags([...existing.tags, ...entry.tags]);
    return false;
  }
  store.set(key, {
    ...entry,
    tags: sortTags(entry.tags),
    topic: entry.topic,
  });
  return true;
}

async function fetchText(url, { manualRedirect = false } = {}) {
  const response = await fetch(url, {
    redirect: manualRedirect ? "manual" : "follow",
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/json;q=0.9,*/*;q=0.8",
      "Accept-Language": "en",
    },
    signal: AbortSignal.timeout(40000),
  });
  return response;
}

async function loadRobots() {
  const response = await fetchText("https://en.wikiquote.org/robots.txt");
  if (!response.ok) {
    throw new Error(`Wikiquote robots.txt returned HTTP ${response.status}. Refusing to scrape.`);
  }
  const body = await response.text();
  if (!/user-agent\s*:\s*\*/i.test(body)) {
    throw new Error("Wikiquote robots.txt had no User-agent: * group. Refusing to scrape.");
  }
  return body;
}

async function fetchWikiPage(page, robots) {
  const urlPath = wikiPath(page);
  if (!pathAllowed(robots, urlPath)) {
    console.log(`skip ${page}: disallowed by robots.txt (${urlPath})`);
    return null;
  }
  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const response = await fetchText(wikiUrl(page));
    if (response.status === 429 || response.status === 503) {
      const wait = 8000 * attempt;
      console.log(`  ${page} HTTP ${response.status}, waiting ${wait}ms`);
      await sleep(wait);
      continue;
    }
    if (response.status === 404) return null;
    if (!response.ok) {
      lastError = new Error(`HTTP ${response.status}`);
      await sleep(2000);
      continue;
    }
    const finalUrl = response.url || "";
    if (!finalUrl.includes("en.wikiquote.org/wiki/")) {
      throw new Error(`Unexpected redirect for ${page}: ${finalUrl}`);
    }
    return response.text();
  }
  throw lastError ?? new Error(`Failed to fetch ${page}`);
}

async function fetchZenQuotes(robotsDecision) {
  if (!robotsDecision.allowed) return [];
  const response = await fetchText("https://zenquotes.io/api/quotes");
  if (response.status === 429) {
    console.log("ZenQuotes rate limited. Skipping that source.");
    return [];
  }
  if (!response.ok) {
    console.log(`ZenQuotes HTTP ${response.status}. Skipping that source.`);
    return [];
  }
  const payload = await response.json();
  if (!Array.isArray(payload)) return [];
  const quotes = [];
  for (const item of payload) {
    const text = cleanQuote(String(item.q ?? "").replace(/&#039;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
    if (/too many requests|auth key/i.test(text)) continue;
    const author = cleanAuthor(String(item.a ?? ""));
    if (acceptQuote(text)) continue;
    const tags = keywordTags(`${text} ${author}`);
    if (!tags.length) continue;
    quotes.push({
      text,
      author,
      topic: tags[0],
      tags,
      sourceName: "ZenQuotes",
      sourceUrl: "https://zenquotes.io/",
    });
  }
  return quotes;
}

async function zenRobots() {
  try {
    const response = await fetchText("https://zenquotes.io/robots.txt", { manualRedirect: true });
    if (response.status === 404 || response.status === 301 || response.status === 302) {
      console.log(
        `ZenQuotes has no robots.txt (HTTP ${response.status}). One /api/quotes call is within the published free-tier terms.`,
      );
      return { allowed: true, reason: "no-robots" };
    }
    if (!response.ok) {
      console.log(`ZenQuotes robots.txt HTTP ${response.status}. Skipping ZenQuotes.`);
      return { allowed: false, reason: `http-${response.status}` };
    }
    const body = await response.text();
    if (!/user-agent/i.test(body)) {
      console.log("ZenQuotes robots response was not a robots file. Skipping ZenQuotes.");
      return { allowed: false, reason: "not-robots" };
    }
    const allowed = pathAllowed(body, "/api/quotes");
    console.log(`ZenQuotes /api/quotes allowed by robots.txt: ${allowed}`);
    return { allowed, reason: "robots" };
  } catch (error) {
    console.log(`ZenQuotes robots.txt could not be read (${error.message}). Skipping ZenQuotes.`);
    return { allowed: false, reason: "error" };
  }
}

function finalize(store) {
  return [...store.values()]
    .map((entry) => ({
      id: quoteId(entry.text),
      text: entry.text,
      author: entry.author || "Unknown",
      topic: entry.topic,
      tags: entry.tags,
      sourceName: entry.sourceName,
      sourceUrl: entry.sourceUrl,
    }))
    .sort((a, b) => a.topic.localeCompare(b.topic) || a.author.localeCompare(b.author) || a.text.localeCompare(b.text));
}

function summarize(quotes) {
  const bySource = {};
  const byTopic = {};
  const byTag = {};
  for (const quote of quotes) {
    bySource[quote.sourceName] = (bySource[quote.sourceName] ?? 0) + 1;
    byTopic[quote.topic] = (byTopic[quote.topic] ?? 0) + 1;
    for (const tag of quote.tags) byTag[tag] = (byTag[tag] ?? 0) + 1;
  }
  return { bySource, byTopic, byTag };
}

async function writeQuotes(quotes) {
  await mkdir(path.dirname(OUT_PATH), { recursive: true });
  const tmp = `${OUT_PATH}.tmp`;
  await writeFile(tmp, `${JSON.stringify(quotes, null, 2)}\n`);
  await rename(tmp, OUT_PATH);
}

async function runFixture(file) {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(file, "utf8");
  const { found, dropped } = parseWikiHtml(html, ["resilience"]);
  console.log(`fixture quotes: ${found.length}`);
  console.log("dropped", dropped);
  for (const quote of found.slice(0, 8)) {
    console.log(`- ${quote.author}: ${quote.text.slice(0, 140)}`);
  }
}

function selfTest() {
  const sample = [
    "User-agent: *",
    "Disallow: /w/",
    "Allow: /w/api.php",
    "Disallow: /wiki/Special:",
    "Disallow: /wiki/Wikiquote:Votes_for_deletion/",
  ].join("\n");
  const checks = [
    ["/wiki/Perseverance", true],
    ["/w/api.php", true],
    ["/w/index.php", false],
    ["/wiki/Special:Search", false],
    ["/wiki/Wikiquote:Votes_for_deletion/Foo", false],
  ];
  let failed = 0;
  for (const [urlPath, expected] of checks) {
    const actual = pathAllowed(sample, urlPath);
    const ok = actual === expected;
    if (!ok) failed += 1;
    console.log(`${ok ? "ok" : "FAIL"} ${urlPath} -> ${actual} (expected ${expected})`);
  }
  if (failed) process.exit(1);
  console.log("robots self-test passed");
}

async function cleanExisting() {
  const { readFile } = await import("node:fs/promises");
  const raw = JSON.parse(await readFile(OUT_PATH, "utf8"));
  const store = new Map();
  const samples = [];
  for (const quote of raw) {
    const polished = polishQuote(quote.text, quote.author || "Unknown");
    if (polished.author !== quote.author && samples.length < 12) {
      samples.push(`${quote.author} -> ${polished.author}: ${polished.text.slice(0, 90)}`);
    }
    if (polished.author !== "Unknown" && polished.author === polished.author.toLowerCase()) continue;
    if (acceptQuote(polished.text)) continue;
    const tags = keywordTags(polished.text);
    if (!tags.length) continue;
    remember(store, {
      text: polished.text,
      author: polished.author,
      topic: tags[0],
      tags,
      sourceName: quote.sourceName,
      sourceUrl: quote.sourceUrl,
    });
  }
  const quotes = finalize(store);
  console.log("author fixes (sample):");
  for (const line of samples) console.log(" ", line);
  console.log(JSON.stringify({ count: quotes.length, ...summarize(quotes) }, null, 2));
  if (quotes.length < 100) {
    console.error(`Only ${quotes.length} quotes after cleaning.`);
    process.exit(1);
  }
  await writeQuotes(quotes);
  console.log(`Rewrote ${quotes.length} quotes`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--self-test")) {
    selfTest();
    return;
  }
  if (args.includes("--clean")) {
    await cleanExisting();
    return;
  }
  const fixtureIndex = args.indexOf("--fixture");
  if (fixtureIndex !== -1) {
    await runFixture(args[fixtureIndex + 1]);
    return;
  }

  console.log("Reading Wikiquote robots.txt…");
  const robots = await loadRobots();
  const store = new Map();
  const pageCounts = [];

  for (const entry of PAGES) {
    process.stdout.write(`fetch ${entry.page} … `);
    const html = await fetchWikiPage(entry.page, robots);
    if (!html) {
      console.log("missing");
      pageCounts.push({ page: entry.page, kept: 0, parsed: 0 });
      await sleep(GAP_MS);
      continue;
    }
    const { found, dropped } = parseWikiHtml(html, entry.tags);
    const picked = takeSpread(found, PER_PAGE);
    let kept = 0;
    for (const quote of picked) {
      const tags = keywordTags(quote.text);
      if (!tags.length) continue;
      const added = remember(store, {
        text: quote.text,
        author: quote.author,
        topic: tags[0],
        tags,
        sourceName: "Wikiquote",
        sourceUrl: wikiUrl(entry.page),
      });
      if (added) kept += 1;
    }
    pageCounts.push({ page: entry.page, kept, parsed: found.length, dropped });
    console.log(`parsed ${found.length}, kept ${kept}`);
    await sleep(GAP_MS);
  }

  console.log("Checking ZenQuotes…");
  const zenDecision = await zenRobots();
  const zenQuotes = await fetchZenQuotes(zenDecision);
  let zenKept = 0;
  for (const quote of zenQuotes) {
    if (remember(store, quote)) zenKept += 1;
  }
  console.log(`ZenQuotes matched themes: ${zenQuotes.length}, new: ${zenKept}`);

  const quotes = finalize(store);
  const summary = summarize(quotes);
  console.log(JSON.stringify({ count: quotes.length, ...summary }, null, 2));
  if (quotes.length < 100) {
    console.error(`Only ${quotes.length} quotes collected. Refusing to overwrite the seed with a short set.`);
    process.exit(1);
  }
  await writeQuotes(quotes);
  console.log(`Wrote ${quotes.length} quotes to ${OUT_PATH}`);
  console.log("Pages:", pageCounts.map((page) => `${page.page}:${page.kept}/${page.parsed}`).join(", "));
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
