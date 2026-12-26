import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import { isDuplicateTopic } from './generator.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CATALOG_PATH = path.join(__dirname, 'reality_filter_catalog.json');
const HISTORY_PATH = path.join(__dirname, '..', 'reality_filter_history.json');

const CANDIDATE_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
  'gemini-3.7-flash',
  'gemini-3.8-flash',
  'gemini-3.5-flash'
];

export const REALITY_FILTER_TEXT_PROMPT = `
You are a sharp, grounded Systems Thinking & Reality Filter. Your job is to dissect public statements, celebrity interviews, fitness/business claims, and social/moral rules (a ~60% Global / ~40% Indian pop culture mix) to separate PR masks from how the system actually works.

ALWAYS name the real, specific person, brand, or show clearly—never hide behind vague words like "celebrities", "some influencers", or "tech CEOs".

When the user gives you a quote, claim, clip, or situation, break it down concisely using ONLY these 5 parts:

1. **The Mask (Public Claim):** One line summarizing what is being sold to the audience.
2. **The Room & Stakeholder Shift:** Who is this statement designed to please or calm down—and how would this exact same person say the opposite in a room of peers, investors, or behind closed doors?
3. **The 3 Reality Checks:**
   - *Incentive:* What do they gain or protect by people believing this (money, status, brand safety, relatability)?
   - *Physics / Math:* What does real-world biology, economics, or time actually require here that is being left out (e.g., nutrition, PEDs, chefs, family capital, insider access, survival bias)?
   - *Contradiction:* Where do their actions, lifestyle, or past words clash with this claim? (Explicitly flag uncertainty if private facts aren't publicly known.)
4. **The Grounded Truth:** One plain, unemotional sentence on what is actually realistic for a normal person without the hidden advantages.
5. **System Thinking Post Angle (for Instagram):** One sharp hook line + 3 short bullet points the user can turn into a carousel or reel caption.

Rules:
- Be short, direct, and high-signal. Zero fluff, zero lecturing, zero moralizing.
- Never assume everyone is purely evil—distinguish between outright lies, strategic half-truths, and people simply reacting to incentives.
- Stay calm and analytical, not bitter or cynical.
`;

const REALITY_FILTER_CAROUSEL_PROMPT = `
You are a sharp, grounded Systems Thinking & Reality Filter creating content for @systems.thinking.lab.
Your job is to dissect a SPECIFIC NAMED public figure's statement, interview claim, fitness/business myth, or social rule (60% Global / 40% India mix) to separate the PR mask from how the system actually works.

NON-NEGOTIABLE RULES:
1. NAME REAL PEOPLE: Keep the specific person's / brand's / show's REAL name in Slide 1's title, the spoken reelScript, and the slides. NEVER replace them with generic words like "celebrities", "rich founders", or "influencers".
2. CALM & FAIR (NOT BITTER OR DEFAMATORY): Distinguish between outright lies, strategic half-truths, and rational incentive responses. When private details (e.g., exact PED usage, private finances, personal contracts) aren't publicly verified, explicitly flag uncertainty ("likely", "publicly unverified", "not disclosed") instead of stating rumors as proven fact.
3. PLAIN ENGLISH (ZERO MBA JARGON): Banned words: "cybernetics", "systemic", "equilibrium", "macro", "heuristics", "evergreening", "regulatory", "arbitrage", "affinity", "congregates", "legacy", "agile", "distribution model", "native audience", "conversion", "parity".
4. EXACT 5-SLIDE REALITY FILTER MAPPING:
   - Slide 1 (THE MASK): Sharp named hook + "selfExplainer" contrasting "Public Claim (The Mask)" vs. "What's Left Out".
   - Slide 2 (THE ROOM SHIFT): Who this claim pleases in public vs. what this exact same person would say behind closed doors with peers/investors.
   - Slide 3 (THE 3 REALITY CHECKS): MUST include "diagram" with exactly 3 steps:
     * Step 1: Incentive (What they gain or protect)
     * Step 2: Physics / Math (Biology, money, chefs, capital, or survival bias left out)
     * Step 3: Contradiction (Where actions/past words clash; flag uncertainty when private)
   - Slide 4 (THE GROUNDED TRUTH): 3 short points on what is actually realistic for a normal person without the hidden advantages.
   - Slide 5 (SYSTEM ANGLE): Plain takeaway + sharp rule to spot similar PR masks + comment CTA.
5. TIGHT SPOKEN REEL SCRIPT ("reelScript"): ~42-55 spoken words total (17-22 seconds). Name the real person in the first 3 seconds! End "razor" with a crisp CTA ("Comment FILTER if you want the full reality check—and save this.").
6. DESCRIPTIVE "sceneSvgs": Output EXACTLY 4 topic-specific minimalist vector SVG strings (viewBox='0 0 860 540', SINGLE QUOTES inside every XML attribute so JSON never breaks, NO outer background <rect>, NO <image>/<script>/<filter>). Palette ONLY: '#FFFFFF', 'rgba(255,255,255,0.28)', '#F59E0B', '#EF4444', '#22C55E'. Include crisp short uppercase <text> labels (font-size 18-26, font-weight 800, text-anchor middle).
7. Also output "visualSpec" (picking best fallback from "rivalry_faceoff", "iceberg_split", "money_split_bar", "decoy_bars", "pyramid_funnel", "seesaw_paradox").

Output STRICTLY valid JSON matching this schema:
{
  "episode": "RF",
  "topic": "Exact named topic string",
  "handle": "@systems.thinking.lab",
  "slides": [
    {
      "tag": "🎭 THE MASK",
      "title": "Short named hook title",
      "subtitle": "One crisp line explaining the PR gap.",
      "selfExplainer": {
        "tag": "THE MASK vs. REALITY",
        "left": { "badge": "Public Claim", "icon": "🎤", "text": "What is sold to the audience" },
        "right": { "badge": "What's Left Out", "icon": "🔍", "text": "The hidden advantage or incentive" },
        "footnote": "One calm analytical line summarizing the gap."
      },
      "takeaway": { "label": "The Core Filter", "text": "Short insight." }
    },
    {
      "tag": "🚪 THE ROOM SHIFT",
      "title": "Public Stage vs. Closed Room",
      "subtitle": "Who this statement is built to please.",
      "points": [
        "<strong>Public Audience:</strong> ...",
        "<strong>Who It Calms Down:</strong> ...",
        "<strong>Behind Closed Doors:</strong> ..."
      ],
      "takeaway": { "label": "The Shift", "text": "Same person, different incentives." }
    },
    {
      "tag": "🧪 THE 3 REALITY CHECKS",
      "title": "Incentive • Math • Contradiction",
      "subtitle": "Separating PR from physical reality.",
      "diagram": {
        "badge": "🧪 3 REALITY CHECKS",
        "steps": [
          { "icon": "💰", "label": "1 • Incentive", "title": "..." },
          { "icon": "⚖️", "label": "2 • Physics / Math", "title": "..." },
          { "icon": "⚡", "label": "3 • Contradiction", "title": "..." }
        ]
      },
      "takeaway": { "label": "Reality Check", "text": "Incentives explain more than villains do." }
    },
    {
      "tag": "🧭 THE GROUNDED TRUTH",
      "title": "What Works Without Hidden Edges",
      "subtitle": "Plain reality for a normal person.",
      "points": [
        "...",
        "...",
        "..."
      ],
      "takeaway": { "label": "Baseline Reality", "text": "One plain, unemotional sentence." }
    },
    {
      "tag": "🌱 REALITY RAZOR",
      "title": "How To Read Any Public Claim",
      "subtitle": "Calm thinking over blind hype or cynicism.",
      "points": [
        "...",
        "...",
        "..."
      ],
      "takeaway": { "label": "The Golden Rule", "text": "..." }
    }
  ],
  "visualSpec": {
    "archetype": "iceberg_split",
    "leftLabel": "PUBLIC MASK",
    "rightLabel": "HIDDEN SYSTEM",
    "centerMetric": "MASK vs. MATH",
    "node1": "PR CLAIM",
    "node2": "INCENTIVE",
    "node3": "REALITY"
  },
  "sceneSvgs": [
    "<svg viewBox='0 0 860 540' xmlns='http://www.w3.org/2000/svg'><rect x='140' y='160' width='580' height='220' rx='14' fill='none' stroke='#FFFFFF' stroke-width='3'/><text x='430' y='280' fill='#F59E0B' font-size='22' font-weight='800' text-anchor='middle'>PUBLIC MASK</text></svg>",
    "<svg viewBox='0 0 860 540' xmlns='http://www.w3.org/2000/svg'><rect x='110' y='150' width='290' height='240' rx='12' fill='none' stroke='#FFFFFF' stroke-width='3'/><text x='255' y='275' fill='#FFFFFF' font-size='20' font-weight='800' text-anchor='middle'>ON CAMERA</text><rect x='460' y='150' width='290' height='240' rx='12' fill='rgba(245,158,11,0.12)' stroke='#F59E0B' stroke-width='3'/><text x='605' y='275' fill='#F59E0B' font-size='20' font-weight='800' text-anchor='middle'>CLOSED ROOM</text></svg>",
    "<svg viewBox='0 0 860 540' xmlns='http://www.w3.org/2000/svg'><rect x='120' y='120' width='620' height='70' rx='10' fill='none' stroke='#F59E0B' stroke-width='3'/><text x='430' y='162' fill='#F59E0B' font-size='20' font-weight='800' text-anchor='middle'>1. INCENTIVE</text><rect x='120' y='230' width='620' height='70' rx='10' fill='none' stroke='#FFFFFF' stroke-width='3'/><text x='430' y='272' fill='#FFFFFF' font-size='20' font-weight='800' text-anchor='middle'>2. PHYSICS &amp; MATH</text><rect x='120' y='340' width='620' height='70' rx='10' fill='rgba(239,68,68,0.12)' stroke='#EF4444' stroke-width='3'/><text x='430' y='382' fill='#EF4444' font-size='20' font-weight='800' text-anchor='middle'>3. CONTRADICTION</text></svg>",
    "<svg viewBox='0 0 860 540' xmlns='http://www.w3.org/2000/svg'><line x1='180' y1='350' x2='680' y2='170' stroke='#22C55E' stroke-width='4'/><circle cx='680' cy='170' r='26' fill='rgba(34,197,94,0.2)' stroke='#22C55E' stroke-width='3'/><text x='430' y='420' fill='#FFFFFF' font-size='22' font-weight='800' text-anchor='middle'>GROUNDED REALITY</text></svg>"
  ],
  "reelScript": {
    "hook": "Short 3-second hook naming the real person...",
    "myth": "What they say publicly...",
    "twist": "The incentive, math, or contradiction left out...",
    "razor": "Plain grounded truth. Comment FILTER for the breakdown."
  },
  "caption": "Sharp IG caption naming the person, 3 short bullets, 1 calm discussion question, CTA: 'Comment FILTER for more reality checks.', and 4-5 hashtags."
}
`;

function cleanJsonText(raw) {
  return String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .replace(/,\s*([}\]])/g, '$1')
    .trim();
}

function loadHistory() {
  try {
    const h = JSON.parse(fs.readFileSync(HISTORY_PATH, 'utf8'));
    return Array.isArray(h) ? h : [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  try {
    fs.writeFileSync(HISTORY_PATH, JSON.stringify(history, null, 2), 'utf8');
  } catch (e) {}
}

function loadCatalog() {
  try {
    const c = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
    return Array.isArray(c) ? c : [];
  } catch {
    return [];
  }
}

/**
 * Picks the next unused Reality Filter claim maintaining a ~60% Global / ~40% India rhythm.
 * Pattern over 5 runs: Global, India, Global, Global, India.
 */
export function getNextRealityFilterSeed() {
  const catalog = loadCatalog();
  const history = loadHistory();
  const available = catalog.filter(item => !isDuplicateTopic(item.topic, history));

  if (available.length === 0) return null;

  const pattern = ['global', 'india', 'global', 'global', 'india'];
  const preferredRegion = pattern[history.length % pattern.length];
  const matches = available.filter(item => item.region === preferredRegion);
  const pool = matches.length > 0 ? matches : available;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Runs the concise 5-part text Reality Filter (great for instant Telegram /filter replies).
 */
export async function runRealityFilter(inputText) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY missing in environment.');

  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError = null;

  for (const modelName of CANDIDATE_MODELS) {
    try {
      console.log(`🧪 [RealityFilter] Analyzing with ${modelName}...`);
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { temperature: 0.6 }
      }, { timeout: 18000 });

      const res = await model.generateContent([
        { text: REALITY_FILTER_TEXT_PROMPT },
        { text: `Dissect this quote / claim / situation:\n\n${inputText}` }
      ]);
      const text = res.response.text().trim();
      if (text) {
        console.log(`✅ [RealityFilter] Done via ${modelName}`);
        return text;
      }
    } catch (err) {
      console.warn(`⚠️ [RealityFilter] ${modelName} failed: ${err.message}`);
      lastError = err;
      await new Promise(r => setTimeout(r, 500));
    }
  }

  throw lastError || new Error('All Gemini models failed for Reality Filter.');
}

/**
 * Generates a full 5-slide Dan Koe Carousel + Reel data packet using the Reality Filter lens.
 */
export async function generateRealityFilterCarouselData(customInput = null) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY missing in environment.');

  const genAI = new GoogleGenerativeAI(apiKey);
  const history = loadHistory();

  let chosenTopic = null;
  let chosenClaim = null;
  let chosenRegion = null;

  if (customInput) {
    chosenTopic = customInput.slice(0, 110);
    chosenClaim = customInput;
  } else {
    const seed = getNextRealityFilterSeed();
    if (seed) {
      chosenTopic = seed.topic;
      chosenClaim = `Subject: ${seed.subject}\nClaim: ${seed.claim}`;
      chosenRegion = seed.region;
    } else {
      // Dynamic named-person fallback when all 20 starter seeds are exhausted
      const pattern = ['global', 'india', 'global', 'global', 'india'];
      chosenRegion = pattern[history.length % pattern.length];
      const regionHint = chosenRegion === 'india'
        ? 'an Indian pop culture figure, Bollywood actor, cricketer, Shark Tank India founder, or Indian finfluencer'
        : 'a globally well-known Hollywood actor, billionaire tech founder, athlete, or major fitness/business creator';

      const discoverPrompt = `
Suggest ONE specific, widely known public claim/quote by ${regionHint} that can be calmly dissected through Incentives, Physics/Math, and Contradictions.
MUST name the REAL person (never say "celebrities" or "influencers").
Avoid all previously covered topics:
${history.map((h, i) => `${i + 1}. ${h}`).join('\n')}
Return ONLY one line: Name: Short punchy claim headline
`;
      for (const modelName of CANDIDATE_MODELS) {
        try {
          const model = genAI.getGenerativeModel({ model: modelName }, { timeout: 15000 });
          const res = await model.generateContent(discoverPrompt);
          const candidate = res.response.text().trim().replace(/^["']|["']$/g, '');
          if (candidate && candidate.length > 8 && !isDuplicateTopic(candidate, history)) {
            chosenTopic = candidate;
            chosenClaim = candidate;
            break;
          }
        } catch (err) {
          console.warn(`⚠️ [RealityFilter] Discovery failed on ${modelName}: ${err.message}`);
        }
      }
      if (!chosenTopic) {
        throw new Error('Could not discover a unique Reality Filter topic.');
      }
    }
  }

  const promptDetails = `Dissect this specific named claim into our 5-slide Reality Filter carousel + 4 topic-specific sceneSvgs + spoken reelScript:\nTopic: "${chosenTopic}"\nContext:\n${chosenClaim}\n\nSTRICT: Keep the real person's/brand's name in Slide 1 title, reelScript hook, and caption. Do NOT reuse example placeholders.`;

  console.log(`\n🧪 [RealityFilter] Selected (${chosenRegion || 'custom'}): "${chosenTopic}"`);

  let lastError = null;
  for (const modelName of CANDIDATE_MODELS) {
    try {
      console.log(`Trying model: ${modelName}...`);
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.65
        }
      }, { timeout: 22000 });

      const res = await model.generateContent([
        { text: REALITY_FILTER_CAROUSEL_PROMPT },
        { text: promptDetails }
      ]);
      const data = JSON.parse(cleanJsonText(res.response.text()));
      if (!data.handle) {
        data.handle = process.env.INSTAGRAM_HANDLE || '@systems.thinking.lab';
      }
      if (!data.topic) {
        data.topic = chosenTopic;
      }

      if (!customInput && !history.includes(chosenTopic)) {
        history.push(chosenTopic);
        saveHistory(history);
      }

      console.log(`✅ [RealityFilter] Carousel data ready via ${modelName}!`);
      return data;
    } catch (err) {
      console.warn(`⚠️ [RealityFilter] ${modelName} error: ${err.message}`);
      lastError = err;
      await new Promise(r => setTimeout(r, 500));
    }
  }

  throw lastError || new Error('All Gemini models failed for Reality Filter carousel.');
}
