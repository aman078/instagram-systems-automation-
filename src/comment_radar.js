import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Verified active IG accounts tightly aligned with Path A (Builders, Creatives, Pricing, Ethical Leverage)
export const TOP_CREATORS = [
  { handle: 'thedankoe', name: 'Dan Koe', focus: 'One-Person Business Systems, Productizing Knowledge & Digital Leverage' },
  { handle: 'thechrisdo', name: 'Chris Do', focus: 'Creative Pricing Psychology, Value Positioning & Client Negotiation' },
  { handle: 'hormozi', name: 'Alex Hormozi', focus: 'Irresistible Offers, Distribution Leverage & Business Incentives' },
  { handle: 'aliabdaal', name: 'Ali Abdaal', focus: 'Creator Economy, Anti-Burnout Leverage & Escaping Hourly Work' },
  { handle: 'sahilbloom', name: 'Sahil Bloom', focus: 'Decision Razors, Wealth Systems & Asymmetric Career Bets' },
  { handle: 'danmartell', name: 'Dan Martell', focus: 'Buying Back Your Time, Automation & Scalable Offers' },
  { handle: 'codiesanchez', name: 'Codie Sanchez', focus: 'Ownership Over Labor, Cash-Flow Systems & Practical Economics' },
  { handle: 'steven', name: 'Steven Bartlett', focus: 'Founder Psychology, Audience Trust & Behavioral Incentives' },
  { handle: 'visualizevalue', name: 'Jack Butcher', focus: 'Build Once Sell Twice, Visual Leverage & Permissionless Craft' },
  { handle: 'jamesclear', name: 'James Clear', focus: 'Habit Architecture, Environmental Friction & Compounding Systems' }
];

/**
 * Uses Gemini to generate 3 high-impact, high-IQ parasite comments for 3 selected creators
 */
export async function generateCommentRadar(count = 3) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY missing in .env');
  }

  // Shuffle and pick `count` creators
  const shuffled = [...TOP_CREATORS].sort(() => 0.5 - Math.random());
  const selected = shuffled.slice(0, count);

  const genAI = new GoogleGenerativeAI(apiKey);

  const prompt = `
You are the elite chief strategist for @systems.thinking.lab on Instagram.
Your objective is the "Top Creator Parasite Strategy":
We need to post the highest-IQ, most thought-provoking comments on recent posts by 3 top creators to attract curious, ambitious followers to our profile.

The 3 target creators are:
${selected.map((c, i) => `${i + 1}. @${c.handle} (${c.name}) - Focus: ${c.focus}`).join('\n')}

FOR EACH CREATOR:
1. Identify their primary discussion theme (e.g., productivity, compounding, decision traps, leverage, discipline).
2. Write a "Golden Parasite Comment":
   - EXACTLY 2 tight, punchy, captivating sentences written in plain English (Freakonomics / Robert Greene / Maria Konnikova style).
   - Reframe their point using hidden incentives, perverse consequences, status paradoxes, or street-level game theory.
   - NO academic jargon ("thermodynamic", "entropy", "cybernetics", "heuristics").
   - Must STOP SCROLLERS and make curious people tap our handle to see more.
   - DO NOT praise the creator (no "Great post!", "So true!", "Love this!"). Drop the insight as a sharp observer.
   - DO NOT promote our account directly (no "Check my page"). The insight itself is the magnet.

Return ONLY a valid JSON array of objects with the exact schema:
[
  {
    "handle": "creator handle without @",
    "name": "creator display name",
    "instagramUrl": "https://www.instagram.com/handle/",
    "postType": "Brief 3-word post theme (e.g. 'On Discipline & Habits')",
    "comment": "The 2-sentence golden insight here."
  }
]
`;

  const candidateModels = [
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
    'gemini-3.7-flash',
    'gemini-3.8-flash',
    'gemini-3.5-flash',
    'gemini-3.5-flash-lite'
  ];

  let lastError = null;
  for (const modelName of candidateModels) {
    try {
      console.log(`📡 [CommentRadar] Querying ${modelName}...`);
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.7
        }
      }, { timeout: 12000 });

      const response = await model.generateContent(prompt);
      let text = response.response.text().trim();
      const results = JSON.parse(text);
      // Enforce verified handles and clean Instagram profile URLs so Telegram links never 404
      const normalized = (Array.isArray(results) ? results : []).map((item, idx) => {
        const ref = selected[idx] || selected[0];
        const cleanHandle = ref.handle;
        return {
          ...item,
          handle: cleanHandle,
          name: item.name || ref.name,
          instagramUrl: `https://www.instagram.com/${cleanHandle}/`
        };
      });
      console.log(`✅ [CommentRadar] Successfully generated insights using ${modelName}!`);
      return normalized;
    } catch (err) {
      console.log(`⚠️ [CommentRadar] Model ${modelName} failed (${err.message}). Trying fallback...`);
      lastError = err;
      await new Promise(r => setTimeout(r, 600));
    }
  }

  throw lastError;
}

/**
 * Formats the radar batch into a Telegram HTML message with 1-tap mobile copy blocks
 */
export function formatRadarTelegramMessage(radarItems) {
  let msg = `📡 <b>AI COMMENT RADAR (TOP 20 PARASITE STRATEGY)</b>\n`;
  msg += `<i>Tap any comment below to copy it instantly, then tap the link to paste on their latest post:</i>\n\n`;

  radarItems.forEach((item, index) => {
    msg += `<b>${index + 1}. <a href="${item.instagramUrl}">@${item.handle}</a> (${item.name})</b>\n`;
    msg += `🎯 <i>Theme: ${item.postType}</i>\n`;
    msg += `📋 <i>Tap text below to copy:</i>\n`;
    msg += `<code>${item.comment}</code>\n\n`;
  });

  msg += `⚡ <b>Strategy Tip:</b> Paste within the first 1-2 hours of their post. Top-voted comments on these 20 accounts generate 50-200 profile visits daily.`;
  return msg;
}
