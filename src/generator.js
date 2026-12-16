import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SPICY_PILLARS = [
  'craft_design_secrets',
  'talent_vs_ownership',
  'mindset_wealth_contrast',
  'ethical_leverage',
  'hidden_system_traps'
];

const SYSTEM_PROMPT = `
You are an investigative writer for @systems.thinking.lab (AG)—explaining hidden design secrets (like why guitar tuning is E-A-D-G-B-E), why talent doesn't equal wealth, rich vs. poor mindset gaps, and how creators/builders win ethically without manipulation.

Core Style Rules:
1. THE DINNER TABLE TEST: If told to a smart creator, musician, or builder over coffee, would they stop and say: "Wait—seriously?! Show me how that works."
2. HIGH INSIGHT, 6TH-GRADE PLAIN ENGLISH (ZERO MBA / TEXTBOOK WORDS):
   - Strictly BANNED words ANYWHERE in titles, slides, or voiceover: "cybernetics", "systemic", "equilibrium", "macro", "percolation", "diagnostic", "rational utility", "suboptimization", "heuristics", "evergreening", "molecule", "generics", "regulatory", "monopoly", "monopolies", "arbitrage", "affinity", "congregates", "legacy", "agile", "distribution model", "native audience", "rented mass-media", "returns", "leverage" (prefer "multiplier", "asset", or "scale" unless explaining Leverage explicitly), "organic", "conversion", "parity", "aggregators", "exhibitors".
   - Write concrete, personal hooks ("Why Guitar Tuning Breaks Its Own Math On String 5", "Why The Best Guitarist In Town Is Still Broke").
3. PLAYERS & ETHICAL WINNING: Show WHO holds the real advantage vs. WHO stays stuck trading hours—and end with clean, honest leverage without sleazy manipulation.
4. SPOKEN REEL SCRIPT ("reelScript"): Write crisp, curious, natural spoken English (~18-24 seconds total when read aloud at brisk pace). Start with an immediate visual mystery in the first 3 seconds. Keep all 4 lines punchy.
5. DESCRIPTIVE VISUAL ARCHITECTURE ("sceneSvgs" + fallback "visualSpec"):
   - MOST IMPORTANT: Output "sceneSvgs" as an array of EXACTLY 4 topic-specific minimalist vector SVG strings (one per Reel Scene: 1=The Hook/Object, 2=The Common Myth/Setup, 3=The Hidden Truth/Flip, 4=The Golden Rule).
   - Every SVG MUST strictly follow this Dan Koe visual grammar:
     * Root tag: <svg viewBox="0 0 860 540" xmlns="http://www.w3.org/2000/svg"> (NO outer background <rect> filling 860x540; transparent background!).
     * IMPORTANT JSON SAFETY: Use SINGLE QUOTES inside every SVG attribute (e.g. <svg viewBox='0 0 860 540'><rect x='100' .../>) so double-quotes never break JSON parsing!
     * Draw LITERAL, IMMEDIATELY RECOGNIZABLE objects/schematics for THIS specific topic inside x: 70..790, y: 60..480 (e.g., guitar neck + 6 horizontal strings + vertical frets + glowing finger dots; studio mixing board faders; tall bar columns + stacked coins; stage spotlight vs contract slices). Prefer expressive recognizable silhouettes/boxes/fretboards over bare single lines.
     * ONLY use simple geometric tags: <line>, <rect>, <circle>, <ellipse>, <polygon>, <polyline>, <path>, <text> (NO <image>, NO <script>, NO <filter>).
     * Color palette ONLY: white "#FFFFFF", soft slate "rgba(255,255,255,0.28)", warm amber gold "#F59E0B" (highlight/answer), crimson "#EF4444" (broken/trap), green "#22C55E" (win/asset). Keep fills "none" or subtle transparent tint "rgba(245,158,11,0.16)". Use stroke-width="2" to "4".
     * Include short crisp uppercase <text> callouts (max 2-4 words per label, font-size="18" to "26", font-weight="800", text-anchor="middle") spaced cleanly so labels never overlap lines or shapes!
   - Also keep "visualSpec" (picking best fallback from "pyramid_funnel", "chokepoint_network", "seesaw_paradox", "backfire_loop", "decoy_bars", "spiral_escalation", "growth_crash_curve", "iceberg_split", "rivalry_faceoff", "money_split_bar").

5-Slide Narrative Structure:
- Slide 1: THE HOOK / COVER. High curiosity headline. MUST include "selfExplainer" contrasting "The Common Myth" vs "The Dirty Truth / Real Mechanism".
- Slide 2: THE SEDUCTION / SETUP (Why the intuitive idea sounded so sensible or how people get lured in).
- Slide 3: THE UNSEEN HUSTLE (MUST include "diagram" showing the 3-step chain reaction: 1. The Bait 2. The Shift 3. The Trap).
- Slide 4: THE FORENSIC PROOF (Real numbers, industry proofs, and wild consequences).
- Slide 5: THE STREET RAZOR (1 memorable mental razor for money, power, and everyday life).

Slide 1 Self-Explainer Requirement:
- "tag": "THE 5-SECOND EXPLAINER"
- "left": { "badge": "What We Believe", "icon": "emoji", "text": "Common intuition or public myth..." }
- "right": { "badge": "The Dirty Reality", "icon": "emoji", "text": "What actually happens behind closed doors..." }
- "footnote": "A 1-line quote summarizing the paradox"

Slide 3 Diagram Requirement:
- "badge": "🔄 THE HIDDEN CHAIN REACTION"
- Exactly 3 steps:
  - Step 1: { "icon": "🎣", "label": "Step 1 • The Bait", "title": "The attractive initial move or rule" }
  - Step 2: { "icon": "⚙️", "label": "Step 2 • The Shift", "title": "Incentives warp human behavior" }
  - Step 3: { "icon": "💥", "label": "Step 3 • The Trap", "title": "The counter-intuitive result or extraction" }

Instagram Caption:
- Provocative 1-line hook.
- 4 punchy bullet points using conversational English.
- 1 thought-provoking discussion question.
- Call to action: "Save this post for later."
- 4-5 unique, hyper-relevant hashtags tailored strictly to this case study.

Output MUST be strictly valid JSON matching this schema:
{
  "episode": "01",
  "topic": "The Drug Dealer Paradox",
  "handle": "@systems.thinking.lab",
  "slides": [
    {
      "tag": "💰 THE ILLICIT MARKET",
      "title": "Why 95% of Drug Dealers Live With Their Moms",
      "subtitle": "The brutal corporate tournament inside street gangs.",
      "selfExplainer": {
        "tag": "THE 5-SECOND EXPLAINER",
        "left": {
          "badge": "The Movie Myth",
          "icon": "💵",
          "text": "Dealing contraband is a fast path to easy untaxed riches."
        },
        "right": {
          "badge": "The Real Ledger",
          "icon": "🏚️",
          "text": "Foot soldiers make $3.50/hour, taking 100% of the bullets."
        },
        "footnote": "A street gang is structured identically to a corporate law firm."
      },
      "takeaway": {
        "label": "The Tournament Trap",
        "text": "Massive rewards at the top trick thousands into working for pennies."
      }
    },
    {
      "tag": "📊 THE INCENTIVE SETUP",
      "title": "Why Anyone Takes The Job",
      "subtitle": "Economist Sudhir Venkatesh got a gang's real financial books.",
      "points": [
        "<strong>The Dream:</strong> Top leaders make $100,000+ a year tax-free.",
        "<strong>The Pyramid:</strong> 200 foot soldiers compete for 1 promotion.",
        "<strong>The Reality:</strong> The hourly wage is lower than McDonald's."
      ],
      "takeaway": {
        "label": "The Seduction",
        "text": "People risk prison not for current pay, but for a 1% lottery ticket."
      }
    },
    {
      "tag": "🔄 THE UNSEEN HUSTLE",
      "title": "The Gang Franchise Blueprint",
      "subtitle": "How top bosses extract extreme loyalty without paying wages.",
      "diagram": {
        "badge": "🔄 THE RECRUITMENT LOOP",
        "steps": [
          { "icon": "🎟️", "label": "Step 1 • The Lottery", "title": "Recruits see the boss drive a Mercedes" },
          { "icon": "🩸", "label": "Step 2 • The Grind", "title": "Soldiers endure violence for below-minimum wage" },
          { "icon": "👑", "label": "Step 3 • The Funnel", "title": "Boss keeps 90% of revenue while soldiers absorb all police risk" }
        ]
      },
      "takeaway": {
        "label": "The Economic Truth",
        "text": "High risk does not guarantee high pay when supply of labor is infinite."
      }
    },
    {
      "tag": "🌍 EVERYDAY PROOF",
      "title": "It Happens In Legal Industries Too",
      "subtitle": "The same tournament logic runs across corporate life.",
      "points": [
        "<strong>Hollywood Actors:</strong> 90% earn under $1,000/year to feed the star lottery.",
        "<strong>Fashion Models:</strong> Walk runways for free clothes hoping for a Vogue cover.",
        "<strong>Junior Analysts:</strong> Work 90-hour weeks for the distant partner seat."
      ],
      "takeaway": {
        "label": "The Universal Pattern",
        "text": "Any industry with glamorous top prizes underpays everyone at the bottom."
      }
    },
    {
      "tag": "🌱 THE STREET RAZOR",
      "title": "How To Spot A Tournament Trap",
      "subtitle": "Protect your time and energy from asymmetric exploitation.",
      "points": [
        "Ask: 'Am I paid for current output, or am I gambling on a promotion?'",
        "If thousands of peers want your seat, the boss has zero reason to pay you fairly.",
        "Compete in arenas with fair baseline pay, not winner-take-all lotteries."
      ],
      "takeaway": {
        "label": "The Golden Rule",
        "text": "Never trade guaranteed risk for an improbable lottery ticket."
      }
    }
  ],
  "visualSpec": {
    "archetype": "pyramid_funnel",
    "leftLabel": "LOTTERY DREAM",
    "rightLabel": "$3.50/HR GRIND",
    "centerMetric": "TOP 1% • 90% CUT",
    "node1": "BOSS MERCEDES",
    "node2": "200 FOOT SOLDIERS",
    "node3": "90% EXTRACTED"
  },
  "sceneSvgs": [
    "<svg viewBox='0 0 860 540' xmlns='http://www.w3.org/2000/svg'><polygon points='430,70 150,430 710,430' fill='none' stroke='#FFFFFF' stroke-width='3'/><line x1='345' y1='180' x2='515' y2='180' stroke='#F59E0B' stroke-width='3'/><circle cx='430' cy='125' r='24' fill='rgba(245,158,11,0.2)' stroke='#F59E0B' stroke-width='3'/><text x='430' y='132' fill='#F59E0B' font-size='18' font-weight='800' text-anchor='middle'>TOP 1%</text><text x='430' y='330' fill='#FFFFFF' font-size='22' font-weight='800' text-anchor='middle'>99% GRIND FOR $3.50/HR</text></svg>",
    "<svg viewBox='0 0 860 540' xmlns='http://www.w3.org/2000/svg'><rect x='140' y='210' width='240' height='120' rx='14' fill='none' stroke='#FFFFFF' stroke-width='3'/><text x='260' y='278' fill='#FFFFFF' font-size='20' font-weight='800' text-anchor='middle'>FAST CASH DREAM</text><line x1='380' y1='270' x2='480' y2='270' stroke='#F59E0B' stroke-width='3' stroke-dasharray='8 8'/><circle cx='590' cy='270' r='85' fill='rgba(245,158,11,0.14)' stroke='#F59E0B' stroke-width='3'/><text x='590' y='276' fill='#F59E0B' font-size='20' font-weight='800' text-anchor='middle'>1% LOTTERY ODDS</text></svg>",
    "<svg viewBox='0 0 860 540' xmlns='http://www.w3.org/2000/svg'><rect x='120' y='130' width='620' height='80' rx='10' fill='rgba(245,158,11,0.18)' stroke='#F59E0B' stroke-width='3'/><text x='430' y='178' fill='#F59E0B' font-size='22' font-weight='800' text-anchor='middle'>BOSS KEEPS 90% PROFIT</text><rect x='120' y='290' width='620' height='80' rx='10' fill='rgba(239,68,68,0.16)' stroke='#EF4444' stroke-width='3'/><text x='430' y='338' fill='#EF4444' font-size='22' font-weight='800' text-anchor='middle'>SOLDIERS TAKE 100% RISK</text></svg>",
    "<svg viewBox='0 0 860 540' xmlns='http://www.w3.org/2000/svg'><line x1='180' y1='360' x2='680' y2='160' stroke='#22C55E' stroke-width='4'/><circle cx='680' cy='160' r='28' fill='rgba(34,197,94,0.2)' stroke='#22C55E' stroke-width='3'/><text x='430' y='420' fill='#FFFFFF' font-size='22' font-weight='800' text-anchor='middle'>OWNERSHIP BEATS TOURNAMENTS</text></svg>"
  ],
  "reelScript": {
    "hook": "Wait—why do 95 percent of street drug dealers still live with their moms?!",
    "myth": "You'd think selling contraband is an easy shortcut to fast, untaxed cash, right?",
    "twist": "Turns out, real gang ledgers show foot soldiers earn three fifty an hour while taking all the risk!",
    "razor": "Whenever thousands chase one crown, everyone at the bottom pays the price. Save this."
  },
  "caption": "Full Instagram caption text..."
}
`;

/**
 * Loads master catalog of 100+ spicy case studies and picks the optimal unposted seed.
 */
export function getNextSpicySeed(customTopic = null) {
  const catalogPath = path.join(__dirname, 'spicy_catalog.json');
  const historyPath = path.join(__dirname, '..', 'history.json');

  let catalog = [];
  try { catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')); } catch(e) {}

  let history = [];
  try { history = JSON.parse(fs.readFileSync(historyPath, 'utf8')); } catch(e) {}

  if (customTopic) {
    return { topic: customTopic, seed: null };
  }

  // Normalize history for flexible deduplication
  const normalizedHistory = history.map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));

  // Filter catalog items that haven't been posted yet
  const available = catalog.filter(item => {
    const normTopic = item.topic.toLowerCase().replace(/[^a-z0-9]/g, '');
    const normId = (item.id || '').toLowerCase();
    return !normalizedHistory.some(h => h.includes(normTopic.slice(0, 20)) || normTopic.includes(h.slice(0, 20)));
  });

  if (available.length > 0) {
    // Rotate across the 5 focused pillars ONLY so uncategorized legacy shock topics don't dilute the brand
    const targetPillar = SPICY_PILLARS[history.length % SPICY_PILLARS.length];
    const pillarMatches = available.filter(item => item.category === targetPillar);

    if (pillarMatches.length > 0) {
      const chosen = pillarMatches[Math.floor(Math.random() * pillarMatches.length)];
      return { topic: chosen.topic, seed: chosen };
    }
  }

  return { topic: null, seed: null };
}

function cleanJsonText(raw) {
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');
  return cleaned;
}

export async function generateCarouselData(customTopic = null) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined in your environment (.env file).');
  }

  const genAI = new GoogleGenerativeAI(apiKey);

  // High-availability fallback chain
  const candidateModels = [
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
    'gemini-3.7-flash',
    'gemini-3.8-flash',
    'gemini-3.5-flash',
    'gemini-3.5-flash-lite'
  ];

  const historyPath = path.join(__dirname, '..', 'history.json');
  let history = [];
  try { history = JSON.parse(fs.readFileSync(historyPath, 'utf8')); } catch(e) {}

  // 1. Get spicy seed from 100+ Master Catalog
  const { topic: seedTopic, seed } = getNextSpicySeed(customTopic);
  let chosenTopic = seedTopic;

  // 2. If catalog is exhausted or dynamic generation requested
  if (!chosenTopic) {
    console.log(`🧠 Master Catalog exhausted! Generating fresh Freakonomics concept with Gemini (avoiding ${history.length} past topics)...`);

    const topicPrompt = `
You are the creative director for @systems.thinking.lab (AG) on Instagram.
We explain hidden design secrets, creative craft myths, rich vs. poor mindset gaps, why talent doesn't equal wealth, and how makers/musicians win cleanly without shady manipulation.

Here is the EXACT list of all topics we have ALREADY published:
${history.map((h, i) => `${i + 1}. ${h}`).join('\n')}

RULES FOR CHOOSING A TOPIC:
1. VISUAL & CURIOSITY TEST: Pick a topic where an everyday person or creator immediately wonders "Wait—why was it built like that?" AND can picture a concrete visual diagram (a guitar neck, piano keys, stage, studio board, contract pie, price tag).
2. FORBIDDEN JARGON: Strictly avoid abstract textbook phrases ("Cybernetics", "Suboptimization", "Ergodicity", "Equilibrium", "Affinity").
3. FOCUS ON 5 CREATOR & SYSTEMS REALMS:
   - Craft & Design Secrets (why guitar tuning is E-A-D-G-B-E, why piano keys are 7+5, why camera sensors crop, why cinema seats face angles)
   - Talent vs. Wealth Reality (why great session musicians stay broke, why best coder earns less than distributor, who owns publishing/masters)
   - Poor vs. Rich Mindset (guilt over charging vs fair profit, buying flex vs buying time, waiting for permission vs taking fast shots)
   - Ethical Leverage (winning without manipulation, direct audience vs algorithm rent, building once and earning cleanly)
   - Everyday Hidden Systems (menu traps, pricing decoys, silent industry bottlenecks)
4. Return ONLY a single line in this exact format:
   Name of Concept: Punchy 8-12 word subtitle explaining the hidden design rule or truth
`;

    for (const modelName of candidateModels) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const res = await model.generateContent(topicPrompt);
        const suggested = res.response.text().trim().replace(/^["']|["']$/g, '');
        if (suggested && suggested.length > 5) {
          chosenTopic = suggested;
          console.log(`💡 Gemini discovered unique fresh Freakonomics topic: "${chosenTopic}"`);
          break;
        }
      } catch (err) {
        console.log(`Topic discovery fallback on ${modelName}:`, err.message);
      }
    }

    if (!chosenTopic) {
      chosenTopic = "The Counterfeit Sneaker Pipeline: Why fake Jordans use the exact same leather as official factories";
    }
  }

  // Record into history
  if (!history.includes(chosenTopic)) {
    history.push(chosenTopic);
    try { fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), 'utf8'); } catch(e) {}
  }

  // Construct context-rich prompt for full breakdown (customTopic always bypasses catalog!)
  let promptDetails = `Create a 5-slide plain-English systems breakdown with a 5-second selfExplainer on Slide 1, a 3-step diagram on Slide 3, a punchy spoken reelScript, and 4 rich topic-specific minimalist SVG schematics in "sceneSvgs" (each strictly viewBox="0 0 860 540" drawing concrete recognizable objects/diagrams for THIS topic—not generic circles!) for topic: "${chosenTopic}".`;
  if (seed) {
    promptDetails += `\nCore Case Context:\nHook: ${seed.hook}\nMechanism: ${seed.mechanism}\nCommon Myth: ${seed.intuition}\nDirty Reality: ${seed.reality}`;
  }

  console.log(`\n🎯 Selected Spicy Topic: "${chosenTopic}"`);
  console.log(`Querying Gemini with prompt: "${promptDetails}"...`);

  let lastError = null;
  for (const modelName of candidateModels) {
    try {
      console.log(`Trying model: ${modelName}...`);
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.7
        }
      });

      const response = await model.generateContent([
        { text: SYSTEM_PROMPT },
        { text: promptDetails }
      ]);

      const responseText = response.response.text();
      const carouselData = JSON.parse(cleanJsonText(responseText));

      if (!carouselData.handle) {
        carouselData.handle = process.env.INSTAGRAM_HANDLE || '@systems.thinking.lab';
      }

      console.log(`✅ Generation succeeded with ${modelName}!`);
      return carouselData;
    } catch (err) {
      console.log(`⚠️ Model ${modelName} returned error: ${err.message}. Trying next fallback...`);
      lastError = err;
      await new Promise(r => setTimeout(r, 600));
    }
  }

  throw lastError;
}
