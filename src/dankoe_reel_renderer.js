import fs from 'fs';
import path from 'path';
import { spawn, execSync } from 'child_process';
import puppeteer from 'puppeteer';
import { generateVoiceover, parseSrtIntoKineticCues } from './voice_generator.js';
import { getFFmpegPath } from './reel_renderer.js';

/**
 * Picks the best minimalist geometric metaphor for the story mechanism.
 */
export function pickVisualArchetype(carouselData) {
  const blob = [
    carouselData.topic,
    carouselData.category,
    carouselData.slides?.[0]?.title,
    carouselData.slides?.[0]?.subtitle,
    carouselData.slides?.[0]?.selfExplainer?.right?.text
  ].join(' ').toLowerCase();

  if (/\b(chokepoint|chokepoints|supply|pipeline|factory|cable|cables|titanium|sand|dredge|dredging|quartz|ship|canal|oil|grid|shortage|bottleneck|asml|monopoly)\b/.test(blob) && !/\b(gang|dealer|dealers|tournament|wage)\b/.test(blob)) {
    return 'chokepoint_network';
  }
  if (/\b(pyramid|gang|gangs|dealer|dealers|mafia|mafias|tournament|boss|corporate|luxury|burn|incinerate|cartel|cartels|wage|wages|ladder)\b/.test(blob)) {
    return 'pyramid_funnel';
  }
  if (/\b(auction|decoy|price|bid|bidding|status|watch|rolex|paradox|bias|ambiguity|risk|average|balance|trade|countersignaling)\b/.test(blob)) {
    return 'seesaw_paradox';
  }
  return 'backfire_loop';
}

/**
 * Extracts clean short node labels (1-2 words) from story data for minimalist vector labels.
 */
function extractLabels(carouselData) {
  const s1 = carouselData.slides?.[0] || {};
  const se = s1.selfExplainer || s1.chokepointCard || {};
  const s3 = carouselData.slides?.[2] || {};
  const steps = s3.diagram?.steps || [];

  const shortWords = (txt, fallback) => {
    const cleaned = String(txt || '')
      .replace(/[^\w\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(w => w.length > 2)
      .slice(0, 2)
      .join(' ')
      .toUpperCase();
    return cleaned || fallback;
  };

  return {
    mythTag: shortWords(se.left?.badge, 'INTUITION'),
    truthTag: shortWords(se.right?.badge, 'REALITY'),
    step1: shortWords(steps[0]?.title || steps[0]?.label, 'THE RULE'),
    step2: shortWords(steps[1]?.title || steps[1]?.label, 'THE SHIFT'),
    step3: shortWords(steps[2]?.title || steps[2]?.label, 'OUTCOME')
  };
}

/**
 * Expands SRT phrase cues into word-level timing objects for smooth progressive illumination.
 */
function buildWordTimedCues(srtCues) {
  return srtCues.map(c => {
    const words = c.text.split(/\s+/).filter(Boolean);
    const span = Math.max(0.25, c.end - c.start);
    const totalChars = words.reduce((s, w) => s + w.length, 0) || 1;
    let cursor = c.start;
    const timedWords = words.map(w => {
      const wSpan = (w.length / totalChars) * span;
      const obj = { word: w, start: cursor, end: cursor + wSpan };
      cursor += wSpan;
      return obj;
    });
    return { start: c.start, end: c.end, words: timedWords };
  });
}

function buildDanKoeHtml(payload) {
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1080px; height: 1920px; overflow: hidden; background: #040406; }
  canvas { display: block; width: 1080px; height: 1920px; }
</style>
</head>
<body>
<canvas id="stage" width="1080" height="1920"></canvas>
<script>
const PAYLOAD = ${safeJson};
const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const W = 1080;
const H = 1920;

const clamp01 = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = t => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutExpo = t => t <= 0 ? 0 : (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeInOutCubic = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutBack = t => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp01(t);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

function wrapLines(text, maxWidth, font) {
  ctx.font = font;
  const words = String(text || '').split(/\\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawCircle(x, y, r, fill, stroke, lineWidth = 2, alpha = 1, glow = 0, glowColor = 'rgba(255,255,255,0.6)') {
  ctx.save();
  ctx.globalAlpha = alpha;
  if (glow > 0) {
    ctx.shadowBlur = glow;
    ctx.shadowColor = glowColor;
  }
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  ctx.restore();
}

function drawTrimLine(x1, y1, x2, y2, progress, color, width = 3, dashed = false, alpha = 1, glow = 0) {
  const p = clamp01(progress);
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (glow > 0) {
    ctx.shadowBlur = glow;
    ctx.shadowColor = color;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([10, 12]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(lerp(x1, x2, p), lerp(y1, y2, p));
  ctx.stroke();
  ctx.restore();
}

// Deterministic floating dust motes for depth
const DUST = Array.from({ length: 32 }, (_, i) => ({
  x: ((i * 197 + 73) % 1000) + 40,
  y: ((i * 313 + 111) % 1600) + 160,
  r: 1.2 + (i % 3) * 0.7,
  speed: 14 + (i % 5) * 7,
  phase: i * 0.8
}));

function drawLabel(text, x, y, alpha = 1, color = 'rgba(255,255,255,0.6)', size = 20) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = '600 ' + size + 'px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawBackdrop(t, totalDur) {
  ctx.fillStyle = '#040406';
  ctx.fillRect(0, 0, W, H);

  // Ultra-subtle moving ambient radial gradient (Dan Koe atmosphere)
  const driftY = 860 + Math.sin(t * 0.45) * 40;
  const g = ctx.createRadialGradient(540, driftY, 20, 540, driftY, 640);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.065)');
  g.addColorStop(0.5, 'rgba(255, 255, 255, 0.018)');
  g.addColorStop(1, 'rgba(4, 4, 6, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle geometric dot-matrix coordinates
  ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
  for (let gx = 90; gx < W; gx += 90) {
    for (let gy = 270; gy < 1530; gy += 90) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // Drifting minimalist dust particles for cinematic depth
  for (const m of DUST) {
    const my = 160 + ((m.y - t * m.speed) % 1600 + 1600) % 1600;
    const mx = m.x + Math.sin(t * 0.7 + m.phase) * 14;
    const alpha = 0.14 + 0.14 * Math.sin(t * 1.4 + m.phase);
    drawCircle(mx, my, m.r, 'rgba(255,255,255,' + alpha.toFixed(3) + ')');
  }

  // Top whisper progress track + handle
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(100, 108, W - 200, 2);
  ctx.save();
  ctx.shadowBlur = 10;
  ctx.shadowColor = 'rgba(255,255,255,0.75)';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(100, 108, (W - 200) * clamp01(t / totalDur), 2);
  ctx.restore();

  drawLabel(PAYLOAD.handle.toUpperCase(), 540, 146, 0.48, '#FFFFFF', 19);
}

// =========================================================
// GEOMETRIC METAPHOR ARCHETYPES
// =========================================================

function renderBackfireLoop(sceneIdx, localT, sceneDur, globalT) {
  const cx = 540, cy = 890;
  const p = clamp01(localT / Math.max(1, sceneDur * 0.72));

  if (sceneIdx === 1) {
    // Pulsing origin node + expanding ripples
    const scale = easeOutBack(clamp01(localT * 1.4));
    for (let i = 0; i < 3; i++) {
      const wave = ((globalT * 0.55 + i * 0.33) % 1);
      drawCircle(cx, cy, 44 + wave * 240, null, 'rgba(255,255,255,' + ((1 - wave) * 0.32).toFixed(3) + ')', 2);
    }
    drawCircle(cx, cy, 34 * scale, '#FFFFFF');
    drawCircle(cx, cy, 58 * scale, null, 'rgba(255,255,255,0.45)', 2);
    drawLabel(PAYLOAD.labels.step1, cx, cy + 98, easeOutCubic(localT * 1.5), 'rgba(255,255,255,0.6)', 20);
  } else if (sceneIdx === 2) {
    // Clean straight path: What People Expect (Rule -> Goal)
    const lx = 240, rx = 840;
    const ep = easeOutCubic(p * 1.25);
    drawTrimLine(lx + 42, cy, rx - 42, cy, ep, 'rgba(255,255,255,0.75)', 3, true);
    drawCircle(lx, cy, 38 * easeOutBack(localT * 2), '#FFFFFF');
    drawCircle(rx, cy, 38 * easeOutBack((localT - 0.35) * 2), null, '#FFFFFF', 3);

    // Smooth traveling particle along straight expectation line
    const dotP = (localT * 0.65) % 1;
    const dx = lerp(lx + 42, rx - 42, easeInOutCubic(dotP));
    drawCircle(dx, cy, 8, '#FFFFFF', null, 1, 0.9);

    drawLabel(PAYLOAD.labels.step1, lx, cy + 72, 0.75);
    drawLabel('EXPECTED GOAL', rx, cy + 72, easeOutCubic(localT - 0.2) * 0.75);
  } else if (sceneIdx === 3) {
    // Straight line breaks; curved bypass backfire loop spawns swarm
    const lx = 240, rx = 840;
    const breakP = easeOutCubic(localT * 1.1);
    // Fading dashed expectation
    drawTrimLine(lx + 42, cy, rx - 42, cy, 1, 'rgba(255,255,255,0.16)', 2, true);
    drawCircle(rx, cy, 36, null, 'rgba(239,68,68,' + lerp(0.8, 0.25, breakP) + ')', 2.5);
    drawLabel('BROKEN', rx, cy + 68, breakP * 0.7, '#EF4444', 18);

    // Hidden curved backfire loop below
    ctx.save();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.setLineDash([900]);
    ctx.lineDashOffset = lerp(900, 0, easeOutExpo(breakP));
    ctx.arc(540, cy + 40, 260, Math.PI, 0, true);
    ctx.stroke();
    ctx.restore();

    // Exponentially multiplying dots orbiting the unintended loop
    const count = Math.min(18, 2 + Math.floor(localT * 3.5));
    for (let i = 0; i < count; i++) {
      const phase = ((globalT * 0.45 + i / count) % 1);
      const ang = Math.PI * (1 - phase);
      const px = 540 + Math.cos(ang) * 260;
      const py = (cy + 40) + Math.sin(ang) * 260;
      drawCircle(px, py, 7, i % 3 === 0 ? '#F59E0B' : '#FFFFFF', null, 1, 0.9);
    }

    drawCircle(lx, cy, 36, '#FFFFFF');
    drawCircle(540, cy + 300, 26 * easeOutBack(localT - 0.5), '#F59E0B');
    drawLabel(PAYLOAD.labels.step2, 540, cy + 356, easeOutCubic(localT - 0.5) * 0.85, '#FCD34D', 20);
  } else {
    // Razor clarity: centered unified axis & singular glowing node
    const rp = easeOutExpo(localT * 1.2);
    drawTrimLine(180, cy, 900, cy, rp, 'rgba(255,255,255,0.35)', 2);
    drawCircle(cx, cy, 52 * easeOutBack(localT * 1.5), null, '#FFFFFF', 3);
    drawCircle(cx, cy, 18 * rp, '#FFFFFF');
    drawLabel('THE PRINCIPLE', cx, cy + 92, rp * 0.85, '#FFFFFF', 20);
  }
}

function renderPyramidFunnel(sceneIdx, localT, sceneDur, globalT) {
  const cx = 540, topY = 630, botY = 1120, halfW = 300;
  const ep = easeOutExpo(clamp01(localT * 1.1));

  if (sceneIdx === 1) {
    // Apex illuminates with orbital radar scan + concentric wireframe triangles
    const sc = easeOutBack(clamp01(localT * 1.5));
    for (let ring = 0; ring < 3; ring++) {
      const w = ((globalT * 0.4 + ring * 0.33) % 1);
      const s = 90 + w * 260;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,' + ((1 - w) * 0.25).toFixed(3) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, topY - 20);
      ctx.lineTo(cx - s, topY + s * 1.45);
      ctx.lineTo(cx + s, topY + s * 1.45);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    drawTrimLine(cx, topY, cx - halfW * 0.65, topY + 290, ep, 'rgba(255,255,255,0.85)', 3, false, 1, 14);
    drawTrimLine(cx, topY, cx + halfW * 0.65, topY + 290, ep, 'rgba(255,255,255,0.85)', 3, false, 1, 14);
    drawCircle(cx, topY, 22 * sc, '#FFFFFF', null, 1, 1, 24);
    drawCircle(cx, topY, 52 + Math.sin(globalT * 3) * 6, null, 'rgba(255,255,255,0.4)', 2);
    drawLabel('THE TOURNAMENT', cx, topY + 340, ep * 0.75);
  } else if (sceneIdx === 2) {
    // Full wireframe pyramid + layered internal tiers + ascending glowing dots
    drawTrimLine(cx, topY, cx - halfW, botY, 1, 'rgba(255,255,255,0.75)', 3, false, 1, 12);
    drawTrimLine(cx, topY, cx + halfW, botY, 1, 'rgba(255,255,255,0.75)', 3, false, 1, 12);
    drawTrimLine(cx - halfW, botY, cx + halfW, botY, ep, 'rgba(255,255,255,0.75)', 3, false, 1, 12);
    [0.35, 0.62, 0.82].forEach((r, idx) => {
      const y = lerp(topY, botY, r);
      const w = halfW * r;
      drawTrimLine(cx - w, y, cx + w, y, clamp01(ep * 1.3 - idx * 0.15), 'rgba(255,255,255,0.18)', 1.5, true);
    });
    for (let i = 0; i < 14; i++) {
      const prog = ((globalT * 0.42 + i * 0.071) % 1);
      const spread = lerp(halfW * 0.8, 10, prog);
      const x = cx + Math.sin(i * 2.3 + prog * 2) * spread;
      const y = lerp(botY - 20, topY + 42, easeInOutCubic(prog));
      drawCircle(x, y, 7.5, '#FFFFFF', null, 1, 0.85, 14);
    }
    drawCircle(cx, topY, 18, '#FBBF24', null, 1, 1, 24, 'rgba(251,191,36,0.75)');
    drawLabel('THE DREAM', cx, botY + 54, ep * 0.85, 'rgba(255,255,255,0.75)', 20);
  } else if (sceneIdx === 3) {
    // Hard crimson barrier cuts across top 15%; 99% trapped bouncing while glowing gold siphon drains straight to apex!
    const ceilY = topY + 145;
    drawTrimLine(cx, topY, cx - halfW, botY, 1, 'rgba(255,255,255,0.4)', 2.5);
    drawTrimLine(cx, topY, cx + halfW, botY, 1, 'rgba(255,255,255,0.4)', 2.5);
    drawTrimLine(cx - halfW, botY, cx + halfW, botY, 1, 'rgba(255,255,255,0.4)', 2.5);
    // Vertical siphon beam sucking money up into the top node
    drawTrimLine(cx, botY - 12, cx, topY + 54, ep, 'rgba(245,158,11,0.55)', 3, true, 1, 18);
    for (let s = 0; s < 5; s++) {
      const sp = ((globalT * 0.9 + s * 0.2) % 1);
      drawCircle(cx, lerp(botY - 12, topY + 54, sp), 6, '#FBBF24', null, 1, 0.95, 16, '#F59E0B');
    }
    drawTrimLine(cx - 220, ceilY, cx + 220, ceilY, ep, '#EF4444', 5, false, 1, 22);

    // Top apex swells with captured value
    drawCircle(cx, topY + 42, 26 + Math.sin(globalT * 5) * 4, '#F59E0B', null, 1, 1, 32, 'rgba(245,158,11,0.8)');
    drawCircle(cx, topY + 42, 62, null, 'rgba(245,158,11,0.45)', 2);
    drawLabel('TOP 1% • 90% SHARE', cx + 165, topY + 42, 0.9, '#FCD34D', 19);

    // Trapped base dots colliding under barrier
    for (let i = 0; i < 18; i++) {
      const bounce = Math.abs(Math.sin(globalT * 2.4 + i * 0.7));
      const y = lerp(botY - 22, ceilY + 26, bounce * 0.85);
      const x = cx + Math.sin(i * 1.9 + globalT * 0.45) * (halfW * ((y - topY) / (botY - topY)) * 0.76);
      drawCircle(x, y, 6.5, 'rgba(255,255,255,0.88)', null, 1, 1, 10);
    }
    drawLabel('99% ABSORB ALL RISK', cx, botY + 54, 0.85, '#FCA5A5', 20);
  } else {
    // Stark asymmetric scale bars with glowing highlight + clean horizon axis
    const p = easeOutExpo(localT * 1.25);
    const barW = 120;
    const hTop = 380 * p;
    const hBot = 24 * p;
    drawTrimLine(180, botY, 900, botY, p, 'rgba(255,255,255,0.28)', 2);
    ctx.save();
    ctx.shadowBlur = 28;
    ctx.shadowColor = 'rgba(245,158,11,0.45)';
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(360 - barW / 2, botY - hTop, barW, hTop);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(720 - barW / 2, botY - hBot, barW, hBot);
    ctx.restore();
    drawLabel('TOP PRIZE', 360, botY + 48, p * 0.9, '#FCD34D', 20);
    drawLabel('AVG WORKER', 720, botY + 48, p * 0.7, 'rgba(255,255,255,0.65)', 20);
  }
}

function renderChokepointNetwork(sceneIdx, localT, sceneDur, globalT) {
  const cy = 885;
  const leftNodes = [[200, cy - 180], [200, cy], [200, cy + 180]];
  const rightNodes = [[880, cy - 180], [880, cy], [880, cy + 180]];
  const center = [540, cy];
  const ep = easeOutExpo(localT * 1.15);

  if (sceneIdx === 1) {
    drawCircle(center[0], center[1], 36 * easeOutBack(localT * 1.4), null, '#FFFFFF', 3);
    for (const [nx, ny] of [...leftNodes, ...rightNodes]) {
      drawTrimLine(nx, ny, center[0], center[1], ep, 'rgba(255,255,255,0.2)', 1.5);
      drawCircle(nx, ny, 10 * ep, 'rgba(255,255,255,0.7)');
    }
  } else if (sceneIdx === 2) {
    // Looks smoothly distributed
    leftNodes.forEach(([lx, ly], i) => {
      rightNodes.forEach(([rx, ry], j) => {
        if (Math.abs(i - j) <= 1) {
          drawTrimLine(lx, ly, rx, ry, 1, 'rgba(255,255,255,0.35)', 2);
          const pr = (globalT * 0.45 + (i + j) * 0.17) % 1;
          drawCircle(lerp(lx, rx, pr), lerp(ly, ry, pr), 6, '#FFFFFF');
        }
      });
    });
    [...leftNodes, ...rightNodes].forEach(([nx, ny]) => drawCircle(nx, ny, 14, '#FFFFFF'));
    drawLabel('SURFACE DIVERSITY', 540, cy + 255, 0.75);
  } else if (sceneIdx === 3) {
    // Everything forced through ONE glowing amber/red bottleneck!
    leftNodes.forEach(([lx, ly], i) => {
      drawTrimLine(lx, ly, center[0], center[1], 1, 'rgba(255,255,255,0.65)', 2.5);
      // Bottlenecked dots piling up before center
      for (let k = 0; k < 3; k++) {
        const pr = clamp01(((globalT * 0.5 + i * 0.2 + k * 0.33) % 1) * 0.82);
        drawCircle(lerp(lx, center[0], pr), lerp(ly, center[1], pr), 6, '#FFFFFF');
      }
      drawCircle(lx, ly, 12, '#FFFFFF');
    });
    rightNodes.forEach(([rx, ry]) => {
      drawTrimLine(center[0], center[1], rx, ry, 1, 'rgba(239,68,68,0.28)', 2, true);
      drawCircle(rx, ry, 11, 'rgba(255,255,255,0.25)');
    });
    const pulse = 36 + Math.sin(globalT * 6) * 5;
    drawCircle(center[0], center[1], pulse + 22, null, 'rgba(245,158,11,0.45)', 2);
    drawCircle(center[0], center[1], pulse, '#F59E0B');
    drawLabel('THE CHOKEPOINT', center[0], center[1] + 92, 0.9, '#FCD34D', 20);
  } else {
    drawTrimLine(180, cy, 500, cy, ep, 'rgba(255,255,255,0.8)', 3);
    drawTrimLine(580, cy, 900, cy, ep, 'rgba(255,255,255,0.25)', 2, true);
    drawCircle(540, cy, 38 * easeOutBack(localT * 1.4), '#FFFFFF');
    drawLabel('BOTTLENECK CONTROLS PRICE', 540, cy + 88, ep * 0.8);
  }
}

function renderSeesawParadox(sceneIdx, localT, sceneDur, globalT) {
  const cx = 540, cy = 910;
  const beamLen = 580;
  let tilt = 0;
  if (sceneIdx === 1) tilt = Math.sin(globalT * 1.2) * 0.04;
  if (sceneIdx === 2) tilt = 0;
  if (sceneIdx === 3) tilt = lerp(0, 0.36, easeOutBack(clamp01(localT * 1.1)));
  if (sceneIdx === 4) tilt = lerp(0.36, 0, easeOutCubic(clamp01(localT * 1.4)));

  // Fulcrum triangle
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 10);
  ctx.lineTo(cx - 46, cy + 86);
  ctx.lineTo(cx + 46, cy + 86);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Tilting beam
  const dx = Math.cos(tilt) * (beamLen / 2);
  const dy = Math.sin(tilt) * (beamLen / 2);
  const lx = cx - dx, ly = cy - dy;
  const rx = cx + dx, ry = cy + dy;

  drawTrimLine(lx, ly, rx, ry, easeOutExpo(localT * 1.6), '#FFFFFF', 4);
  const rightSize = sceneIdx === 3 ? lerp(32, 68, easeOutBack(localT)) : 32;
  drawCircle(lx, ly - 38, 32, null, 'rgba(255,255,255,0.85)', 3);
  drawCircle(rx, ry - rightSize - 6, rightSize, sceneIdx === 3 ? '#F59E0B' : '#FFFFFF');

  if (sceneIdx === 3) {
    drawLabel('HIDDEN WEIGHT', rx, ry + 56, 0.9, '#FCD34D', 20);
  }
}

function drawTopHeadline(sceneIdx, localT, sceneDur) {
  const sceneTitles = PAYLOAD.sceneTitles;
  const text = sceneTitles[sceneIdx - 1] || '';
  const ep = sceneIdx === 1 ? 1 : easeOutCubic(clamp01(localT * 2.3));
  const fadeOut = sceneIdx < 4 ? clamp01((sceneDur - localT) / 0.22) : 1;
  const ySlide = lerp(26, 0, ep);

  ctx.save();
  ctx.globalAlpha = ep * fadeOut;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  const kicker = ['THE HOOK', 'WHAT WE BELIEVE', 'THE DIRTY TRUTH', 'THE RAZOR'][sceneIdx - 1] || '';
  ctx.fillStyle = sceneIdx === 3 ? '#FBBF24' : 'rgba(255,255,255,0.52)';
  ctx.font = '700 21px "Segoe UI", Arial, sans-serif';
  ctx.fillText(kicker, 540, 234 + ySlide);

  const fontSize = sceneIdx === 1 ? 62 : 44;
  const font = '700 ' + fontSize + 'px "Segoe UI", Arial, sans-serif';
  const lines = wrapLines(text, 880, font).slice(0, 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = font;
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 540, 282 + ySlide + idx * (fontSize * 1.22));
  });
  ctx.restore();
}

function drawKineticCaptions(globalT) {
  const cue = PAYLOAD.cues.find(c => globalT >= c.start - 0.05 && globalT <= c.end + 0.08);
  if (!cue || !cue.words.length) return;

  const font = '600 46px "Segoe UI", Arial, sans-serif';
  ctx.save();
  ctx.font = font;
  ctx.textBaseline = 'middle';

  // Measure full line to center horizontally cleanly while illuminating word-by-word
  const fullText = cue.words.map(w => w.word).join(' ');
  const totalW = ctx.measureText(fullText).width;
  let xCursor = 540 - totalW / 2;
  const y = 1485;

  // Subtle dark feather backdrop behind subtitle line for effortless legibility
  const grad = ctx.createLinearGradient(0, y - 55, 0, y + 55);
  grad.addColorStop(0, 'rgba(4,4,6,0)');
  grad.addColorStop(0.5, 'rgba(4,4,6,0.75)');
  grad.addColorStop(1, 'rgba(4,4,6,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, y - 55, W, 110);

  for (let i = 0; i < cue.words.length; i++) {
    const wObj = cue.words[i];
    const spokenProgress = clamp01((globalT - wObj.start) / 0.14);
    const alpha = lerp(0.35, 1.0, spokenProgress);
    ctx.fillStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(3) + ')';
    ctx.textAlign = 'left';
    const token = i < cue.words.length - 1 ? wObj.word + ' ' : wObj.word;
    ctx.fillText(token, xCursor, y);
    xCursor += ctx.measureText(token).width;
  }
  ctx.restore();
}

window.renderAtFrame = function(frameIdx) {
  const globalT = frameIdx / PAYLOAD.fps;
  drawBackdrop(globalT, PAYLOAD.totalDuration);

  // Locate active scene [1..4]
  let sceneIdx = 1;
  let localT = globalT;
  for (let i = 0; i < PAYLOAD.scenes.length; i++) {
    const sc = PAYLOAD.scenes[i];
    if (globalT >= sc.startTime) {
      sceneIdx = sc.index;
      localT = globalT - sc.startTime;
      var activeDur = sc.slotDuration;
    }
  }

  drawTopHeadline(sceneIdx, localT, activeDur);

  // Subtle camera breath + cross-dissolve (Scene 1 starts crisp on Frame 0 so thumbnail/hook never starts black)
  const sceneFadeIn = sceneIdx === 1 ? 1 : easeOutCubic(clamp01(localT / 0.22));
  const sceneFadeOut = sceneIdx < 4 ? clamp01((activeDur - localT) / 0.20) : 1;
  const camScale = 1 + 0.032 * clamp01(localT / Math.max(1, activeDur));

  ctx.save();
  ctx.globalAlpha = sceneFadeIn * sceneFadeOut;
  ctx.translate(540, 890);
  ctx.scale(camScale, camScale);
  ctx.translate(-540, -890);

  const geoT = sceneIdx === 1 ? localT + 0.55 : localT;
  if (PAYLOAD.archetype === 'pyramid_funnel') {
    renderPyramidFunnel(sceneIdx, geoT, activeDur, globalT);
  } else if (PAYLOAD.archetype === 'chokepoint_network') {
    renderChokepointNetwork(sceneIdx, geoT, activeDur, globalT);
  } else if (PAYLOAD.archetype === 'seesaw_paradox') {
    renderSeesawParadox(sceneIdx, geoT, activeDur, globalT);
  } else {
    renderBackfireLoop(sceneIdx, geoT, activeDur, globalT);
  }
  ctx.restore();

  drawKineticCaptions(globalT);
};

window.renderFrameDataUrl = function(frameIdx) {
  window.renderAtFrame(frameIdx);
  return canvas.toDataURL('image/jpeg', 0.90);
};
</script>
</body>
</html>`;
}

/**
 * Renders a Dan Koe-inspired monochrome minimalist vector-animation Reel (24fps).
 * Pipes in-memory Canvas frames straight to FFmpeg without leaving hundreds of frame files on disk.
 *
 * @param {Object} carouselData Concept or news payload
 * @param {string} outputDir Output directory for audio & reel.mp4
 * @returns {Promise<string>} Path to compiled reel.mp4
 */
export async function buildDanKoeReel(carouselData, outputDir) {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const s1 = carouselData.slides?.[0] || {};
  const s5 = carouselData.slides?.[carouselData.slides.length - 1] || {};
  const se = s1.selfExplainer || s1.chokepointCard || {};
  const rs = carouselData.reelScript || {};

  const rawTitle = s1.title || carouselData.topic || 'The Hidden Rule';
  const mythText = (se.left?.text || 'Most people trust the obvious rule.').replace(/^["']|["']$/g, '').trim();
  const realityText = (se.right?.text || 'Hidden incentives flip the outcome.').replace(/^["']|["']$/g, '').trim();
  const razorText = (s5.takeaway?.text || s1.takeaway?.text || 'Follow the hidden incentives.').replace(/^["']|["']$/g, '').trim();

  const ensurePunct = t => {
    const s = String(t || '').trim();
    return /[.!?]$/.test(s) ? s : `${s}.`;
  };

  const scenes = [
    {
      index: 1,
      title: rawTitle,
      script: ensurePunct(rs.hook || rawTitle.replace(/[:\-]/g, '.'))
    },
    {
      index: 2,
      title: mythText,
      script: ensurePunct(rs.myth || `You'd think ${mythText.charAt(0).toLowerCase()}${mythText.slice(1)}`)
    },
    {
      index: 3,
      title: realityText,
      script: ensurePunct(rs.twist || `Turns out, ${realityText.charAt(0).toLowerCase()}${realityText.slice(1)}`)
    },
    {
      index: 4,
      title: razorText,
      script: ensurePunct(rs.razor || `${razorText} Save this.`)
    }
  ];

  // 1. Synthesize ONE continuous narrative voiceover for human sentence-to-sentence prosody
  const fullScript = scenes.map(s => s.script).join(' ');
  const fullAudioPath = path.join(outputDir, 'dk_voice_full.mp3');
  const fullSrtPath = path.join(outputDir, 'dk_voice_full.srt');

  const { duration: spokenTotal } = await generateVoiceover(
    fullScript,
    fullAudioPath,
    'en-US-EmmaMultilingualNeural',
    fullSrtPath,
    '+5%',
    '+2Hz'
  );

  const rawCues = parseSrtIntoKineticCues(fullSrtPath, 0, 4);
  const cues = rawCues.length > 0
    ? buildWordTimedCues(rawCues)
    : buildWordTimedCues([{ start: 0, end: spokenTotal, text: fullScript }]);

  // Align each scene boundary cleanly to the exact word start time in the continuous narration
  const flatWords = cues.flatMap(c => c.words);
  const wordCounts = scenes.map(s => s.script.split(/\s+/).filter(Boolean).length);
  const wIdx1 = wordCounts[0];
  const wIdx2 = wIdx1 + wordCounts[1];
  const wIdx3 = wIdx2 + wordCounts[2];

  const t1 = 0;
  const t2 = flatWords[wIdx1]?.start ?? spokenTotal * 0.25;
  const t3 = flatWords[wIdx2]?.start ?? spokenTotal * 0.50;
  const t4 = flatWords[wIdx3]?.start ?? spokenTotal * 0.78;
  const totalDuration = Number((spokenTotal + 0.65).toFixed(2));

  const boundaries = [t1, t2, t3, t4, totalDuration];
  scenes.forEach((sc, i) => {
    sc.startTime = Number(boundaries[i].toFixed(2));
    sc.slotDuration = Number(Math.max(1.2, boundaries[i + 1] - boundaries[i]).toFixed(2));
  });

  const FPS = 30;
  const totalFrames = Math.ceil(totalDuration * FPS);

  const payload = {
    fps: FPS,
    totalDuration,
    handle: carouselData.handle || '@systems.thinking.lab',
    archetype: pickVisualArchetype(carouselData),
    labels: extractLabels(carouselData),
    sceneTitles: scenes.map(s => s.title),
    scenes: scenes.map(s => ({ index: s.index, startTime: s.startTime, slotDuration: s.slotDuration })),
    cues
  };

  console.log(`🎬 [DanKoeReel] Archetype: [${payload.archetype}] • ${totalFrames} frames @ ${FPS}fps (${totalDuration.toFixed(1)}s)`);

  // 2. Spawn FFmpeg accepting JPEG frame pipe + warm studio-EQ voiceover + subtle pad
  const ffmpeg = getFFmpegPath();
  const outMp4 = path.join(outputDir, 'reel.mp4');

  const audioFilter = [
    `[1:a]apad=pad_dur=0.70,atrim=0:${totalDuration},highpass=f=70,equalizer=f=210:t=q:w=1.2:g=2.5,equalizer=f=3100:t=q:w=1.4:g=-2.5,acompressor=threshold=-18dB:ratio=2.2:attack=12:release=160,volume=1.45[vox]`,
    `aevalsrc=0.018*sin(2*PI*55*t)+0.011*sin(2*PI*82.41*t)+0.008*sin(2*PI*110*t)*(0.6+0.4*sin(2*PI*0.35*t)):s=48000:d=${totalDuration}:c=stereo,lowpass=f=220,afade=t=in:ss=0:d=0.6,afade=t=out:st=${Math.max(0.5, totalDuration - 0.8).toFixed(2)}:d=0.8[amb]`,
    `[vox][amb]amix=inputs=2:duration=longest:dropout_transition=0.3[aout]`
  ].join('; ');

  const ffArgs = [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(FPS),
    '-i', 'pipe:0',
    '-i', fullAudioPath,
    '-filter_complex', audioFilter,
    '-map', '0:v',
    '-map', '[aout]',
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-level', '4.1',
    '-pix_fmt', 'yuv420p',
    '-preset', 'veryfast',
    '-crf', '20',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-ac', '2',
    '-movflags', '+faststart',
    '-t', String(totalDuration),
    outMp4
  ];

  const ffProc = spawn(ffmpeg, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
  let ffStderr = '';
  ffProc.stderr.on('data', chunk => { ffStderr += chunk.toString(); });

  const ffExit = new Promise((resolve, reject) => {
    ffProc.on('error', reject);
    ffProc.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited ${code}: ${ffStderr.slice(-800)}`));
    });
  });

  // 3. Render Canvas frames sequentially via Puppeteer & pipe straight into FFmpeg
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
    await page.setContent(buildDanKoeHtml(payload), { waitUntil: 'domcontentloaded' });

    for (let f = 0; f < totalFrames; f++) {
      const dataUrl = await page.evaluate(idx => window.renderFrameDataUrl(idx), f);
      const frameBuf = Buffer.from(dataUrl.split(',')[1], 'base64');
      const ok = ffProc.stdin.write(frameBuf);
      if (!ok) {
        await new Promise(res => ffProc.stdin.once('drain', res));
      }
      if (f > 0 && f % 150 === 0) {
        console.log(`   Rendered frame ${f}/${totalFrames}...`);
      }
    }
  } finally {
    ffProc.stdin.end();
    await browser.close();
  }

  await ffExit;

  if (!fs.existsSync(outMp4) || fs.statSync(outMp4).size === 0) {
    throw new Error('Dan Koe Reel compilation failed: empty or missing reel.mp4');
  }

  const sizeKb = Math.round(fs.statSync(outMp4).size / 1024);
  console.log(`🚀 [DanKoeReel] Minimalist vector Reel ready: ${outMp4} (${sizeKb} KB, ${totalDuration.toFixed(1)}s)`);
  return outMp4;
}
