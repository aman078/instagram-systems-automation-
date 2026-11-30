import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { generateCarouselData } from './src/generator.js';
import { renderCarousel } from './src/renderer.js';
import { TelegramNotifier } from './src/telegram.js';
import { uploadToPublicCDN, InstagramPublisher } from './src/publisher.js';
import { buildKineticReel } from './src/kinetic_reel_renderer.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log('\n======================================================');
  console.log('🚀 GENERATING & PUBLISHING LIVE REEL + TELEGRAM CAROUSEL');
  console.log('======================================================\n');

  const telegram = new TelegramNotifier();
  const publisher = new InstagramPublisher();

  if (!telegram.isConfigured()) {
    throw new Error('Telegram not configured in .env');
  }

  // 1. Generate topic & content from 100+ spicy catalog
  console.log('1. Generating fresh Freakonomics / Confidence Game topic...');
  const carouselData = await generateCarouselData();
  console.log(`📌 Selected Topic: "${carouselData.topic}"\n`);

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const safeTitle = carouselData.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
  const manifestKey = `${timestamp}_${safeTitle}`;
  const outputDir = path.join(__dirname, 'output', manifestKey);
  fs.mkdirSync(outputDir, { recursive: true });

  // 2. Render high-res readable carousel slides for Telegram
  console.log('2. Rendering readable carousel slides for Telegram...');
  const files = await renderCarousel(carouselData, outputDir);
  console.log(`✅ Rendered ${files.length} slides.\n`);

  // 3. Render Kinetic Voiceover Reel (1080x1920)
  console.log('3. Synthesizing Christopher neural voiceover & compiling Reel...');
  const reelPath = await buildKineticReel(carouselData, outputDir);
  console.log(`✅ Reel compiled at: ${reelPath}\n`);

  // 4. Stage slides to public CDN
  console.log('4. Staging carousel slides to CDN...');
  const cdnUrls = [];
  for (const f of files) {
    const url = await uploadToPublicCDN(f);
    cdnUrls.push(url);
  }
  console.log(`✅ Staged ${cdnUrls.length} slides to CDN.\n`);

  // 5. Publish Reel to Instagram (force: true bypasses safety cooldown for user manual request)
  console.log('5. Publishing Kinetic Reel directly to Instagram via Meta rupload...');
  const pubResult = await publisher.publishReel(reelPath, carouselData.caption, { force: true });

  if (pubResult.success) {
    console.log(`\n🎉 REEL PUBLISHED LIVE ON INSTAGRAM!`);
    console.log(`🆔 Post ID: ${pubResult.postId}`);
    console.log(`🔗 Instagram: https://www.instagram.com/p/${pubResult.postId}/`);

    // 6. Send readable carousel album to Telegram so Aman can read on phone
    console.log('6. Sending readable carousel album + link to Telegram...');
    await telegram.sendCarouselPreview(
      files,
      carouselData.caption,
      carouselData.topic,
      manifestKey,
      cdnUrls,
      true, // isReelPublished
      pubResult.postId
    );
    console.log('✅ Sent carousel album to Telegram!\n');
  } else {
    console.log('Publish result:', pubResult);
  }
}

main().catch(err => {
  console.error('Fatal error during publish:', err);
  process.exit(1);
});
