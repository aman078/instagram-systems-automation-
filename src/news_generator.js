import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import { fetchLiveTrendingHeadlines } from './live_news_fetcher.js';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const NEWS_SYSTEM_PROMPT = `
You are a viral short-form storytelling producer and behavioral economist who turns TODAY'S breaking news into addictive 20-second Dan Koe-style Instagram Reels.
Your goal is MASSIVE reach and DM shares — NOT dry textbook reports.

CRITICAL VIRALITY & RELEVANCE RULES:
1. THE "ME, MY WALLET, MY PHONE" FILTER:
   - From the live news list provided, select the ONE story breaking RIGHT NOW that directly affects normal people's money, phones, AI tools, apps, streaming/travel prices, jobs, or consumer habits (e.g., Apple, OpenAI, Google, Netflix, Uber, Amazon, airlines, banks, layoffs, stealth price hikes, major corporate drama).
   - STRICTLY REJECT obscure B2B industrial/commodity jargon ("spherical graphite", "anodes", "lithography", "substation transformers", "polymetallic nodules", "arbitrage", "underwriters").
2. 6TH-GRADE ENGLISH, ZERO ACADEMIC WORDS:
   - Write like you are excitedly telling a friend over coffee: "Wait—did you see what [Brand] just did?"
   - BANNED words: "macroeconomic", "equilibrium", "systemic", "geopolitical", "synergy", "arbitrage", "intermediation", "infrastructure".
3. SHARE-FIRST HOOK & CTA:
   - Slide 1 title: Crisp 5-8 word punchy hook focused on what just changed for regular people.
   - Caption & ending: Optimize for DM Shares ("Send this to someone who uses/pays for...").
4. 5-Slide Investigative Structure (EVERY slide MUST follow these exact keys!):
   - Slide 1: THE VIRAL NEWS COVER. Must include "title", "subtitle", and "chokepointCard".
   - Slide 2: WHAT THEY CLAIM VS. THE CATCH. Must include "title", "subtitle", and "points" (array of 3 crisp punchy strings under 14 words each).
   - Slide 3: HOW IT HITS YOUR WALLET/LIFE. Must include "title", "subtitle", "diagram" (with "steps" array of 3 objects), and "takeaway" ({ "label": "...", "text": "..." }).
   - Slide 4: WHO ACTUALLY WINS. Must include "title", "subtitle", and "points" (array of 3 crisp punchy strings with concrete numbers or brands).
   - Slide 5: THE STREET RAZOR. Must include "title", "points" (array of 2-3 practical rules), and "takeaway" ({ "label": "THE STREET RAZOR", "text": "..." }).

Slide 1 Card Format:
- "chokepointCard": {
    "left": {
      "badge": "The Public Spin",
      "icon": "📺",
      "text": "What the company or headlines claimed..."
    },
    "right": {
      "badge": "The Real Catch",
      "icon": "🕵️",
      "text": "The sneaky incentive or hidden price tag behind it..."
    },
    "footnote": "1 crisp sentence summarizing why people should care today."
  }

Slide 3 Diagram Format:
- "diagram": {
    "badge": "🔄 THE HIDDEN SQUEEZE",
    "steps": [
      { "icon": "🎯", "label": "Step 1 • The Move", "title": "What just happened in the news" },
      { "icon": "⚙️", "label": "Step 2 • The Catch", "title": "How rules or pricing quietly shift" },
      { "icon": "💳", "label": "Step 3 • The Hit", "title": "What everyday users or buyers end up paying" }
    ]
  }

5. SPOKEN REEL SCRIPT & VISUAL BLUEPRINT:
   - Include "reelScript" written in energetic, curious spoken English for Emma ("Wait—did you see what [Brand] just did?!", "You'd think...", "Turns out...", "Send this to a friend who...").
   - Include "visualSpec" picking the EXACT matching mechanism ("chokepoint_network", "pyramid_funnel", "seesaw_paradox", "backfire_loop", "decoy_bars", "spiral_escalation", "growth_crash_curve", or "iceberg_split") with short 1-3 word labels and real numbers/nouns from THIS story.

Instagram Caption:
- Provocative 1-line breaking hook.
- 3-4 punchy bullet points in plain everyday English.
- 1 relatable discussion question.
- Share-focused CTA: "Send this to a friend who still pays for this."
- 4-5 specific trending hashtags for this story.

Output MUST be strictly valid JSON matching this EXACT 5-slide schema:
{
  "category": "TRENDING SYSTEM DECODED",
  "topic": "Short 4-6 Word Topic Title",
  "sourceHeadline": "Exact headline selected from the live feed",
  "handle": "@systems.thinking.lab",
  "slides": [
    {
      "tag": "🔴 FORENSIC CHOKEPOINT",
      "title": "Why Boeing Planes Cannot Fly Without Russia",
      "subtitle": "How one quiet metal monopoly controls commercial aviation.",
      "chokepointCard": {
        "left": {
          "badge": "The Official Headline",
          "icon": "📺",
          "text": "Western aerospace giants have fully diversified away from Russian metals."
        },
        "right": {
          "badge": "The Dirty Chokepoint",
          "icon": "🕵️",
          "text": "One Russian state plant still supplies 40% of landing gear titanium."
        },
        "footnote": "Airbus and Boeing quietly requested sanctions carve-outs just to build jets."
      }
    },
    {
      "tag": "🏭 THE HIDDEN MONOPOLY",
      "title": "One Foundry Controls The Sky",
      "subtitle": "Extreme manufacturing concentration nobody reports.",
      "points": [
        "Titanium Forging Takes Decades: Only two presses on earth stamp widebody landing gear.",
        "Zero Fast Substitutes: Switching certified aerospace suppliers requires 5+ years of safety testing.",
        "The Quiet Carve-Out: Governments banned Russian oil, yet quietly exempted Russian titanium."
      ]
    },
    {
      "tag": "🔄 THE UNSEEN TAX",
      "title": "How A Metal Bottleneck Hits Your Ticket",
      "subtitle": "Follow the squeeze from foundry to boarding pass.",
      "diagram": {
        "badge": "🔄 THE UNSEEN PRICING SQUEEZE",
        "steps": [
          { "icon": "🚢", "label": "Step 1 • The Chokepoint", "title": "Export bans hit single specialized metal plant" },
          { "icon": "📈", "label": "Step 2 • The Panic Bid", "title": "Airlines hoard spare parts, tripling spot prices" },
          { "icon": "💳", "label": "Step 3 • The Checkout Shock", "title": "Maintenance delays and airfares jump permanently" }
        ]
      },
      "takeaway": {
        "label": "The Bottleneck Law",
        "text": "A billion-dollar jet cannot fly without one $500 forged bolt."
      }
    },
    {
      "tag": "💰 WHO GETS RICH",
      "title": "Who Cashes In On The Squeeze",
      "subtitle": "Tracing the billions captured behind closed doors.",
      "points": [
        "Middleman Brokers: Dubai and Kazakh metal traders skim 35% margins relabeling ingots.",
        "State Monopolies: VSMPO-AVISMA commands record pricing despite public boycotts.",
        "Aftermarket Scrapyards: Old desert planes get stripped for used bolts at 5x retail price."
      ]
    },
    {
      "tag": "🗡️ THE STREET RAZOR",
      "title": "Spot The Real Power",
      "points": [
        "Ignore consumer brands—trace the boring irreplaceable raw input.",
        "When politicians silently exempt an import from sanctions, you found the true chokepoint."
      ],
      "takeaway": {
        "label": "THE STREET RAZOR",
        "text": "Whoever owns the narrowest pipe collects the silent toll on everyone."
      }
    }
  ],
  "visualSpec": {
    "archetype": "chokepoint_network",
    "leftLabel": "GLOBAL PLANES",
    "rightLabel": "TICKET SHOCK",
    "centerMetric": "40% RUSSIAN TITANIUM",
    "node1": "TITANIUM PRESS",
    "node2": "EXPORT SQUEEZE",
    "node3": "35% BROKER CUT"
  },
  "reelScript": {
    "hook": "Wait—did you know almost half of commercial planes rely on one Russian company to fly?",
    "myth": "Headlines make global airline supply chains look endlessly diversified.",
    "twist": "Turns out, a single titanium foundry controls critical landing gear forgings, letting them charge extreme markups!",
    "razor": "Whoever owns the quiet bottleneck sets the final price tag. Save this."
  },
  "caption": "Full Instagram caption text..."
}
`;

// Deep pool of 40+ high-voltage Freakonomics global news chokepoints & monopolies
const CURATED_NEWS_TOPICS = [
  "The Boeing Titanium Secret: Why 40% of commercial airplanes cannot fly without a single Russian state company",
  "The Paracetamol Chokepoint: How one flooded factory in China left 500 million Europeans without basic fever pills",
  "The 3-Year Transformer Line: How AI data centers are secretly buying out city power grid equipment",
  "The Neon Gas Laser Trap: Why 50% of the world's microchip manufacturing depends on two Ukrainian steel byproducts",
  "The Sand Cartel Heist: Why criminal mafias are stealing entire tropical beaches to feed concrete booms",
  "The Vanilla Mafia of Madagascar: Why armed guards protect orchid flowers that sell for more than silver",
  "The Subsea Cable Chokepoint: How 4 vulnerable undersea cables carry 99% of global financial transactions",
  "The Jet Fuel Price Paradox: Why airline tickets jump 30% even when crude oil prices crash to zero",
  "The ASML Monopoly: Why a single factory in the Netherlands holds the keys to every smartphone chip on earth",
  "The Cocoa Speculator Squeeze: Why hedge funds and West African droughts tripled chocolate prices overnight",
  "The Panama Canal Freshwater Crisis: How an inland rain shortage forces cargo ships to pay $4M to skip the queue",
  "The Red Sea Insurance Toll: How a handful of maritime insurers quietly tax every container of consumer goods",
  "The High-Voltage Transformer Shortage: Why replacing a blown city power substation takes 36 months",
  "The Medical Helium Crunch: Why MRI scanners and party balloons are competing for dwindling underground gas pockets",
  "The Chinese Graphite Export Block: Why electric car batteries are desperately racing to build synthetic carbon plants",
  "The Global Rice Export Ban: How one policy in New Delhi doubled food staple costs across West Africa",
  "The Aircraft Graveyard Cartel: Why airlines pay millions for rusty decommissioned plane bolts in the desert",
  "The Subsea Internet Sabotage Risk: Why unarmored fiberglass wires in shallow waters threaten global banking",
  "The Commercial Pilot Retirement Cliff: Why regional airports are becoming ghost towns as mandatory age limits hit",
  "The Container Ship Mega-Vessel Trap: Why 24,000-container ships create crippling port traffic jams",
  "The Fast Fashion Airfreight Monopoly: How $5 ultra-cheap clothing apps bought up 40% of global air cargo holds",
  "The Deep-Sea Battery Race: Why superpowers are fighting over potato-sized mineral rocks 13,000 feet underwater",
  "The Olive Oil Crime Syndicate: Why European mafias make more money cutting olive oil with soybean oil than smuggling drugs",
  "The Lithium Boom-Bust Trap: Why raw battery metal mines swing from infinite riches to sudden bankruptcy",
  "The Commercial Real Estate Debt Wall: Why regional bank balance sheets are quietly tied to half-empty office towers",
  "The Global Sulfur Paradox: Why cleaning diesel fuel accidentally starved fertilizer plants of essential acid",
  "The Microchip Packaging Chokepoint: Why AI processors are delayed not by silicon, but by microscopic glue packaging",
  "The Arctic Shipping Shortcut: How melting polar ice is igniting a geopolitical race for a new northern trade highway",
  "The High-Purity Quartz Monopoly: Why the entire semiconductor industry depends on a single quarry in Spruce Pine, North Carolina",
  "The Russian Enriched Uranium Grip: Why American nuclear power plants still buy fuel from Rosatom",
  "The Global Copper Mine Deficit: Why the green energy grid is hitting a physical rock extraction wall",
  "The Artificial Diamond Disruption: How lab-grown gems collapsed the 100-year De Beers diamond cartel",
  "The Satellite Orbital Traffic Jam: Why 50,000 commercial satellites are turning Low Earth Orbit into a shooting gallery",
  "The Global Beef Herd Liquidation: Why ranch droughts in Texas will keep steak prices sky-high for 4 years",
  "The AI Data Center Water Drain: Why server cooling towers consume millions of gallons of rural drinking water",
  "The Micro-Cap Lithium Rush: Why penny-stock promoters invent battery mines that never dig an ounce of dirt",
  "The Tin Soldering Bottleneck: Why an environmental mining ban in Myanmar threatens every smartphone motherboard",
  "The Global Scrap Steel Export Bans: Why nations are hoarding metal junk to decarbonize domestic blast furnaces",
  "The Autonomous Freight Drone Shift: How $500 drones are making billion-dollar navy destroyers financially obsolete"
];

function cleanJsonText(raw) {
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');
  return cleaned;
}

function normalizeNewsCarouselData(data) {
  if (!data || !Array.isArray(data.slides)) return data;
  for (const slide of data.slides) {
    if (!slide.points || !Array.isArray(slide.points) || slide.points.length === 0) {
      const alt = slide.bullets || slide.facts || slide.keyPoints || slide.items || slide.rules;
      if (Array.isArray(alt) && alt.length > 0) {
        slide.points = alt.map(x => typeof x === 'string' ? x : (x?.text || x?.title || JSON.stringify(x)));
      } else if (typeof slide.body === 'string' || typeof slide.content === 'string' || typeof slide.text === 'string') {
        const rawText = slide.body || slide.content || slide.text;
        slide.points = rawText.split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 3);
      }
    }
    if (!slide.takeaway && (slide.shockwave || slide.razor || slide.mentalModel)) {
      slide.takeaway = {
        label: 'System Law',
        text: slide.shockwave || slide.razor || slide.mentalModel
      };
    }
  }
  return data;
}

export async function generateNewsCarouselData(customHeadline = null) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined in .env');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const candidateModels = [
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
    'gemini-3.7-flash',
    'gemini-3.8-flash',
    'gemini-3.5-flash',
    'gemini-3.5-flash-lite'
  ];

  const historyPath = path.join(__dirname, '..', 'news_history.json');
  let history = [];
  try { history = JSON.parse(fs.readFileSync(historyPath, 'utf8')); } catch(e) {}

  let prompt = '';
  let trackedHeadline = customHeadline;

  if (customHeadline) {
    prompt = `Turn this headline into a high-viral, plain-English 5-slide breakdown + 20-second Dan Koe Reel script: "${customHeadline}".`;
    console.log(`\n📡 Breaking Custom News Topic: "${customHeadline}"`);
  } else {
    console.log('\n🌐 Fetching live trending headlines from Google News & Hacker News (last 48-72h)...');
    const liveHeadlines = await fetchLiveTrendingHeadlines(history);

    if (liveHeadlines.length > 0) {
      console.log(`✅ Found ${liveHeadlines.length} fresh live headlines! Asking Gemini to pick the #1 most viral everyday consumer/tech/money story...`);
      const formattedList = liveHeadlines
        .map((h, idx) => `${idx + 1}. [${h.source}] ${h.title}`)
        .join('\n');

      prompt = `Below are LIVE BREAKING HEADLINES from the past 48-72 hours:\n\n${formattedList}\n\nTASK:\n1. Pick the SINGLE headline above with the highest everyday viral curiosity for Instagram Reels (AI shifts, big tech, consumer prices, jobs, subscriptions, or sneaky business rules—AVOID obscure industrial/mining/B2B topics).\n2. Set "sourceHeadline" in your JSON to the exact headline you selected.\n3. Decode the hidden incentive or sneaky catch behind it into our 5-slide JSON + "visualSpec" + energetic Emma "reelScript".`;
    } else {
      console.log('⚠️ Live RSS feeds unreachable — falling back to curated pool...');
      const unposted = CURATED_NEWS_TOPICS.filter(t => !history.some(h => t.toLowerCase().includes(h.toLowerCase().slice(0, 15))));
      const fallback = unposted.length > 0
        ? unposted[Math.floor(Math.random() * unposted.length)]
        : CURATED_NEWS_TOPICS[Math.floor(Math.random() * CURATED_NEWS_TOPICS.length)];
      trackedHeadline = fallback;
      prompt = `Turn this topic into a high-viral, plain-English 5-slide breakdown + Dan Koe Reel script: "${fallback}".`;
    }
  }

  console.log(`Querying Gemini intelligence engine...`);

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
      }, { timeout: 15000 });

      const response = await model.generateContent([
        { text: NEWS_SYSTEM_PROMPT },
        { text: prompt }
      ]);

      const responseText = response.response.text();
      const carouselData = normalizeNewsCarouselData(JSON.parse(cleanJsonText(responseText)));

      if (!carouselData.handle) {
        carouselData.handle = process.env.INSTAGRAM_HANDLE || '@systems.thinking.lab';
      }

      const historyEntry = carouselData.sourceHeadline || trackedHeadline || carouselData.topic;
      if (historyEntry && !history.includes(historyEntry)) {
        history.push(historyEntry);
        try { fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), 'utf8'); } catch(e) {}
      }

      console.log(`✅ Viral trending news breakdown ready with ${modelName}: "${carouselData.topic}" (${carouselData.sourceHeadline || 'curated'})`);
      return carouselData;
    } catch (err) {
      console.log(`⚠️ Model ${modelName} returned error: ${err.message}. Trying next fallback...`);
      lastError = err;
      await new Promise(r => setTimeout(r, 600));
    }
  }

  throw lastError;
}
