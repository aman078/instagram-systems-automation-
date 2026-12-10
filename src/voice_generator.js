import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

/**
 * Clean narration text for Edge-TTS CLI
 */
function sanitizeSpeechText(text) {
  return String(text || '')
    .replace(/[#*`_~]/g, '')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Probe exact media duration in seconds using ffprobe
 */
export function probeAudioDuration(audioPath, fallback = 4.0) {
  try {
    const probeCmd = `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${audioPath}"`;
    const durStr = execSync(probeCmd, { stdio: 'pipe' }).toString().trim();
    const parsed = parseFloat(durStr);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  } catch (e) {}
  return fallback;
}

/**
 * Generates natural cinematic voiceover using Microsoft Edge Neural TTS.
 * Defaults to en-US-EmmaMultilingualNeural (cheerful, clear, curious conversational narrator)
 * with bright expressive pacing.
 * Completely free, zero API key required, infinite quota.
 *
 * @param {string} text The narration script to speak
 * @param {string} outputPath Destination path for the .mp3 file
 * @param {string} voice Neural voice model (default: en-US-EmmaMultilingualNeural)
 * @param {string|null} subtitlePath Optional .srt/.vtt path for timed captions
 * @param {string} rate Speech rate adjustment (default '+5%' for natural curious flow)
 * @param {string} pitch Pitch adjustment (default '+2Hz' for bright energy)
 * @returns {Promise<{ path: string, duration: number, subtitlePath: string|null }>}
 */
export async function generateVoiceover(
  text,
  outputPath,
  voice = 'en-US-EmmaMultilingualNeural',
  subtitlePath = null,
  rate = '+5%',
  pitch = '+2Hz'
) {
  const cleanText = sanitizeSpeechText(text);
  const outDir = path.dirname(outputPath);
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const escapedText = cleanText.replace(/"/g, '\\"');
  const subFlag = subtitlePath ? ` --write-subtitles "${subtitlePath}"` : '';
  const rateFlag = rate ? ` --rate=${rate}` : '';
  const pitchFlag = pitch ? ` --pitch=${pitch}` : '';

  const candidates = [
    `edge-tts --voice ${voice}${rateFlag}${pitchFlag} --text "${escapedText}" --write-media "${outputPath}"${subFlag}`,
    `python3 -m edge_tts --voice ${voice}${rateFlag}${pitchFlag} --text "${escapedText}" --write-media "${outputPath}"${subFlag}`,
    `python -m edge_tts --voice ${voice}${rateFlag}${pitchFlag} --text "${escapedText}" --write-media "${outputPath}"${subFlag}`,
    `py -m edge_tts --voice ${voice}${rateFlag}${pitchFlag} --text "${escapedText}" --write-media "${outputPath}"${subFlag}`
  ];

  console.log(`🎙️ [VoiceGenerator] Synthesizing voiceover (${voice})...`);
  let success = false;
  let lastErr = null;

  for (const cmd of candidates) {
    try {
      execSync(cmd, { stdio: 'pipe' });
      if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
        success = true;
        break;
      }
    } catch (e) {
      lastErr = e;
    }
  }

  if (!success) {
    throw new Error(`Voiceover synthesis failed across all python/edge-tts paths: ${lastErr?.message}`);
  }

  const duration = probeAudioDuration(outputPath, 5.0);
  console.log(`✅ [VoiceGenerator] Voiceover ready: ${path.basename(outputPath)} (${duration.toFixed(2)}s, ${fs.statSync(outputPath).size} bytes)`);
  return { path: outputPath, duration, subtitlePath: subtitlePath && fs.existsSync(subtitlePath) ? subtitlePath : null };
}

/**
 * Parse SRT timestamp "00:00:01,250" -> seconds
 */
function parseSrtTime(ts) {
  const m = ts.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  return parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3], 10) + parseInt(m[4], 10) / 1000;
}

/**
 * Format seconds -> ASS timestamp "0:00:01.25"
 */
function formatAssTime(sec) {
  const clamped = Math.max(0, sec);
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = Math.floor(clamped % 60);
  const cs = Math.floor((clamped - Math.floor(clamped)) * 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

/**
 * Parses an SRT file produced by edge-tts and splits long phrases into 3-4 word kinetic chunks.
 */
export function parseSrtIntoKineticCues(srtPath, timeOffset = 0, wordsPerChunk = 3) {
  if (!srtPath || !fs.existsSync(srtPath)) return [];
  const raw = fs.readFileSync(srtPath, 'utf8').replace(/\r\n/g, '\n');
  const blocks = raw.split(/\n\n+/).map(b => b.trim()).filter(Boolean);
  const cues = [];

  for (const block of blocks) {
    const lines = block.split('\n');
    const timeLineIdx = lines.findIndex(l => l.includes('-->'));
    if (timeLineIdx === -1) continue;

    const [startRaw, endRaw] = lines[timeLineIdx].split('-->').map(s => s.trim());
    const startSec = parseSrtTime(startRaw) + timeOffset;
    const endSec = parseSrtTime(endRaw) + timeOffset;
    const text = lines.slice(timeLineIdx + 1).join(' ').replace(/\s+/g, ' ').trim();
    if (!text) continue;

    const words = text.split(' ');
    if (words.length <= wordsPerChunk) {
      cues.push({ start: startSec, end: endSec, text });
    } else {
      const totalSpan = Math.max(0.4, endSec - startSec);
      const chunks = [];
      for (let i = 0; i < words.length; i += wordsPerChunk) {
        chunks.push(words.slice(i, i + wordsPerChunk).join(' '));
      }
      const totalChars = chunks.reduce((acc, c) => acc + c.length, 0) || 1;
      let cursor = startSec;
      for (const chunk of chunks) {
        const share = (chunk.length / totalChars) * totalSpan;
        const nextCursor = Math.min(endSec, cursor + Math.max(0.35, share));
        cues.push({ start: cursor, end: nextCursor, text: chunk });
        cursor = nextCursor;
      }
    }
  }

  return cues;
}

/**
 * Writes an ASS subtitle file styled specifically for 1080x1920 vertical Instagram Reels.
 */
export function writeKineticAssSubtitles(cues, assPath) {
  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,60,&H0016CCFA,&H00FFFFFF,&H00090B10,&HBB090B10,-1,0,0,0,100,100,0,0,1,6,3,2,70,70,290,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events = cues.map(c => {
    const clean = c.text.replace(/[{}]/g, '').replace(/\r?\n/g, ' ').trim().toUpperCase();
    return `Dialogue: 0,${formatAssTime(c.start)},${formatAssTime(c.end)},Default,,0,0,0,,${clean}`;
  }).join('\n');

  fs.writeFileSync(assPath, header + events + '\n', 'utf8');
  return assPath;
}
