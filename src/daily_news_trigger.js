import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { generateNewsCarouselData } from './news_generator.js';
import { renderDanKoeCarousel } from './dankoe_carousel_renderer.js';
import { TelegramNotifier } from './telegram.js';
import { uploadToPublicCDN, InstagramPublisher } from './publisher.js';
import { isAutopilotEnabled } from './cron_trigger.js';
import { buildDanKoeReel } from './dankoe_reel_renderer.js';
import { saveThreadsPack } from './threads_adapter.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runDailyNewsPost() {
  const autopilot = isAutopilotEnabled();
  console.log('\n======================================================');
  console.log('📡 [SYSTEM RADAR] Daily Global News Breakdown Starting...');
  console.log(`🤖 Mode: ${autopilot ? '🟢 AUTOPILOT (Auto-Publish ON)' : '🟡 MANUAL APPROVAL'}`);
  console.log('======================================================\n');

  const telegram = new TelegramNotifier();
  const publisher = new InstagramPublisher();

  if (!telegram.isConfigured()) {
    console.error('❌ Telegram not configured in .env');
    return;
  }

  try {
    // 1. Generate timely news systems breakdown
    console.log('🧠 Querying intelligence engine for global event...');
    const carouselData = await generateNewsCarouselData();

    // 2. Render bold technical broadsheet slides
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const safeTitle = carouselData.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    const manifestKey = `news_${timestamp}_${safeTitle}`;
    const outputDir = path.join(__dirname, '..', 'output', manifestKey);

    console.log(`🎨 Rendering Dan Koe news slides to: ${outputDir}`);
    const files = await renderDanKoeCarousel(carouselData, outputDir);
    saveThreadsPack(carouselData, outputDir);

    // 2b. Render Dan Koe vector animated vertical Reel (1080x1920)
    const reelPath = await buildDanKoeReel(carouselData, outputDir);

    // 3. Stage slides to CDN
    console.log('☁️ Staging news slides to CDN...');
    const cdnUrls = [];
    for (const f of files) {
      const url = await uploadToPublicCDN(f);
      cdnUrls.push(url);
    }

    // Save cloud staged record
    const cloudStagingPath = path.join(__dirname, '..', 'output', 'cloud_staged.json');
    let db = {};
    if (fs.existsSync(cloudStagingPath)) {
      try { db = JSON.parse(fs.readFileSync(cloudStagingPath, 'utf8')); } catch(e) {}
    }
    db[manifestKey] = {
      topic: carouselData.topic,
      sourceHeadline: carouselData.sourceHeadline || '',
      caption: carouselData.caption,
      cdnUrls: cdnUrls,
      timestamp: new Date().toISOString(),
      isNews: true,
      autopilot: autopilot
    };
    fs.mkdirSync(path.dirname(cloudStagingPath), { recursive: true });
    fs.writeFileSync(cloudStagingPath, JSON.stringify(db, null, 2), 'utf8');

    // 4. Autopilot direct publishing to Instagram as a Dan Koe Animated REEL
    if (autopilot && reelPath && fs.existsSync(reelPath)) {
      console.log('🚀 Autopilot active: Publishing Trending News REEL directly to Instagram via rupload...');
      try {
        const result = await publisher.publishReel(reelPath, carouselData.caption);

        if (result.success) {
          console.log(`🎉 Trending News REEL LIVE on Instagram! Post ID: ${result.postId}`);

          await telegram.sendCarouselPreview(files, carouselData.caption, `📡 NEWS REEL: ${carouselData.topic}`, manifestKey, cdnUrls, true, result.postId);

          console.log('✅ Daily News Reel Autopilot execution complete!\n');
          return;
        }
      } catch (pubErr) {
        console.error('⚠️ Direct Reel publish error:', pubErr.message);
        if (pubErr.message.includes('COOLDOWN_ACTIVE')) {
          console.log('Safety cooldown active: Spacing news Reel for later window.');
          await telegram.sendMessage(`⏳ <b>[Safety Pacing Active]</b> Compiled news Reel [${carouselData.topic}].\n\n${pubErr.message}\n\nTap Publish below to override:`, { parse_mode: 'HTML' });
        }
      }
    }

    // 5. Fallback or Manual Approval (sendCarouselPreview already includes Publish Reel / Post Carousel buttons)
    console.log('📱 Dispatching news draft slides to Telegram for manual approval...');
    await telegram.sendCarouselPreview(files, carouselData.caption, `📡 NEWS: ${carouselData.topic}`, manifestKey, cdnUrls, false);

  } catch (err) {
    console.error('❌ Daily News error:', err.message);
  }
}

runDailyNewsPost();
