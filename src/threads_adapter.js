import fs from 'fs';
import path from 'path';

/**
 * Converts a generated Instagram carousel/reel concept into a viral Threads 3-part thread pack
 * (inspired by omnichannel adaptation in sunmughan/meta-automation).
 */
export function buildThreadsPack(carouselData) {
  const s1 = carouselData.slides?.[0] || {};
  const s3 = carouselData.slides?.[2] || carouselData.slides?.[1] || {};
  const s5 = carouselData.slides?.[carouselData.slides.length - 1] || {};
  const se = s1.selfExplainer || s1.chokepointCard || {};

  const hook = s1.title || carouselData.topic || 'Hidden System Paradox';
  const myth = se.left?.text || 'Most people assume the obvious rule fixes everything.';
  const reality = se.right?.text || 'Hidden incentives silently invert the outcome.';

  const steps = (s3.diagram?.steps || [])
    .slice(0, 3)
    .map((st, idx) => `${idx + 1}. ${st.title || st.label}`)
    .join('\n');

  const razor = s5.takeaway?.text || s1.takeaway?.text || 'Follow the incentives, never the press release.';

  const post1 = `${hook}.\n\nMost people think:\n${myth}\n\nWhat actually happens:\n${reality}\n\nHere's how the game works 🧵👇`;
  const post2 = steps
    ? `The hidden chain reaction:\n\n${steps}`
    : (s3.subtitle || 'Follow the incentive trail and the outcome becomes predictable.');
  const post3 = `The Street Razor:\n"${razor}"\n\nComment SYSTEM on IG (@systems.thinking.lab) for full visual playbooks built for creators & builders.`;

  return {
    topic: carouselData.topic,
    posts: [post1, post2, post3]
  };
}

export function saveThreadsPack(carouselData, outputDir) {
  const pack = buildThreadsPack(carouselData);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  const outPath = path.join(outputDir, 'threads_pack.json');
  fs.writeFileSync(outPath, JSON.stringify(pack, null, 2), 'utf8');
  return { outPath, pack };
}

export function formatThreadsTelegramMessage(pack) {
  const escape = str => String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let msg = `🧵 <b>THREADS CROSS-POST PACK</b>\n`;
  msg += `📌 <i>${escape(pack.topic)}</i>\n`;
  msg += `<i>Tap each block to copy & paste onto Threads for extra organic reach:</i>\n\n`;
  pack.posts.forEach((p, idx) => {
    msg += `<b>Post ${idx + 1}/3:</b>\n<code>${escape(p)}</code>\n\n`;
  });
  return msg;
}
