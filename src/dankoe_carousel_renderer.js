import fs from 'fs';
import path from 'path';
import puppeteer from 'puppeteer';
import { pickVisualArchetype, extractLabels, sanitizeSceneSvg } from './dankoe_reel_renderer.js';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripTags(str) {
  return String(str || '').replace(/<[^>]+>/g, '').trim();
}

function extractPoints(slide) {
  if (!slide) return [];
  if (Array.isArray(slide.points) && slide.points.length > 0) {
    return slide.points.map(p => typeof p === 'string' ? p : (p?.text || p?.title || '')).filter(Boolean);
  }
  const alt = slide.bullets || slide.facts || slide.keyPoints || slide.items || slide.rules;
  if (Array.isArray(alt) && alt.length > 0) {
    return alt.map(p => typeof p === 'string' ? p : (p?.text || p?.title || '')).filter(Boolean);
  }
  const raw = slide.body || slide.content || slide.summary || slide.text || slide.shockwave;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 3);
  }
  return [];
}

function formatHeadlineWithAccent(title) {
  const clean = String(title || '').trim();
  const words = clean.split(/\s+/);
  if (words.length <= 2) return escapeHtml(clean);
  const head = words.slice(0, -2).join(' ');
  const tail = words.slice(-2).join(' ');
  return `${escapeHtml(head)} <span class="hl">${escapeHtml(tail)}</span>`;
}

const THEMES = {
  obsidian_amber: {
    bg: '#040406',
    cardBg: 'rgba(255, 255, 255, 0.035)',
    border: 'rgba(255, 255, 255, 0.12)',
    accent: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    danger: '#EF4444',
    textMain: '#FFFFFF',
    textMuted: '#A1A1AA',
    glowTop: 'rgba(245, 158, 11, 0.14)',
    gridStyle: 'dots',
    fontDisplay: `'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif`
  },
  architect_mono: {
    bg: '#050505',
    cardBg: 'rgba(255, 255, 255, 0.03)',
    border: 'rgba(255, 255, 255, 0.16)',
    accent: '#FFFFFF',
    accentSoft: 'rgba(255, 255, 255, 0.10)',
    danger: '#EF4444',
    textMain: '#FAFAFA',
    textMuted: '#8E8E93',
    glowTop: 'rgba(255, 255, 255, 0.09)',
    gridStyle: 'crosshair',
    fontDisplay: `'Newsreader', Georgia, serif`
  },
  forensic_signal: {
    bg: '#06080D',
    cardBg: 'rgba(255, 255, 255, 0.04)',
    border: 'rgba(148, 163, 184, 0.16)',
    accent: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.14)',
    danger: '#F59E0B',
    textMain: '#F8FAFC',
    textMuted: '#94A3B8',
    glowTop: 'rgba(56, 189, 248, 0.13)',
    gridStyle: 'lines',
    fontDisplay: `'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif`
  }
};

/**
 * Hero Cover Vector SVG tailored to the concept archetype.
 */
function buildCoverSvg(archetype, theme, labels = {}) {
  const accent = theme.accent;
  const danger = theme.danger;
  const L = {
    left: escapeHtml(labels.leftLabel || 'SURFACE'),
    right: escapeHtml(labels.rightLabel || 'HIDDEN COST'),
    metric: escapeHtml(labels.centerMetric || 'THE TRAP'),
    step1: escapeHtml(labels.step1 || 'THE RULE'),
    step3: escapeHtml(labels.step3 || 'OUTCOME')
  };

  if (archetype === 'pyramid_funnel') {
    return `
    <svg viewBox="0 0 860 440" class="hero-svg">
      <defs>
        <filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="940" height="520"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <!-- Outer cascading echoes -->
      <polygon points="430,36 160,390 700,390" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1.5"/>
      <polygon points="430,54 210,375 650,375" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2.5"/>
      <!-- Tiered dashed planes -->
      <line x1="348" y1="168" x2="512" y2="168" stroke="rgba(255,255,255,0.22)" stroke-dasharray="6 8" stroke-width="1.5"/>
      <line x1="292" y1="248" x2="568" y2="248" stroke="rgba(255,255,255,0.22)" stroke-dasharray="6 8" stroke-width="1.5"/>
      <line x1="244" y1="316" x2="616" y2="316" stroke="rgba(255,255,255,0.22)" stroke-dasharray="6 8" stroke-width="1.5"/>
      <!-- Crimson ceiling -->
      <line x1="275" y1="138" x2="585" y2="138" stroke="${danger}" stroke-width="4" filter="url(#glow)" stroke-linecap="round"/>
      <!-- Value siphon beam -->
      <line x1="430" y1="365" x2="430" y2="75" stroke="${accent}" stroke-width="2.5" stroke-dasharray="8 10" opacity="0.8"/>
      <!-- Base dots trapped -->
      <circle cx="315" cy="335" r="6" fill="#fff" opacity="0.85"/>
      <circle cx="370" cy="272" r="6" fill="#fff" opacity="0.75"/>
      <circle cx="485" cy="296" r="6" fill="#fff" opacity="0.85"/>
      <circle cx="535" cy="342" r="6" fill="#fff" opacity="0.75"/>
      <circle cx="402" cy="204" r="6" fill="#fff" opacity="0.9"/>
      <circle cx="462" cy="218" r="6" fill="#fff" opacity="0.9"/>
      <!-- Apex orb -->
      <circle cx="430" cy="70" r="34" fill="none" stroke="${accent}" stroke-opacity="0.4" stroke-width="1.5"/>
      <circle cx="430" cy="70" r="14" fill="${accent}" filter="url(#glow)"/>
      <text x="530" y="75" fill="${accent}" font-size="15" font-weight="700" letter-spacing="2">${L.metric}</text>
      <text x="430" y="424" text-anchor="middle" fill="rgba(255,255,255,0.55)" font-size="14" font-weight="700" letter-spacing="3">${L.right}</text>
    </svg>`;
  }

  if (archetype === 'chokepoint_network') {
    return `
    <svg viewBox="0 0 860 440" class="hero-svg">
      <defs>
        <filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="940" height="520"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <!-- Left distributed supply nodes -->
      <line x1="150" y1="90" x2="430" y2="215" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <line x1="150" y1="215" x2="430" y2="215" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <line x1="150" y1="340" x2="430" y2="215" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <!-- Right starved downstream -->
      <line x1="430" y1="215" x2="710" y2="90" stroke="${danger}" stroke-opacity="0.35" stroke-dasharray="7 9" stroke-width="2"/>
      <line x1="430" y1="215" x2="710" y2="215" stroke="${danger}" stroke-opacity="0.35" stroke-dasharray="7 9" stroke-width="2"/>
      <line x1="430" y1="215" x2="710" y2="340" stroke="${danger}" stroke-opacity="0.35" stroke-dasharray="7 9" stroke-width="2"/>
      <!-- Traffic dots jammed at bottleneck -->
      <circle cx="280" cy="150" r="6" fill="#fff"/>
      <circle cx="345" cy="178" r="6" fill="#fff"/>
      <circle cx="310" cy="215" r="6" fill="#fff"/>
      <circle cx="365" cy="215" r="6" fill="${accent}"/>
      <circle cx="300" cy="274" r="6" fill="#fff"/>
      <circle cx="150" cy="90" r="12" fill="#fff"/>
      <circle cx="150" cy="215" r="12" fill="#fff"/>
      <circle cx="150" cy="340" r="12" fill="#fff"/>
      <circle cx="710" cy="90" r="10" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
      <circle cx="710" cy="215" r="10" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
      <circle cx="710" cy="340" r="10" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
      <!-- Central Chokepoint -->
      <circle cx="430" cy="215" r="56" fill="none" stroke="${accent}" stroke-opacity="0.3" stroke-width="1.5"/>
      <circle cx="430" cy="215" r="34" fill="none" stroke="${accent}" stroke-opacity="0.6" stroke-width="2"/>
      <circle cx="430" cy="215" r="18" fill="${accent}" filter="url(#glow)"/>
      <text x="430" y="308" text-anchor="middle" fill="${accent}" font-size="14" font-weight="800" letter-spacing="3">${L.metric}</text>
      <text x="150" y="395" text-anchor="middle" fill="rgba(255,255,255,0.5)" font-size="13" letter-spacing="2">${L.left}</text>
      <text x="710" y="395" text-anchor="middle" fill="rgba(255,255,255,0.5)" font-size="13" letter-spacing="2">${L.right}</text>
    </svg>`;
  }

  if (archetype === 'seesaw_paradox') {
    return `
    <svg viewBox="0 0 860 440" class="hero-svg">
      <defs>
        <filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="940" height="520"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <!-- Fulcrum triangle -->
      <polygon points="430,248 386,330 474,330" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2.5"/>
      <!-- Level reference dashed -->
      <line x1="150" y1="242" x2="710" y2="242" stroke="rgba(255,255,255,0.16)" stroke-dasharray="6 8" stroke-width="1.5"/>
      <!-- Tilted lever beam -->
      <line x1="175" y1="176" x2="685" y2="306" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
      <!-- Apparent lightweight side -->
      <circle cx="195" cy="142" r="24" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="2.5"/>
      <!-- Hidden counterweight heavy side -->
      <circle cx="665" cy="242" r="46" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5"/>
      <circle cx="665" cy="242" r="30" fill="${accent}" filter="url(#glow)"/>
      <text x="195" y="92" text-anchor="middle" fill="rgba(255,255,255,0.65)" font-size="13" font-weight="700" letter-spacing="2">${L.left}</text>
      <text x="665" y="168" text-anchor="middle" fill="${accent}" font-size="14" font-weight="800" letter-spacing="2">${L.right}</text>
      <text x="430" y="382" text-anchor="middle" fill="rgba(255,255,255,0.55)" font-size="14" font-weight="700" letter-spacing="3">${L.metric}</text>
    </svg>`;
  }

  if (archetype === 'decoy_bars') {
    return `
    <svg viewBox="0 0 860 440" class="hero-svg">
      <defs>
        <filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="940" height="520"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <line x1="120" y1="345" x2="740" y2="345" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>
      <rect x="190" y="220" width="95" height="125" rx="6" fill="rgba(255,255,255,0.28)"/>
      <rect x="382" y="110" width="95" height="235" rx="6" fill="${danger}" opacity="0.85"/>
      <rect x="575" y="85" width="100" height="260" rx="6" fill="${accent}" filter="url(#glow)"/>
      <path d="M 238 205 Q 430 10 622 68" fill="none" stroke="${accent}" stroke-width="2.5" stroke-dasharray="6 8"/>
      <circle cx="622" cy="68" r="7" fill="${accent}"/>
      <text x="237" y="382" text-anchor="middle" fill="rgba(255,255,255,0.65)" font-size="13" font-weight="700" letter-spacing="2">${L.left}</text>
      <text x="430" y="382" text-anchor="middle" fill="${danger}" font-size="13" font-weight="800" letter-spacing="2">DECOY</text>
      <text x="625" y="382" text-anchor="middle" fill="${accent}" font-size="13" font-weight="800" letter-spacing="2">${L.right}</text>
      <text x="430" y="420" text-anchor="middle" fill="rgba(255,255,255,0.55)" font-size="13" font-weight="700" letter-spacing="3">${L.metric}</text>
    </svg>`;
  }

  if (archetype === 'spiral_escalation') {
    return `
    <svg viewBox="0 0 860 440" class="hero-svg">
      <defs>
        <filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="940" height="520"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <circle cx="430" cy="205" r="158" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="2" stroke-dasharray="10 8"/>
      <circle cx="430" cy="205" r="112" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2.5"/>
      <circle cx="430" cy="205" r="68" fill="none" stroke="${accent}" stroke-width="3" filter="url(#glow)"/>
      <circle cx="430" cy="205" r="22" fill="${danger}" filter="url(#glow)"/>
      <circle cx="588" cy="205" r="8" fill="#FFFFFF"/>
      <circle cx="318" cy="205" r="9" fill="${accent}"/>
      <text x="430" y="402" text-anchor="middle" fill="${accent}" font-size="14" font-weight="800" letter-spacing="3">${L.metric}</text>
    </svg>`;
  }

  if (archetype === 'growth_crash_curve') {
    return `
    <svg viewBox="0 0 860 440" class="hero-svg">
      <defs>
        <filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="940" height="520"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <line x1="140" y1="345" x2="730" y2="345" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>
      <line x1="140" y1="75" x2="140" y2="345" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>
      <polyline points="145,335 450,95" fill="none" stroke="#FFFFFF" stroke-width="3.5"/>
      <polyline points="450,95 690,335" fill="none" stroke="${danger}" stroke-width="4.5" filter="url(#glow)"/>
      <circle cx="450" cy="95" r="11" fill="${accent}" filter="url(#glow)"/>
      <circle cx="690" cy="335" r="12" fill="${danger}" filter="url(#glow)"/>
      <text x="450" y="66" text-anchor="middle" fill="${accent}" font-size="13" font-weight="800" letter-spacing="2">${L.step1}</text>
      <text x="640" y="382" text-anchor="middle" fill="${danger}" font-size="14" font-weight="800" letter-spacing="2">${L.metric}</text>
    </svg>`;
  }

  if (archetype === 'iceberg_split') {
    return `
    <svg viewBox="0 0 860 440" class="hero-svg">
      <defs>
        <filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="940" height="520"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <line x1="110" y1="168" x2="750" y2="168" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-dasharray="8 8"/>
      <polygon points="430,68 355,168 505,168" fill="rgba(255,255,255,0.12)" stroke="#FFFFFF" stroke-width="3"/>
      <polygon points="355,168 215,248 395,382 615,290 505,168" fill="rgba(245,158,11,0.12)" stroke="${accent}" stroke-width="3.5" filter="url(#glow)"/>
      <text x="430" y="46" text-anchor="middle" fill="#FFFFFF" font-size="14" font-weight="800" letter-spacing="2">${L.left}</text>
      <text x="430" y="270" text-anchor="middle" fill="${accent}" font-size="16" font-weight="900" letter-spacing="2">${L.right}</text>
      <text x="430" y="416" text-anchor="middle" fill="${danger}" font-size="13" font-weight="800" letter-spacing="3">${L.metric}</text>
    </svg>`;
  }

  if (archetype === 'rivalry_faceoff') {
    return `
    <svg viewBox="0 0 860 440" class="hero-svg">
      <defs>
        <filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="940" height="520"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <line x1="430" y1="65" x2="430" y2="365" stroke="rgba(255,255,255,0.2)" stroke-dasharray="6 8" stroke-width="2"/>
      <!-- Left rival / squeezed side -->
      <circle cx="215" cy="215" r="48" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>
      <circle cx="215" cy="215" r="32" fill="rgba(239,68,68,0.16)" stroke="${danger}" stroke-width="3"/>
      <!-- Right dominant player -->
      <circle cx="645" cy="215" r="88" fill="none" stroke="${accent}" stroke-opacity="0.3" stroke-width="2"/>
      <circle cx="645" cy="215" r="64" fill="rgba(245,158,11,0.16)" stroke="${accent}" stroke-width="3.5" filter="url(#glow)"/>
      <!-- Leverage transfer beams -->
      <line x1="255" y1="190" x2="572" y2="215" stroke="${accent}" stroke-width="2" stroke-opacity="0.65"/>
      <line x1="255" y1="240" x2="572" y2="215" stroke="${accent}" stroke-width="2" stroke-opacity="0.65"/>
      <circle cx="430" cy="215" r="18" fill="#0B0C10" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <text x="430" y="220" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="900" letter-spacing="1">VS</text>
      <text x="215" y="305" text-anchor="middle" fill="#FCA5A5" font-size="13" font-weight="800" letter-spacing="2">${L.step1}</text>
      <text x="645" y="325" text-anchor="middle" fill="${accent}" font-size="14" font-weight="800" letter-spacing="2">${L.step2}</text>
      <text x="430" y="60" text-anchor="middle" fill="${accent}" font-size="14" font-weight="800" letter-spacing="3">${L.metric}</text>
    </svg>`;
  }

  if (archetype === 'money_split_bar') {
    return `
    <svg viewBox="0 0 860 440" class="hero-svg">
      <defs>
        <filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="940" height="520"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <!-- Total value bar -->
      <rect x="90" y="175" width="110" height="82" rx="4" fill="rgba(239,68,68,0.28)" stroke="${danger}" stroke-width="2.5"/>
      <rect x="206" y="175" width="150" height="82" rx="4" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <rect x="362" y="175" width="408" height="82" rx="6" fill="rgba(245,158,11,0.28)" stroke="${accent}" stroke-width="3.5" filter="url(#glow)"/>
      <text x="145" y="146" text-anchor="middle" fill="#FCA5A5" font-size="12" font-weight="800" letter-spacing="2">${L.step1}</text>
      <text x="281" y="294" text-anchor="middle" fill="rgba(255,255,255,0.72)" font-size="12" font-weight="700" letter-spacing="2">${L.step2}</text>
      <text x="566" y="146" text-anchor="middle" fill="${accent}" font-size="14" font-weight="800" letter-spacing="2">${L.step3}</text>
      <text x="566" y="222" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="900" letter-spacing="3">${L.metric}</text>
      <text x="430" y="365" text-anchor="middle" fill="${accent}" font-size="14" font-weight="800" letter-spacing="3">${L.right}</text>
    </svg>`;
  }

  // Default: backfire_loop
  return `
  <svg viewBox="0 0 860 440" class="hero-svg">
    <defs>
      <filter id="glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width="940" height="520"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <!-- Expected straight dashed line -->
    <line x1="190" y1="135" x2="670" y2="135" stroke="rgba(255,255,255,0.22)" stroke-dasharray="8 10" stroke-width="2.5"/>
    <!-- Curved Backfire Detour Loop -->
    <path d="M 190 135 C 190 365, 670 365, 670 165" fill="none" stroke="${accent}" stroke-width="4" filter="url(#glow)"/>
    <!-- Swarm dots along detour -->
    <circle cx="242" cy="252" r="6" fill="#fff"/>
    <circle cx="322" cy="296" r="6" fill="#fff"/>
    <circle cx="538" cy="296" r="6" fill="#fff"/>
    <circle cx="614" cy="256" r="6" fill="#fff"/>
    <!-- Origin node -->
    <circle cx="190" cy="135" r="36" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
    <circle cx="190" cy="135" r="18" fill="#FFFFFF" filter="url(#glow)"/>
    <!-- Broken intended goal -->
    <circle cx="670" cy="135" r="22" fill="none" stroke="${danger}" stroke-width="2.5" stroke-dasharray="5 5"/>
    <!-- Backfire hub -->
    <circle cx="430" cy="308" r="16" fill="${accent}" filter="url(#glow)"/>
    <text x="190" y="80" text-anchor="middle" fill="rgba(255,255,255,0.65)" font-size="13" font-weight="700" letter-spacing="2">${L.left}</text>
    <text x="670" y="80" text-anchor="middle" fill="${danger}" font-size="13" font-weight="700" letter-spacing="2">${L.step3}</text>
    <text x="430" y="365" text-anchor="middle" fill="${accent}" font-size="14" font-weight="800" letter-spacing="3">${L.metric}</text>
  </svg>`;
}

function buildSlideBodyHtml(slideIdx, slide, carouselData, archetype, theme, labels) {
  const accent = theme.accent;
  const danger = theme.danger;

  // SLIDE 1: Hero Cover with Custom Option-B SVG Diagram (or fallback geometric SVG)
  if (slideIdx === 0) {
    const se = slide.selfExplainer || slide.chokepointCard || {};
    const footnote = se.footnote || slide.takeaway?.text || '';
    const customSvg = sanitizeSceneSvg(carouselData?.sceneSvgs?.[0]);
    const heroGraphic = customSvg || buildCoverSvg(archetype, theme, labels);
    return `
      <div class="cover-stage">
        <div class="kicker-pill">${escapeHtml(slide.tag || carouselData.category || 'SYSTEMS STUDY')}</div>
        <h1 class="hero-title">${formatHeadlineWithAccent(slide.title || carouselData.topic)}</h1>
        <p class="hero-sub">${escapeHtml(slide.subtitle || '')}</p>
        <div class="svg-frame">${heroGraphic}</div>
        ${footnote ? `<div class="cover-insight">“${escapeHtml(footnote)}”</div>` : ''}
      </div>
    `;
  }

  // SLIDE 2: Polarity Contrast Diagram + Key Setup
  if (slideIdx === 1) {
    const s1 = carouselData.slides?.[0] || {};
    const se = s1.selfExplainer || s1.chokepointCard || {};
    const leftBadge = se.left?.badge || 'WHAT WE ASSUME';
    const leftText = se.left?.text || 'Surface appearances suggest an easy fix.';
    const rightBadge = se.right?.badge || 'THE REALITY';
    const rightText = se.right?.text || 'Hidden incentives flip the outcome.';

    const bullets = extractPoints(slide).slice(0, 3).map((pt, idx) => `
      <div class="mono-row">
        <span class="mono-num">0${idx + 1}</span>
        <span class="mono-text">${escapeHtml(stripTags(pt))}</span>
      </div>
    `).join('');

    return `
      <div class="slide-stage">
        <div class="kicker-pill">${escapeHtml(slide.tag || 'THE POLARITY')}</div>
        <h2 class="slide-title">${escapeHtml(slide.title || 'Why It Looks So Simple')}</h2>
        <div class="split-vector-card">
          <div class="split-col myth">
            <div class="split-tag">○ ${escapeHtml(leftBadge)}</div>
            <div class="split-body">${escapeHtml(leftText)}</div>
          </div>
          <div class="split-arrow">➔</div>
          <div class="split-col truth">
            <div class="split-tag" style="color:${accent}">● ${escapeHtml(rightBadge)}</div>
            <div class="split-body">${escapeHtml(rightText)}</div>
          </div>
        </div>
        ${bullets ? `<div class="mono-list">${bullets}</div>` : ''}
      </div>
    `;
  }

  // SLIDE 3: 3-Node Visual Mechanism Flowchart
  if (slideIdx === 2) {
    const steps = (slide.diagram?.steps || []).slice(0, 3);
    const nodesHtml = steps.map((st, idx) => `
      <div class="flow-node ${idx === 2 ? 'final' : ''}">
        <div class="node-orbit">
          <div class="node-core">${idx + 1}</div>
        </div>
        <div class="node-copy">
          <div class="node-label">${escapeHtml(st.label || `PHASE 0${idx + 1}`)}</div>
          <div class="node-title">${escapeHtml(st.title || '')}</div>
        </div>
      </div>
      ${idx < steps.length - 1 ? '<div class="flow-connector"></div>' : ''}
    `).join('');

    return `
      <div class="slide-stage">
        <div class="kicker-pill">${escapeHtml(slide.tag || 'THE MECHANISM')}</div>
        <h2 class="slide-title">${escapeHtml(slide.title || 'The Hidden Chain Reaction')}</h2>
        <p class="slide-sub">${escapeHtml(slide.subtitle || '')}</p>
        <div class="flow-diagram">${nodesHtml}</div>
        ${slide.takeaway?.text ? `<div class="razor-bar"><strong>${escapeHtml(slide.takeaway.label || 'Rule')}:</strong> ${escapeHtml(slide.takeaway.text)}</div>` : ''}
      </div>
    `;
  }

  // SLIDE 4: Forensic Proof Scale Bars
  if (slideIdx === 3) {
    const points = extractPoints(slide).slice(0, 3);
    const widths = [92, 68, 46];
    const proofCards = points.map((pt, idx) => `
      <div class="proof-card">
        <div class="proof-top">
          <span class="proof-idx">SIGNAL 0${idx + 1}</span>
          <div class="proof-bar-track"><div class="proof-bar-fill" style="width:${widths[idx]}%; background:${idx === 0 ? accent : '#FFFFFF'}"></div></div>
        </div>
        <div class="proof-text">${escapeHtml(stripTags(pt))}</div>
      </div>
    `).join('');

    return `
      <div class="slide-stage">
        <div class="kicker-pill">${escapeHtml(slide.tag || 'FORENSIC PROOF')}</div>
        <h2 class="slide-title">${escapeHtml(slide.title || 'Where Else This Plays Out')}</h2>
        <p class="slide-sub">${escapeHtml(slide.subtitle || '')}</p>
        <div class="proof-stack">${proofCards}</div>
      </div>
    `;
  }

  // SLIDE 5: Gallery Minimalist Razor & Horizon Orb
  const slide5Points = extractPoints(slide);
  const razor = slide.takeaway?.text || slide.shockwave || slide.razor || stripTags(slide5Points[0]) || slide.subtitle || 'Follow the hidden incentives.';
  const pts = slide5Points.slice(0, 3).map(pt => `
    <div class="closing-point"><span>—</span> ${escapeHtml(stripTags(pt))}</div>
  `).join('');

  return `
    <div class="closing-stage">
      <div class="kicker-pill">${escapeHtml(slide.tag || 'THE MENTAL RAZOR')}</div>
      <h2 class="closing-quote">“${escapeHtml(razor)}”</h2>
      <svg viewBox="0 0 600 90" style="width:460px;height:70px;margin:10px auto;">
        <line x1="40" y1="45" x2="560" y2="45" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
        <circle cx="300" cy="45" r="24" fill="none" stroke="${accent}" stroke-width="2"/>
        <circle cx="300" cy="45" r="8" fill="${accent}"/>
      </svg>
      <div class="closing-points">${pts}</div>
      <div class="closing-cta">SAVE THIS FRAME  •  FOLLOW ${escapeHtml(carouselData.handle || '@systems.thinking.lab').toUpperCase()}</div>
    </div>
  `;
}

function renderSlideHtml({ slideIdx, totalSlides, slide, carouselData, archetype, theme, themeName, labels }) {
  const gridCss = theme.gridStyle === 'dots'
    ? `background-image: radial-gradient(rgba(255,255,255,0.06) 1.2px, transparent 1.2px); background-size: 40px 40px;`
    : theme.gridStyle === 'lines'
      ? `background-image: linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px); background-size: 64px 64px;`
      : `background-image: radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px); background-size: 56px 56px;`;

  const progressPct = Math.round(((slideIdx + 1) / totalSlides) * 100);
  const bodyHtml = buildSlideBodyHtml(slideIdx, slide, carouselData, archetype, theme, labels);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,700;1,6..72,500&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; -webkit-font-smoothing: antialiased; }
  body {
    width: 1080px;
    height: 1350px;
    background: ${theme.bg};
    color: ${theme.textMain};
    font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif;
    position: relative;
    overflow: hidden;
  }
  .bg-grid {
    position: absolute;
    inset: 0;
    ${gridCss}
    pointer-events: none;
  }
  .ambient-halo {
    position: absolute;
    width: 820px;
    height: 820px;
    top: -260px;
    left: 50%;
    transform: translateX(-50%);
    border-radius: 50%;
    background: ${theme.glowTop};
    filter: blur(150px);
    pointer-events: none;
  }
  .shell {
    position: relative;
    z-index: 2;
    width: 100%;
    height: 100%;
    padding: 58px 74px 52px 74px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .top-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .handle-tag {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 3px;
    color: rgba(255,255,255,0.55);
    text-transform: uppercase;
  }
  .page-num {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 2px;
    color: ${theme.accent};
  }
  .progress-line {
    width: 100%;
    height: 2px;
    background: rgba(255,255,255,0.1);
    margin-top: 18px;
  }
  .progress-fill {
    height: 100%;
    width: ${progressPct}%;
    background: ${theme.accent};
    box-shadow: 0 0 12px ${theme.accent};
  }
  .main-area {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 20px 0;
  }
  .kicker-pill {
    display: inline-flex;
    align-self: flex-start;
    padding: 8px 18px;
    border-radius: 999px;
    border: 1px solid ${theme.border};
    background: ${theme.accentSoft};
    color: ${theme.accent};
    font-size: 14px;
    font-weight: 800;
    letter-spacing: 2.2px;
    text-transform: uppercase;
    margin-bottom: 22px;
  }
  .cover-stage, .slide-stage, .closing-stage {
    display: flex;
    flex-direction: column;
  }
  .hero-title {
    font-family: ${theme.fontDisplay};
    font-size: ${themeName === 'architect_mono' ? '68px' : '60px'};
    font-weight: 800;
    line-height: 1.08;
    letter-spacing: -1.5px;
    margin-bottom: 18px;
  }
  .hero-title .hl {
    color: ${theme.accent};
    ${themeName === 'architect_mono' ? 'font-style: italic; font-weight: 600;' : ''}
  }
  .hero-sub {
    font-size: 26px;
    line-height: 1.4;
    color: ${theme.textMuted};
    margin-bottom: 18px;
  }
  .svg-frame {
    width: 100%;
    padding: 16px 0;
  }
  .hero-svg {
    width: 100%;
    height: 410px;
    display: block;
  }
  .cover-insight {
    text-align: center;
    font-family: 'Newsreader', Georgia, serif;
    font-style: italic;
    font-size: 25px;
    color: rgba(255,255,255,0.75);
    padding-top: 8px;
  }
  .slide-title {
    font-family: ${theme.fontDisplay};
    font-size: 48px;
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -1px;
    margin-bottom: 16px;
  }
  .slide-sub {
    font-size: 24px;
    color: ${theme.textMuted};
    margin-bottom: 28px;
    line-height: 1.4;
  }
  .split-vector-card {
    display: flex;
    align-items: stretch;
    gap: 18px;
    margin: 14px 0 28px 0;
  }
  .split-col {
    flex: 1;
    background: ${theme.cardBg};
    border: 1px solid ${theme.border};
    border-radius: 22px;
    padding: 28px 26px;
  }
  .split-col.truth {
    border-color: ${theme.accent};
    box-shadow: 0 0 36px ${theme.accentSoft};
  }
  .split-arrow {
    display: flex;
    align-items: center;
    font-size: 28px;
    color: ${theme.accent};
    font-weight: 800;
  }
  .split-tag {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: ${theme.textMuted};
    margin-bottom: 14px;
  }
  .split-body {
    font-size: 24px;
    font-weight: 600;
    line-height: 1.42;
    color: #F4F4F5;
  }
  .mono-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .mono-row {
    display: flex;
    align-items: flex-start;
    gap: 18px;
    padding: 20px 24px;
    border-radius: 18px;
    background: ${theme.cardBg};
    border: 1px solid ${theme.border};
  }
  .mono-num {
    font-size: 16px;
    font-weight: 800;
    color: ${theme.accent};
    letter-spacing: 1px;
    padding-top: 4px;
  }
  .mono-text {
    font-size: 23px;
    line-height: 1.42;
    color: #E4E4E7;
  }
  .flow-diagram {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    margin: 8px 0 24px 0;
  }
  .flow-node {
    display: flex;
    align-items: center;
    gap: 24px;
    padding: 24px 28px;
    border-radius: 22px;
    background: ${theme.cardBg};
    border: 1px solid ${theme.border};
  }
  .flow-node.final {
    border-color: ${theme.accent};
    background: ${theme.accentSoft};
  }
  .node-orbit {
    width: 58px;
    height: 58px;
    border-radius: 50%;
    border: 1.5px solid ${theme.accent};
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .node-core {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: ${theme.accent};
    color: #050505;
    font-size: 20px;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .node-label {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: ${theme.accent};
    margin-bottom: 6px;
  }
  .node-title {
    font-size: 25px;
    font-weight: 700;
    line-height: 1.32;
    color: #FFFFFF;
  }
  .flow-connector {
    width: 2px;
    height: 28px;
    background: linear-gradient(to bottom, ${theme.accent}, rgba(255,255,255,0.2));
    margin-left: 56px;
  }
  .razor-bar {
    padding: 20px 26px;
    border-radius: 16px;
    border-left: 4px solid ${theme.accent};
    background: ${theme.cardBg};
    font-size: 22px;
    line-height: 1.4;
    color: #E4E4E7;
  }
  .proof-stack {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .proof-card {
    background: ${theme.cardBg};
    border: 1px solid ${theme.border};
    border-radius: 20px;
    padding: 26px 28px;
  }
  .proof-top {
    display: flex;
    align-items: center;
    gap: 18px;
    margin-bottom: 14px;
  }
  .proof-idx {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 2px;
    color: ${theme.accent};
    flex-shrink: 0;
  }
  .proof-bar-track {
    flex: 1;
    height: 6px;
    border-radius: 999px;
    background: rgba(255,255,255,0.09);
    overflow: hidden;
  }
  .proof-bar-fill {
    height: 100%;
    border-radius: 999px;
  }
  .proof-text {
    font-size: 24px;
    line-height: 1.42;
    color: #F4F4F5;
    font-weight: 500;
  }
  .closing-stage {
    align-items: center;
    text-align: center;
  }
  .closing-stage .kicker-pill {
    align-self: center;
  }
  .closing-quote {
    font-family: ${theme.fontDisplay};
    font-size: 52px;
    font-weight: 700;
    line-height: 1.2;
    max-width: 840px;
    margin: 18px auto 12px auto;
  }
  .closing-points {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin: 18px 0 32px 0;
    text-align: left;
  }
  .closing-point {
    background: ${theme.cardBg};
    border: 1px solid ${theme.border};
    border-radius: 16px;
    padding: 18px 24px;
    font-size: 22px;
    line-height: 1.4;
    color: #E4E4E7;
  }
  .closing-point span { color: ${theme.accent}; font-weight: 800; margin-right: 8px; }
  .closing-cta {
    padding: 18px 34px;
    border-radius: 999px;
    border: 1px solid ${theme.accent};
    background: ${theme.accentSoft};
    color: #FFFFFF;
    font-size: 17px;
    font-weight: 800;
    letter-spacing: 2px;
  }
  .footer-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid rgba(255,255,255,0.08);
    padding-top: 20px;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 1.5px;
    color: rgba(255,255,255,0.42);
    text-transform: uppercase;
  }
</style>
</head>
<body>
  <div class="bg-grid"></div>
  <div class="ambient-halo"></div>
  <div class="shell">
    <div>
      <div class="top-bar">
        <span class="handle-tag">${escapeHtml(carouselData.handle || '@systems.thinking.lab')}</span>
        <span class="page-num">0${slideIdx + 1} / 0${totalSlides}</span>
      </div>
      <div class="progress-line"><div class="progress-fill"></div></div>
    </div>
    <div class="main-area">${bodyHtml}</div>
    <div class="footer-bar">
      <span>${escapeHtml(carouselData.topic || 'SYSTEMS STUDY')}</span>
      <span>${slideIdx < totalSlides - 1 ? 'SWIPE ➔' : 'SAVE FOR LATER'}</span>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Renders a 5-slide Dan Koe-inspired dark vector carousel (1080x1350 @ 2x DPI).
 * Supports themeName: 'obsidian_amber' | 'architect_mono' | 'forensic_signal'.
 */
export async function renderDanKoeCarousel(carouselData, outputDir, themeName = null) {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const catBlob = String(carouselData.category || '').toLowerCase();
  const archetype = pickVisualArchetype(carouselData);
  const labels = extractLabels(carouselData);
  const chosenThemeName = themeName || (
    (archetype === 'chokepoint_network' || archetype === 'iceberg_split' || archetype === 'money_split_bar' || catBlob.includes('chokepoint') || catBlob.includes('scandal')) ? 'forensic_signal'
      : (archetype === 'pyramid_funnel' || archetype === 'growth_crash_curve') ? 'architect_mono'
        : 'obsidian_amber'
  );
  const theme = THEMES[chosenThemeName] || THEMES.obsidian_amber;

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const launchOptions = {
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  };
  if (fs.existsSync(chromePath)) launchOptions.executablePath = chromePath;

  const browser = await puppeteer.launch(launchOptions);
  const generatedFiles = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1350, deviceScaleFactor: 2 });

    const slides = carouselData.slides || [];
    for (let i = 0; i < slides.length; i++) {
      const html = renderSlideHtml({
        slideIdx: i,
        totalSlides: slides.length,
        slide: slides[i],
        carouselData,
        archetype,
        theme,
        themeName: chosenThemeName,
        labels
      });

      await page.setContent(html, { waitUntil: 'domcontentloaded' });
      await Promise.race([
        page.evaluate(() => document.fonts?.ready),
        new Promise(r => setTimeout(r, 1500))
      ]);
      const outFile = path.join(outputDir, `slide_${i + 1}.png`);
      await page.screenshot({ path: outFile, type: 'png' });
      generatedFiles.push(outFile);
      console.log(`🎨 [DanKoeCarousel:${chosenThemeName}] Rendered ${outFile}`);
    }
  } finally {
    await browser.close();
  }

  if (carouselData.caption) {
    fs.writeFileSync(path.join(outputDir, 'caption.txt'), carouselData.caption, 'utf8');
  }

  return generatedFiles;
}
