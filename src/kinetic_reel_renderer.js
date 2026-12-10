import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer';
import {
  generateVoiceover,
  parseSrtIntoKineticCues,
  writeKineticAssSubtitles
} from './voice_generator.js';
import { getFFmpegPath } from './reel_renderer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSceneHtml({ handle, category, stepIndex, accentColor, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }
  body {
    width: 1080px;
    height: 1920px;
    background: radial-gradient(circle at 50% 18%, #181C28 0%, #07080C 78%);
    color: #FFFFFF;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 130px 78px 420px 78px;
    position: relative;
    overflow: hidden;
  }
  body::before {
    content: "";
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
    background-size: 72px 72px;
    pointer-events: none;
  }
  .glow-orb {
    position: absolute;
    width: 760px;
    height: 760px;
    top: -180px;
    left: 50%;
    transform: translateX(-50%);
    border-radius: 50%;
    background: ${accentColor};
    opacity: 0.14;
    filter: blur(160px);
    pointer-events: none;
  }
  .top-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    position: relative;
    z-index: 2;
  }
  .brand-pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 999px;
    padding: 13px 26px;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: #E2E8F0;
  }
  .brand-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #10B981;
    box-shadow: 0 0 12px #10B981;
  }
  .progress-dots {
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .p-dot {
    width: 36px;
    height: 8px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.14);
  }
  .p-dot.active {
    background: ${accentColor};
    width: 64px;
    box-shadow: 0 0 14px ${accentColor};
  }
  .scene-stage {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 36px;
    position: relative;
    z-index: 2;
  }
  .kicker {
    display: inline-flex;
    align-self: flex-start;
    padding: 12px 24px;
    border-radius: 14px;
    font-size: 22px;
    font-weight: 800;
    letter-spacing: 2px;
    text-transform: uppercase;
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid ${accentColor};
    color: ${accentColor};
  }
  .hero-title {
    font-size: 86px;
    font-weight: 900;
    line-height: 1.1;
    letter-spacing: -2px;
    color: #FFFFFF;
  }
  .hero-title .hl {
    color: #FBBF24;
  }
  .hero-sub {
    font-size: 38px;
    line-height: 1.4;
    color: #CBD5E1;
    font-weight: 500;
  }
  .teaser-pill {
    display: inline-flex;
    align-self: flex-start;
    margin-top: 16px;
    padding: 16px 28px;
    border-radius: 999px;
    background: rgba(245, 158, 11, 0.14);
    border: 1px solid rgba(245, 158, 11, 0.45);
    color: #FCD34D;
    font-size: 26px;
    font-weight: 700;
  }
  .spotlight-card {
    background: rgba(255, 255, 255, 0.05);
    border: 2px solid ${accentColor};
    border-radius: 36px;
    padding: 54px 48px;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);
  }
  .spotlight-label {
    font-size: 24px;
    font-weight: 800;
    letter-spacing: 2.2px;
    text-transform: uppercase;
    color: ${accentColor};
    margin-bottom: 24px;
  }
  .spotlight-text {
    font-size: 50px;
    font-weight: 800;
    line-height: 1.28;
    color: #F8FAFC;
  }
  .chain-list {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin-top: 12px;
  }
  .chain-item {
    display: flex;
    align-items: center;
    gap: 24px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 26px;
    padding: 26px 32px;
  }
  .chain-num {
    width: 54px;
    height: 54px;
    border-radius: 50%;
    background: rgba(245, 158, 11, 0.2);
    border: 2px solid #F59E0B;
    color: #FBBF24;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 26px;
    font-weight: 900;
    flex-shrink: 0;
  }
  .chain-text {
    font-size: 32px;
    font-weight: 700;
    line-height: 1.3;
    color: #F1F5F9;
  }
  .cta-banner {
    margin-top: 20px;
    padding: 28px 36px;
    border-radius: 24px;
    background: linear-gradient(135deg, rgba(245, 158, 11, 0.22), rgba(239, 68, 68, 0.18));
    border: 1px solid rgba(251, 191, 36, 0.55);
    font-size: 30px;
    font-weight: 800;
    color: #FEF3C7;
    text-align: center;
  }
</style>
</head>
<body>
  <div class="glow-orb"></div>
  <div class="top-header">
    <div class="brand-pill">
      <div class="brand-dot"></div>
      <span>${escapeHtml(handle)}</span>
    </div>
    <div class="progress-dots">
      ${[1, 2, 3, 4].map(i => `<div class="p-dot ${i === stepIndex ? 'active' : ''}"></div>`).join('')}
    </div>
  </div>
  <div class="scene-stage">
    <div class="kicker">${escapeHtml(category)}</div>
    ${bodyHtml}
  </div>
</body>
</html>`;
}

function buildScenePayloads(carouselData) {
  const slide1 = carouselData.slides?.[0] || {};
  const slide3 = carouselData.slides?.[2] || carouselData.slides?.[1] || {};
  const slide5 = carouselData.slides?.[4] || carouselData.slides?.[carouselData.slides.length - 1] || {};
  const se = slide1.selfExplainer || slide1.chokepointCard || {};
  const rs = carouselData.reelScript || {};

  const rawTitle = slide1.title || carouselData.topic || 'The Hidden System Trap';
  const words = rawTitle.trim().split(/\s+/);
  const titleHtml = words.length > 2
    ? `${escapeHtml(words.slice(0, -2).join(' '))} <span class="hl">${escapeHtml(words.slice(-2).join(' '))}</span>`
    : escapeHtml(rawTitle);

  const mythText = (se.left?.text || 'Most people assume the obvious rule solves the problem.').replace(/^["']|["']$/g, '').trim();
  const realityText = (se.right?.text || 'In reality, hidden incentives flip the outcome completely.').replace(/^["']|["']$/g, '').trim();
  const razorText = (slide5.takeaway?.text || slide1.takeaway?.text || 'Follow the hidden incentives, not the official story.').replace(/^["']|["']$/g, '').trim();

  const steps = (slide3.diagram?.steps || []).slice(0, 3);
  const stepsHtml = steps.length > 0
    ? steps.map((st, idx) => `
        <div class="chain-item">
          <div class="chain-num">${idx + 1}</div>
          <div class="chain-text">${escapeHtml(st.icon || '⚡')} ${escapeHtml(st.title || st.label)}</div>
        </div>
      `).join('')
    : `
        <div class="chain-item"><div class="chain-num">1</div><div class="chain-text">🎣 The Bait: An appealing surface rule appears</div></div>
        <div class="chain-item"><div class="chain-num">2</div><div class="chain-text">⚙️ The Shift: Players game the incentive quietly</div></div>
        <div class="chain-item"><div class="chain-num">3</div><div class="chain-text">💥 The Trap: Everyday people pay the real cost</div></div>
      `;

  const handle = carouselData.handle || '@systems.thinking.lab';
  const category = slide1.tag || carouselData.category || 'FREAKONOMICS CASE STUDY';

  // Clean spoken scripts per scene
  const script1 = rs.hook || rawTitle.replace(/[:\-]/g, '.');
  const script2 = rs.myth || `People believe that ${mythText.charAt(0).toLowerCase()}${mythText.slice(1)}`;
  const script3 = rs.twist || `In reality, ${realityText.charAt(0).toLowerCase()}${realityText.slice(1)}`;
  const script4 = rs.razor || `${razorText} Save this and follow for more hidden rules.`;

  const scenes = [
    {
      index: 1,
      script: script1,
      accentColor: '#F59E0B',
      zoomDir: 'in',
      transition: 'slideleft',
      bodyHtml: `
        <h1 class="hero-title">${titleHtml}</h1>
        <p class="hero-sub">${escapeHtml(slide1.subtitle || 'A counter-intuitive game theory story.')}</p>
        <div class="teaser-pill">👀 Watch what actually happened...</div>
      `
    },
    {
      index: 2,
      script: script2,
      accentColor: '#EF4444',
      zoomDir: 'out',
      transition: 'wipeleft',
      bodyHtml: `
        <div class="spotlight-card">
          <div class="spotlight-label">🚨 ${escapeHtml(se.left?.badge || 'THE COMMON MYTH')}</div>
          <div class="spotlight-text">${escapeHtml(mythText)}</div>
        </div>
      `
    },
    {
      index: 3,
      script: script3,
      accentColor: '#10B981',
      zoomDir: 'in',
      transition: 'slideup',
      bodyHtml: `
        <div class="spotlight-card" style="padding: 40px 42px;">
          <div class="spotlight-label">⚡ ${escapeHtml(se.right?.badge || 'THE DIRTY REALITY')}</div>
          <div class="spotlight-text" style="font-size: 40px;">${escapeHtml(realityText)}</div>
        </div>
        <div class="chain-list">${stepsHtml}</div>
      `
    },
    {
      index: 4,
      script: script4,
      accentColor: '#FBBF24',
      zoomDir: 'out',
      transition: 'fade',
      bodyHtml: `
        <div class="spotlight-card">
          <div class="spotlight-label">🗡️ ${escapeHtml(slide5.takeaway?.label || 'THE STREET RAZOR')}</div>
          <div class="spotlight-text" style="font-size: 44px;">"${escapeHtml(razorText)}"</div>
        </div>
        <div class="cta-banner">💾 SAVE THIS POST  •  FOLLOW ${escapeHtml(handle.toUpperCase())}</div>
      `
    }
  ];

  return scenes.map(sc => ({
    ...sc,
    html: buildSceneHtml({
      handle,
      category,
      stepIndex: sc.index,
      accentColor: sc.accentColor,
      bodyHtml: sc.bodyHtml
    })
  }));
}

/**
 * Builds a dynamic 4-scene animated 1080x1920 vertical Reel with:
 * 1. Separate timed visual scenes (Hook -> Myth -> Dirty Reality -> Street Razor)
 * 2. Smooth 2x-supersampled Ken Burns zoom & snappy xfade scene transitions
 * 3. Frame-accurate kinetic phrase subtitles burned in from Edge-TTS SRT timing
 * 4. Normalized Emma expressive narration + warm atmospheric backing pad
 *
 * @param {Object} carouselData Structured concept/news data
 * @param {string} outputDir Destination directory for assets & reel.mp4
 * @returns {Promise<string>} Path to reel.mp4
 */
export async function buildKineticReel(carouselData, outputDir) {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const scenes = buildScenePayloads(carouselData);

  // 1. Render all 4 scene cards via Puppeteer in one browser session
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const launchOptions = {
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  };
  if (fs.existsSync(chromePath)) launchOptions.executablePath = chromePath;

  const browser = await puppeteer.launch(launchOptions);
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });

    for (const sc of scenes) {
      await page.setContent(sc.html, { waitUntil: 'domcontentloaded' });
      sc.imagePath = path.join(outputDir, `scene_${sc.index}.png`);
      await page.screenshot({ path: sc.imagePath, type: 'png' });
    }
  } finally {
    await browser.close();
  }
  console.log(`🎨 [KineticReel] Rendered 4 animated scene cards in ${outputDir}`);

  // 2. Synthesize separate neural voiceover + SRT timing per scene
  const allCues = [];
  let cumulativeSec = 0;

  for (const sc of scenes) {
    sc.audioPath = path.join(outputDir, `voice_${sc.index}.mp3`);
    sc.srtPath = path.join(outputDir, `voice_${sc.index}.srt`);
    const { duration } = await generateVoiceover(
      sc.script,
      sc.audioPath,
      'en-US-EmmaMultilingualNeural',
      sc.srtPath,
      '+5%',
      '+2Hz'
    );
    sc.spokenDuration = duration;
    // Pad 0.18s between scenes so cuts breathe cleanly
    sc.slotDuration = Number((duration + 0.18).toFixed(2));

    const sceneCues = parseSrtIntoKineticCues(sc.srtPath, cumulativeSec, 3);
    if (sceneCues.length > 0) {
      allCues.push(...sceneCues);
    } else {
      allCues.push({ start: cumulativeSec, end: cumulativeSec + duration, text: sc.script });
    }
    cumulativeSec += sc.slotDuration;
  }

  // Write ASS subtitles into outputDir so ffmpeg can reference ass=captions.ass with cwd=outputDir
  writeKineticAssSubtitles(allCues, path.join(outputDir, 'captions.ass'));

  // 3. Compile multi-scene animated video + synced narration + warm sub-pad
  const ffmpeg = getFFmpegPath();
  const transDur = 0.22;
  const halfTrans = Number((transDur / 2).toFixed(3));
  const [s1, s2, s3, s4] = scenes;

  const v1Dur = Number((s1.slotDuration + halfTrans).toFixed(2));
  const v2Dur = Number((s2.slotDuration + transDur).toFixed(2));
  const v3Dur = Number((s3.slotDuration + transDur).toFixed(2));
  const v4Dur = Number((s4.slotDuration + 0.45).toFixed(2));

  const totalAudioDur = Number(cumulativeSec.toFixed(2));
  const totalVideoDur = Number((totalAudioDur + 0.45 - halfTrans).toFixed(2));

  const makeZoom = (idx, dur, dir) => {
    const frames = Math.max(30, Math.round(dur * 30));
    const zoomExpr = dir === 'in'
      ? `min(zoom+0.0008,1.07)`
      : `if(lte(on,1),1.06,max(1.00,zoom-0.0008))`;
    return `[${idx}:v]scale=1620:2880,zoompan=z='${zoomExpr}':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=30,format=yuv420p,setsar=1[v${idx}]`;
  };

  const off1 = Number((s1.slotDuration - halfTrans).toFixed(2));
  const off2 = Number((s1.slotDuration + s2.slotDuration - halfTrans).toFixed(2));
  const off3 = Number((s1.slotDuration + s2.slotDuration + s3.slotDuration - halfTrans).toFixed(2));

  const filterParts = [
    makeZoom(0, v1Dur, s1.zoomDir),
    makeZoom(1, v2Dur, s2.zoomDir),
    makeZoom(2, v3Dur, s3.zoomDir),
    makeZoom(3, v4Dur, s4.zoomDir),
    `[v0][v1]xfade=transition=${s1.transition}:duration=${transDur}:offset=${off1}[xf1]`,
    `[xf1][v2]xfade=transition=${s2.transition}:duration=${transDur}:offset=${off2}[xf2]`,
    `[xf2][v3]xfade=transition=${s3.transition}:duration=${transDur}:offset=${off3},ass=captions.ass,format=yuv420p[vout]`,
    `[4:a]apad=pad_dur=0.18,atrim=0:${s1.slotDuration}[a0]`,
    `[5:a]apad=pad_dur=0.18,atrim=0:${s2.slotDuration}[a1]`,
    `[6:a]apad=pad_dur=0.18,atrim=0:${s3.slotDuration}[a2]`,
    `[7:a]apad=pad_dur=0.50,atrim=0:${Number((s4.slotDuration + 0.30).toFixed(2))}[a3]`,
    `[a0][a1][a2][a3]concat=n=4:v=0:a=1[voxraw]`,
    `[voxraw]highpass=f=70,equalizer=f=210:t=q:w=1.2:g=2.5,equalizer=f=3100:t=q:w=1.4:g=-2.5,acompressor=threshold=-18dB:ratio=2.2:attack=12:release=160,volume=1.45[vox]`,
    `aevalsrc=0.028*sin(2*PI*65.41*t)+0.018*sin(2*PI*98.00*t)+0.012*sin(2*PI*130.81*t)*(0.6+0.4*sin(2*PI*0.4*t)):s=48000:d=${totalVideoDur}:c=stereo,lowpass=f=320,afade=t=in:ss=0:d=0.6,afade=t=out:st=${Math.max(0.5, totalVideoDur - 0.8).toFixed(2)}:d=0.8[amb]`,
    `[vox][amb]amix=inputs=2:duration=longest:dropout_transition=0.3[aout]`
  ].join('; ');

  const cmd = [
    `"${ffmpeg}"`,
    `-loop 1 -t ${v1Dur} -i "scene_1.png"`,
    `-loop 1 -t ${v2Dur} -i "scene_2.png"`,
    `-loop 1 -t ${v3Dur} -i "scene_3.png"`,
    `-loop 1 -t ${v4Dur} -i "scene_4.png"`,
    `-i "voice_1.mp3"`,
    `-i "voice_2.mp3"`,
    `-i "voice_3.mp3"`,
    `-i "voice_4.mp3"`,
    `-filter_complex "${filterParts}"`,
    `-map "[vout]"`,
    `-map "[aout]"`,
    `-c:v libx264`,
    `-profile:v high -level 4.1`,
    `-preset veryfast`,
    `-crf 21`,
    `-c:a aac -b:a 192k -ar 48000 -ac 2`,
    `-movflags +faststart`,
    `-r 30`,
    `-t ${totalVideoDur}`,
    `-y "reel.mp4"`
  ].join(' ');

  console.log(`🎬 [KineticReel] Compiling ${totalVideoDur.toFixed(1)}s 4-scene animated Reel with synced subtitles...`);
  execSync(cmd, { cwd: outputDir, stdio: 'pipe' });

  const outMp4 = path.join(outputDir, 'reel.mp4');
  if (!fs.existsSync(outMp4) || fs.statSync(outMp4).size === 0) {
    throw new Error('Kinetic Reel rendering failed. Output mp4 is missing or empty.');
  }

  const sizeKb = Math.round(fs.statSync(outMp4).size / 1024);
  console.log(`🚀 [KineticReel] 4-scene animated Reel ready: ${outMp4} (${sizeKb} KB, ${totalVideoDur.toFixed(1)}s)`);
  return outMp4;
}
