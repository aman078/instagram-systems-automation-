import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { generateRealityFilterCarouselData } from './reality_filter.js';
import { renderDanKoeCarousel } from './dankoe_carousel_renderer.js';
import { buildDanKoeReel } from './dankoe_reel_renderer.js';
import { saveThreadsPack } from './threads_adapter.js';
import { TelegramNotifier } from './telegram.js';
import { uploadToPublicCDN, InstagramPublisher } from './publisher.js';
import { isAutopilotEnabled } from './cron_trigger.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runRealityFilterPost() {
  const autopilot = isAutopilotEnabled();
  console.log('\n======================================================');
  console.log('🧪 [REALITY FILTER] Tue/Thu/Sat/Sun Automated Post Run');
  console.log(`🤖 Mode: ${autopilot ? '🟢 AUTOPILOT (Auto-Publish ON)' : '🟡 MANUAL APPROVAL (Telegram)'}`);
  console.log('======================================================\n');

  const telegram = new TelegramNotifier();
  const publisher = new InstagramPublisher();

  if (!telegram.isConfigured()) {
    console.error('❌ Telegram not configured in environment.');
    return;
  }

  try {
    const carouselData = await generateRealityFilterCarouselData();

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const safeTitle = carouselData.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    const manifestKey = `rf_${timestamp}_${safeTitle}`;
    const outputDir = path.join(__dirname, '..', 'output', manifestKey);
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(path.join(outputDir, 'caption.txt'), carouselData.caption || '', 'utf8');

    console.log(`🎨 Rendering Reality Filter carousel slides to: ${outputDir}`);
    const files = await renderDanKoeCarousel(carouselData, outputDir);
    saveThreadsPack(carouselData, outputDir);

    console.log('🎬 Rendering Reality Filter Reel (1080x1920)...');
    const reelPath = await buildDanKoeReel(carouselData, outputDir);

    // Fail-fast CDN check (8s max on slide 1) so flaky freeimage.host never blocks Reel publishing
    console.log('☁️ Staging slides to CDN (fail-fast 8s)...');
    const cdnUrls = [];
    let cdnUnavailable = false;
    for (const f of files) {
      try {
        cdnUrls.push(await uploadToPublicCDN(f, { retries: 1, timeoutMs: 8000 }));
      } catch (cdnErr) {
        cdnUnavailable = true;
        console.warn(`⚠️ CDN staging unavailable (${cdnErr.message}). Skipping remaining slides immediately.`);
        break;
      }
    }

    const cloudStagingPath = path.join(__dirname, '..', 'output', 'cloud_staged.json');
    let db = {};
    if (fs.existsSync(cloudStagingPath)) {
      try { db = JSON.parse(fs.readFileSync(cloudStagingPath, 'utf8')); } catch (e) {}
    }
    db[manifestKey] = {
      topic: carouselData.topic,
      caption: carouselData.caption,
      cdnUrls,
      timestamp: new Date().toISOString(),
      isRealityFilter: true,
      autopilot
    };
    fs.mkdirSync(path.dirname(cloudStagingPath), { recursive: true });
    fs.writeFileSync(cloudStagingPath, JSON.stringify(db, null, 2), 'utf8');

    if (autopilot && reelPath && fs.existsSync(reelPath)) {
      console.log('🚀 Autopilot active: Publishing Reality Filter REEL directly via rupload...');
      try {
        const result = await publisher.publishReel(reelPath, carouselData.caption, { skipCoverUpload: cdnUnavailable });
        if (result.success) {
          console.log(`🎉 Reality Filter REEL published live! Post ID: ${result.postId}`);
          await telegram.sendCarouselPreview(files, carouselData.caption, `🧪 ${carouselData.topic}`, manifestKey, cdnUrls, true, result.postId);
          return;
        }
      } catch (pubErr) {
        console.error('⚠️ Autopilot publish error:', pubErr.message);
        await telegram.sendMessage(`⚠️ [Reality Filter Autopilot Notice]\nTopic: ${carouselData.topic}\n${pubErr.message}\n\nFalling back to manual approval below.`);
      }
    }

    await telegram.sendCarouselPreview(files, carouselData.caption, `🧪 ${carouselData.topic}`, manifestKey, cdnUrls, false);
    console.log('✅ Reality Filter draft dispatched to Telegram!\n');
  } catch (err) {
    console.error('❌ Reality Filter scheduler error:', err.message);
    try {
      const safeErr = String(err.message || err).slice(0, 500);
      await telegram.sendMessage(`⚠️ [Reality Filter Post Failed]\n${safeErr}`);
    } catch (tgErr) {
      console.error('⚠️ Failed to send Telegram error alert:', tgErr.message);
    }
    process.exitCode = 1;
  }
}

runRealityFilterPost();
