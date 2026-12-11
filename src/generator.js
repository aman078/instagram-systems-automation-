import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SPICY_PILLARS = [
  'illicit_markets',
  'confidence_games',
  'corporate_rackets',
  'perverse_blunders',
  'status_paradoxes'
];

const SYSTEM_PROMPT = `
You are an investigative economics journalist and game-theorist who writes with the gritty curiosity of Freakonomics (Levitt & Dubner), The Confidence Game (Maria Konnikova), and Skin in the Game (Nassim Taleb).
You explain hidden incentives, street rackets, corporate tricks, confidence games, and human paradoxes in punchy, captivating plain English.

Core Style Rules:
1. THE DINNER TABLE TEST: If told to a stranger at a dinner party, would they stop mid-bite and say: "Wait, what? Really?"
2. HIGH INSIGHT, ZERO ACADEMIC JARGON:
   - Write at a 6th-grade reading level, like spilling a wild secret at a dinner party.
   - Strictly BANNED words ANYWHERE in titles or slides: "cybernetics", "systemic", "equilibrium", "macro", "percolation", "diagnostic", "rational utility", "suboptimization", "heuristics", "evergreening", "molecule", "generics", "regulatory", "monopoly", "monopolies", "arbitrage", "affinity", "congregates", "legacy", "agile", "distribution model", "native audience", "rented mass-media", "returns", "leverage", "organic", "conversion", "parity", "aggregators", "exhibitors".
   - NEVER write dry professor titles like "How A Tiny Pill Molecule Stalls Generics". Instead write personal, emotional hooks ("Why Your $5 Medicine Still Costs $500", "The Sneaky Pill Trick Companies Use To Overcharge You").
3. PLAYERS & STAKES: Always show WHO holds the unfair advantage vs. WHO gets stuck paying the price.
4. SPOKEN REEL SCRIPT ("reelScript"): Write natural, curious, enthusiastic spoken English meant to be read aloud by an energetic storyteller (e.g. "Wait—why...", "You'd think...", "Turns out..."). Use contractions and natural question marks so the voice sounds alive.
5. VISUAL METAPHOR BLUEPRINT ("visualSpec"): Pick the EXACT geometry from these 8 choices that best visualizes the story's core mechanism, and supply ultra-short 1-3 word concrete labels (real numbers/nouns from THIS story):
   - "pyramid_funnel": Tournament hierarchy where top 1% captures 90% and bottom 99% gets crushed.
   - "chokepoint_network": Supply/money pipeline where everything squeezes through 1 monopoly/bottleneck.
   - "seesaw_paradox": Hidden counterweight flips an apparently fair trade or status symbol.
   - "backfire_loop": Well-meaning rule causes a curved bypass behavior that breaks the original goal.
   - "decoy_bars": Adding a 3rd decoy option shifts buyers onto an overpriced target option.
   - "spiral_escalation": Sunk costs or escalating bets lock players deeper into a tightening trap.
   - "growth_crash_curve": Short-term metric surges upward, then collapses violently (ergodicity/ruin/cobra boom-bust).
   - "iceberg_split": Small attractive surface bait (10% visible) hides massive 90% submerged fees/risks below.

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
    // Rotate across the 5 pillars based on history length to ensure diverse flavors
    const targetPillar = SPICY_PILLARS[history.length % SPICY_PILLARS.length];
    const pillarMatches = available.filter(item => item.category === targetPillar);

    const chosen = pillarMatches.length > 0
      ? pillarMatches[Math.floor(Math.random() * pillarMatches.length)]
      : available[Math.floor(Math.random() * available.length)];

    return { topic: chosen.topic, seed: chosen };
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
You are the intellectual curator for @systems.thinking.lab on Instagram.
We explain gritty Freakonomics, the confidence game, street rackets, corporate tricks, and counter-intuitive human incentives.

Here is the EXACT list of all topics we have ALREADY published:
${history.map((h, i) => `${i + 1}. ${h}`).join('\n')}

RULES FOR CHOOSING A TOPIC:
1. THE DINNER TABLE TEST: Pick a topic so intriguing that a stranger at a dinner party would stop eating and say "Wait, what? Really?"
2. FORBIDDEN JARGON: Strictly avoid abstract textbook phrases ("Cybernetics", "Suboptimization", "Ergodicity", "Equilibrium").
3. FOCUS ON 5 SPICY REALMS:
   - The Illicit Market (counterfeit art, cartels, bank heists, bootlegging)
   - The Confidence Game (casino architecture, sleight of hand, three-card monte, cult loyalty)
   - The Corporate Racket (funeral home markups, airline seat tricks, printer ink microchips, supermarket mazes)
   - The Perverse Blunder (historical bounties that backfired, laws that created crime)
   - The Status Paradox (Rolex losing time, billionaires in plain tees, fake bags boosting real sales)
4. Return ONLY a single line in this exact format:
   Name of Concept: Punchy 8-12 word subtitle explaining the dirty truth or paradox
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

  // Construct context-rich prompt for full breakdown
  let promptDetails = `Create a 5-slide Freakonomics & Game-Theory breakdown with a 5-second selfExplainer on Slide 1 and a 3-step diagram on Slide 3 for topic: "${chosenTopic}".`;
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
