import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { TelegramNotifier } from './telegram.js';
import { InstagramPublisher, uploadToPublicCDN } from './publisher.js';
import { generateCarouselData } from './generator.js';
import { renderDanKoeCarousel } from './dankoe_carousel_renderer.js';
import { generateNewsCarouselData } from './news_generator.js';
import { buildDanKoeReel } from './dankoe_reel_renderer.js';
import { generateCommentRadar, formatRadarTelegramMessage } from './comment_radar.js';
import { saveThreadsPack, formatThreadsTelegramMessage } from './threads_adapter.js';
import { runRealityFilter, generateRealityFilterCarouselData } from './reality_filter.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');
const CLOUD_STAGING_PATH = path.join(ROOT_DIR, 'output', 'cloud_staged.json');
const AUTOPILOT_PATH = path.join(ROOT_DIR, 'autopilot.json');

function readJson(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    return fallback;
  }
}

function getAutopilotState() {
  const cfg = readJson(AUTOPILOT_PATH, {});
  return Boolean(cfg.autopilot);
}

function setAutopilotState(enabled) {
  const data = {
    autopilot: enabled,
    updated_at: new Date().toISOString(),
    updated_by: 'Telegram Cloud'
  };
  fs.writeFileSync(AUTOPILOT_PATH, JSON.stringify(data, null, 2), 'utf8');
}

async function runAction(action) {
  const telegram = new TelegramNotifier();
  const publisher = new InstagramPublisher();

  if (!telegram.isConfigured()) {
    throw new Error('Telegram credentials missing in environment.');
  }

  const trimmed = String(action || '').trim();
  console.log(`\n☁️ [CloudTelegramAction] Executing action: [${trimmed}]`);

  // 1. Autopilot toggles
  if (trimmed === 'toggle_autopilot_on' || trimmed === 'autopilot_command:/autopilot on' || trimmed === 'autopilot_command:autopilot on') {
    setAutopilotState(true);
    await telegram.sendMessage('🟢 <b>AUTOPILOT ENABLED (Cloud)</b>\n\nScheduled Mon/Wed/Fri Reels will auto-publish directly to Instagram.', { parse_mode: 'HTML' });
    return;
  }

  if (trimmed === 'toggle_autopilot_off' || trimmed === 'autopilot_command:/autopilot off' || trimmed === 'autopilot_command:autopilot off') {
    setAutopilotState(false);
    await telegram.sendMessage('🔴 <b>AUTOPILOT DISABLED (Cloud)</b>\n\nScheduled Reels will wait for your 1-tap approval on Telegram.', { parse_mode: 'HTML' });
    return;
  }

  if (trimmed.startsWith('autopilot_command:')) {
    const currentState = getAutopilotState();
    const keyboard = {
      inline_keyboard: [
        [
          { text: currentState ? '🟢 Autopilot is ON' : 'Turn ON 🟢', callback_data: 'toggle_autopilot_on' },
          { text: !currentState ? '🔴 Autopilot is OFF' : 'Turn OFF 🔴', callback_data: 'toggle_autopilot_off' }
        ]
      ]
    };
    await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: process.env.TELEGRAM_CHAT_ID,
        text: `⚙️ AUTOPILOT SWITCH:\n\nCurrent Status: ${currentState ? '🟢 ON (Direct Auto-Publishing)' : '🔴 OFF (Manual Telegram Approval Required)'}\n\nTap below to flip the switch:`,
        reply_markup: keyboard
      })
    });
    return;
  }

  // 2. Publish staged Carousel
  if (trimmed.startsWith('approve_')) {
    const folderName = trimmed.replace('approve_', '');
    const db = readJson(CLOUD_STAGING_PATH, {});
    const cloudRecord = db[folderName];

    if (!cloudRecord?.cdnUrls?.length) {
      await telegram.sendMessage(`❌ Could not find staged carousel CDN slides for: ${folderName}`);
      return;
    }

    await telegram.sendMessage(`🚀 Publishing approved carousel [${cloudRecord.topic || folderName}] to Instagram (cloud)...`);
    const result = await publisher.publishFromUrls(cloudRecord.cdnUrls, cloudRecord.caption || '', { force: true });
    if (result.success) {
      await telegram.sendMessage(`🎉 Carousel is LIVE on Instagram!\n\nPost ID: ${result.postId}`);
    }
    return;
  }

  // 3. Publish staged Reel
  if (trimmed.startsWith('reel_') && !trimmed.includes('command') && !trimmed.includes('cmd')) {
    const folderName = trimmed.replace('reel_', '');
    const outputDir = path.join(ROOT_DIR, 'output', folderName);
    const reelPath = path.join(outputDir, 'reel.mp4');
    const captionPath = path.join(outputDir, 'caption.txt');
    const db = readJson(CLOUD_STAGING_PATH, {});
    const cloudRecord = db[folderName] || {};

    if (!fs.existsSync(reelPath)) {
      await telegram.sendMessage(`❌ Staged video not found on GitHub for: ${folderName}\n\nTap /reel to generate a fresh one.`);
      return;
    }

    const caption = fs.existsSync(captionPath)
      ? fs.readFileSync(captionPath, 'utf8')
      : (cloudRecord.caption || '');

    // Reuse CDN slide 1 as custom 4:5 Reel cover thumbnail when local slide_1.png is not committed in git
    const coverUrl = cloudRecord.cdnUrls?.[0] || null;
    await telegram.sendMessage(`🚀 Publishing Reel [${cloudRecord.topic || folderName}] to Instagram from cloud (includes 30s settle buffer)...`);
    const result = await publisher.publishReel(reelPath, caption, { force: true, coverUrl });

    if (result.success) {
      await telegram.sendMessage(`🎉 REEL IS LIVE ON INSTAGRAM!\n\n🆔 Post ID: ${result.postId}\n🔗 Handle: @systems.thinking.lab\n☁️ Published via GitHub Cloud (laptop not required!)`);
    }
    return;
  }

  // 4. Comment Radar (/radar)
  if (trimmed === 'cmd_radar' || trimmed === 'radar_command') {
    const radarItems = await generateCommentRadar(3);
    await telegram.sendMessage(formatRadarTelegramMessage(radarItems), {
      parse_mode: 'HTML',
      disable_web_page_preview: true
    });
    return;
  }

  // 5. Threads Pack (/threads)
  if (trimmed === 'cmd_threads') {
    const fresh = await generateCarouselData();
    const packDir = path.join(ROOT_DIR, 'output', `threads_${Date.now()}`);
    const { pack } = saveThreadsPack(fresh, packDir);
    await telegram.sendMessage(formatThreadsTelegramMessage(pack), {
      parse_mode: 'HTML',
      disable_web_page_preview: true
    });
    return;
  }

  // 6. Optional Manual News Trigger (/news)
  if (trimmed === 'regenerate_news' || trimmed === 'cmd_news' || trimmed === 'news_command') {
    const autopilot = getAutopilotState();
    const carouselData = await generateNewsCarouselData();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const safeTitle = carouselData.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    const manifestKey = `news_${timestamp}_${safeTitle}`;
    const outputDir = path.join(ROOT_DIR, 'output', manifestKey);
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(path.join(outputDir, 'caption.txt'), carouselData.caption, 'utf8');

    const files = await renderDanKoeCarousel(carouselData, outputDir);
    saveThreadsPack(carouselData, outputDir);
    const reelPath = await buildDanKoeReel(carouselData, outputDir);

    const cdnUrls = [];
    let cdnUnavailable = false;
    for (const f of files) {
      try {
        cdnUrls.push(await uploadToPublicCDN(f, { retries: 1, timeoutMs: 8000 }));
      } catch (cdnErr) {
        cdnUnavailable = true;
        console.warn(`⚠️ CDN staging unavailable (${cdnErr.message}). Skipping remaining slides immediately to save time.`);
        break;
      }
    }

    const db = readJson(CLOUD_STAGING_PATH, {});
    db[manifestKey] = {
      topic: carouselData.topic,
      sourceHeadline: carouselData.sourceHeadline || '',
      caption: carouselData.caption,
      cdnUrls,
      timestamp: new Date().toISOString(),
      isNews: true,
      autopilot
    };
    fs.writeFileSync(CLOUD_STAGING_PATH, JSON.stringify(db, null, 2), 'utf8');

    await telegram.sendCarouselPreview(files, carouselData.caption, `📡 NEWS: ${carouselData.topic}`, manifestKey, cdnUrls, false);
    if (reelPath && fs.existsSync(reelPath)) {
      console.log(`✅ Staged cloud news reel: ${reelPath}`);
    }
    return;
  }

  // 6b. On-demand Reality Filter text dissection (/filter <quote or claim>)
  if (trimmed.startsWith('cmd_filter:')) {
    const rawClaim = trimmed.slice('cmd_filter:'.length).trim();
    const analysis = await runRealityFilter(rawClaim);
    const lastFilterPath = path.join(ROOT_DIR, 'output', 'last_filter.json');
    fs.mkdirSync(path.dirname(lastFilterPath), { recursive: true });
    fs.writeFileSync(lastFilterPath, JSON.stringify({ claim: rawClaim, analysis, timestamp: new Date().toISOString() }, null, 2), 'utf8');

    const keyboard = {
      inline_keyboard: [
        [{ text: '🎬 Turn Into Reality Filter Reel', callback_data: 'filter_to_reel' }],
        [{ text: '🗑️ Discard', callback_data: 'discard' }]
      ]
    };
    await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: process.env.TELEGRAM_CHAT_ID,
        text: analysis.slice(0, 3900),
        reply_markup: keyboard
      })
    });
    return;
  }

  // 6c. Reality Filter Reel generation (/rf or button from /filter)
  if (trimmed === 'cmd_rf' || trimmed === 'filter_to_reel') {
    let customInput = null;
    if (trimmed === 'filter_to_reel') {
      const lastFilter = readJson(path.join(ROOT_DIR, 'output', 'last_filter.json'), null);
      customInput = lastFilter?.claim || null;
    }

    const autopilot = getAutopilotState();
    const carouselData = await generateRealityFilterCarouselData(customInput);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const safeTitle = carouselData.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    const manifestKey = `rf_${timestamp}_${safeTitle}`;
    const outputDir = path.join(ROOT_DIR, 'output', manifestKey);
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(path.join(outputDir, 'caption.txt'), carouselData.caption || '', 'utf8');

    const files = await renderDanKoeCarousel(carouselData, outputDir);
    saveThreadsPack(carouselData, outputDir);
    const reelPath = await buildDanKoeReel(carouselData, outputDir);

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

    const db = readJson(CLOUD_STAGING_PATH, {});
    db[manifestKey] = {
      topic: carouselData.topic,
      caption: carouselData.caption,
      cdnUrls,
      timestamp: new Date().toISOString(),
      isRealityFilter: true,
      autopilot
    };
    fs.writeFileSync(CLOUD_STAGING_PATH, JSON.stringify(db, null, 2), 'utf8');

    let published = false;
    if (autopilot && reelPath && fs.existsSync(reelPath)) {
      try {
        const result = await publisher.publishReel(reelPath, carouselData.caption, { skipCoverUpload: cdnUnavailable });
        await telegram.sendCarouselPreview(files, carouselData.caption, `🧪 ${carouselData.topic}`, manifestKey, cdnUrls, true, result.postId);
        published = true;
      } catch (pubErr) {
        await telegram.sendMessage(`⚠️ Auto-publish paused: ${pubErr.message}\n\nTap below to publish manually:`);
      }
    }

    if (!published) {
      await telegram.sendCarouselPreview(files, carouselData.caption, `🧪 ${carouselData.topic}`, manifestKey, cdnUrls, false);
    }
    return;
  }

  // 7. Path-A Systems / Craft / Mindset Reel Generation (/reel, /generate, regenerate)
  if (
    trimmed === 'regenerate' ||
    trimmed === 'cmd_generate' ||
    trimmed === 'generate_command' ||
    trimmed === 'cmd_reel' ||
    trimmed === 'reel_command'
  ) {
    const autopilot = getAutopilotState();
    const carouselData = await generateCarouselData();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const safeTitle = carouselData.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    const manifestKey = `${timestamp}_${safeTitle}`;
    const outputDir = path.join(ROOT_DIR, 'output', manifestKey);
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(path.join(outputDir, 'caption.txt'), carouselData.caption, 'utf8');

    const files = await renderDanKoeCarousel(carouselData, outputDir);
    saveThreadsPack(carouselData, outputDir);
    const reelPath = await buildDanKoeReel(carouselData, outputDir);

    const cdnUrls = [];
    let cdnUnavailable = false;
    for (const f of files) {
      try {
        cdnUrls.push(await uploadToPublicCDN(f, { retries: 1, timeoutMs: 8000 }));
      } catch (cdnErr) {
        cdnUnavailable = true;
        console.warn(`⚠️ CDN staging unavailable (${cdnErr.message}). Skipping remaining slides immediately to save time.`);
        break;
      }
    }

    const db = readJson(CLOUD_STAGING_PATH, {});
    db[manifestKey] = {
      topic: carouselData.topic,
      caption: carouselData.caption,
      cdnUrls,
      timestamp: new Date().toISOString(),
      autopilot
    };
    fs.writeFileSync(CLOUD_STAGING_PATH, JSON.stringify(db, null, 2), 'utf8');

    let published = false;
    if (autopilot && reelPath && fs.existsSync(reelPath)) {
      try {
        const result = await publisher.publishReel(reelPath, carouselData.caption, { skipCoverUpload: cdnUnavailable });
        await telegram.sendCarouselPreview(files, carouselData.caption, carouselData.topic, manifestKey, cdnUrls, true, result.postId);
        published = true;
      } catch (pubErr) {
        if (pubErr.message.includes('COOLDOWN_ACTIVE')) {
          await telegram.sendMessage(`⏳ <b>Safety Cooldown Active</b>\n\n${pubErr.message}\n\nTap <b>🚀 Publish Reel to Instagram</b> below to override:`, { parse_mode: 'HTML' });
        } else {
          await telegram.sendMessage(`⚠️ Auto-publish paused: ${pubErr.message}\n\nTap below to publish manually:`);
        }
      }
    }

    if (!published) {
      await telegram.sendCarouselPreview(files, carouselData.caption, carouselData.topic, manifestKey, cdnUrls, false);
    }
    return;
  }

  console.log(`ℹ️ Ignored unknown action: ${trimmed}`);
}

const cliAction = process.env.TELEGRAM_ACTION || process.argv.slice(2).join(' ');
if (!cliAction) {
  console.error('❌ No TELEGRAM_ACTION provided.');
  process.exit(1);
}

runAction(cliAction).catch(async err => {
  console.error('❌ Cloud Telegram action failed:', err);
  try {
    const tg = new TelegramNotifier();
    if (tg.isConfigured()) {
      const safeErr = String(err.message || err).slice(0, 500);
      await tg.sendMessage(`⚠️ [Cloud Action Failed]\nAction: ${cliAction}\nError: ${safeErr}`);
    }
  } catch (e) {
    console.error('⚠️ Failed to send Telegram error alert:', e.message);
  }
  process.exitCode = 1;
});
