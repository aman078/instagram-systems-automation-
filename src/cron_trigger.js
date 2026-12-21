import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { generateCarouselData } from './generator.js';
import { renderDanKoeCarousel } from './dankoe_carousel_renderer.js';
import { TelegramNotifier } from './telegram.js';
import { uploadToPublicCDN, InstagramPublisher } from './publisher.js';
import { buildReelFromSlides } from './reel_renderer.js';
import { buildDanKoeReel } from './dankoe_reel_renderer.js';
import { saveThreadsPack } from './threads_adapter.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function isAutopilotEnabled() {
  if (process.env.AUTO_PUBLISH === 'true' || process.env.AUTO_PUBLISH === '1') {
    return true;
  }
  const configPath = path.join(__dirname, '..', 'autopilot.json');
  if (fs.existsSync(configPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      if (cfg.autopilot === true) return true;
    } catch (e) {}
  }
  return false;
}

async function runScheduledPost() {
  const autopilot = isAutopilotEnabled();
  console.log('\n======================================================');
  console.log(`⏰ [SCHEDULER] Waking up for automated post generation...`);
  console.log(`🤖 Mode: ${autopilot ? '🟢 AUTOPILOT (Auto-Publish ON)' : '🟡 MANUAL APPROVAL (Waiting for Telegram)'}`);
  console.log('======================================================\n');

  const telegram = new TelegramNotifier();
  const publisher = new InstagramPublisher();

  if (!telegram.isConfigured()) {
    console.error('❌ Telegram not configured in .env');
    return;
  }

  try {
    // 1. Let Gemini discover an insightful human systems topic
    console.log('🤖 Brainstorming next systems concept with Gemini...');
    const carouselData = await generateCarouselData();

    // 2. Render the cute parchment slides
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const safeTitle = carouselData.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    const manifestKey = `${timestamp}_${safeTitle}`;
    const outputDir = path.join(__dirname, '..', 'output', manifestKey);

    console.log(`🎨 Rendering Dan Koe vector slides to: ${outputDir}`);
    const files = await renderDanKoeCarousel(carouselData, outputDir);
    saveThreadsPack(carouselData, outputDir);

    // 2b. Render Dan Koe-style Minimalist Vector Animated Reel with Emma Voiceover
    console.log('🎬 Rendering Dan Koe vector Reel (1080x1920)...');
    await buildDanKoeReel(carouselData, outputDir);

    // 3. Stage slides to public CDN (non-fatal & fail-fast for Autopilot Reels, which upload directly via rupload)
    console.log('☁️ Staging slides to CDN...');
    const cdnUrls = [];
    let cdnUnavailable = false;
    for (const f of files) {
      try {
        const url = await uploadToPublicCDN(f, { retries: 1, timeoutMs: 8000 });
        cdnUrls.push(url);
      } catch (cdnErr) {
        cdnUnavailable = true;
        console.warn(`⚠️ CDN staging unavailable (${cdnErr.message}). Skipping remaining slides immediately to save time.`);
        break;
      }
    }

    // Save locally and in cloud staging registry
    const cloudStagingPath = path.join(__dirname, '..', 'output', 'cloud_staged.json');
    let db = {};
    if (fs.existsSync(cloudStagingPath)) {
      try { db = JSON.parse(fs.readFileSync(cloudStagingPath, 'utf8')); } catch(e) {}
    }
    db[manifestKey] = {
      topic: carouselData.topic,
      caption: carouselData.caption,
      cdnUrls: cdnUrls,
      timestamp: new Date().toISOString(),
      autopilot: autopilot
    };
    fs.mkdirSync(path.dirname(cloudStagingPath), { recursive: true });
    fs.writeFileSync(cloudStagingPath, JSON.stringify(db, null, 2), 'utf8');

    // 4. If AUTOPILOT is ON, publish directly to Instagram as a REEL!
    if (autopilot) {
      console.log('🚀 Autopilot active: Publishing REEL directly to Instagram via rupload binary stream...');
      try {
        const reelPath = path.join(outputDir, 'reel.mp4');
        const result = await publisher.publishReel(reelPath, carouselData.caption, { skipCoverUpload: cdnUnavailable });

        if (result.success) {
          console.log(`🎉 Autopilot successfully published REEL to Instagram! Post ID: ${result.postId}`);

          // Send readable carousel slides to Telegram so Aman can easily read
          await telegram.sendCarouselPreview(files, carouselData.caption, carouselData.topic, manifestKey, cdnUrls, true, result.postId);

          console.log('✅ Autopilot execution complete!\n');
          return;
        } else if (result.simulated) {
          console.log('Publish simulated (credentials not configured).');
        }
      } catch (pubErr) {
        console.error('⚠️ Autopilot direct publish encountered error:', pubErr.message);

        if (pubErr.message.includes('COOLDOWN_ACTIVE')) {
          console.log('Safety cooldown active: Spacing post for later window.');
          await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: process.env.TELEGRAM_CHAT_ID,
              text: `⏳ [Safety Pacing Active] Generated [${carouselData.topic}].\n\nDirect publishing paused: ${pubErr.message}\n\nDraft is staged safely and will post in the next window without risking an Instagram spam flag.`
            })
          });
        } else {
          console.log('Falling back to Telegram manual approval message...');
          await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: process.env.TELEGRAM_CHAT_ID,
              text: `⚠️ [Autopilot Notice] Generated [${carouselData.topic}], but direct Instagram publish encountered an error: ${pubErr.message}\n\nFalling back to manual approval below:`
            })
          });
        }
      }
    }

    // 5. Manual Approval Flow (Autopilot is OFF or fallback occurred)
    console.log('📱 Dispatching review draft to Telegram for manual approval...');
    await telegram.sendCarouselPreview(files, carouselData.caption, carouselData.topic, manifestKey, cdnUrls);

    const keyboard = {
      inline_keyboard: [
        [
          { text: '✅ Approve & Publish', callback_data: `approve_${manifestKey}` },
          { text: '🔄 Regenerate', callback_data: 'regenerate' }
        ],
        [
          { text: '🗑️ Discard Draft', callback_data: 'discard' }
        ]
      ]
    };

    await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: process.env.TELEGRAM_CHAT_ID,
        text: `⚡ Action Required: Click below to publish [${carouselData.topic}] to Instagram:`,
        reply_markup: keyboard
      })
    });

    console.log('✅ Scheduled draft dispatched to phone successfully!\n');
  } catch (err) {
    console.error('❌ Scheduler error:', err.message);
    try {
      const safeErr = String(err.message || err).slice(0, 500);
      await telegram.sendMessage(`⚠️ [Scheduled Post Failed]\n${safeErr}`);
    } catch (tgErr) {
      console.error('⚠️ Failed to send Telegram error alert:', tgErr.message);
    }
    process.exitCode = 1;
  }
}

// Only execute when invoked directly as a script (e.g., node src/cron_trigger.js),
// NEVER when imported by other modules (such as daily_news_trigger.js)
const isMainModule = process.argv[1] && (
  process.argv[1].endsWith('cron_trigger.js') ||
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
);

if (isMainModule) {
  runScheduledPost();
}
