/**
 * 24/7 Zero-Cost Cloudflare Worker: Telegram Webhook -> GitHub Actions Bridge
 *
 * Lets Aman tap "Publish Reel", "Post Carousel", "/reel", "/radar", "/threads",
 * or "/autopilot" on Telegram ANYTIME—even when his Windows laptop & Antigravity
 * are completely turned off.
 *
 * Required Cloudflare Worker Secrets / Environment Variables:
 *   - TELEGRAM_BOT_TOKEN   : Bot token from @BotFather
 *   - TELEGRAM_CHAT_ID     : Allowed chat ID (only you can trigger actions!)
 *   - GITHUB_TOKEN         : Fine-grained GitHub PAT with `actions: write` on repo
 *   - GITHUB_REPO          : e.g. "aman078/instagram-systems-automation-"
 *   - WORKFLOW_FILE        : Optional, defaults to "telegram_action.yml"
 *   - WEBHOOK_SECRET       : Optional secret verified against X-Telegram-Bot-Api-Secret-Token
 */

function parseUpdate(update) {
  if (update.callback_query) {
    const cq = update.callback_query;
    return {
      chatId: String(cq.message?.chat?.id || cq.from?.id || ''),
      callbackId: cq.id,
      action: String(cq.data || '').trim()
    };
  }

  const msg = update.message;
  if (!msg?.text) return null;

  const text = msg.text.trim();
  const lower = text.toLowerCase();
  const chatId = String(msg.chat?.id || '');

  if (lower.startsWith('/autopilot')) return { chatId, action: `autopilot_command:${lower}` };
  if (lower.startsWith('/radar')) return { chatId, action: 'cmd_radar' };
  if (lower.startsWith('/threads')) return { chatId, action: 'cmd_threads' };
  if (lower.startsWith('/help') || lower.startsWith('/start')) return { chatId, action: 'cmd_help' };
  if (lower.startsWith('/news')) return { chatId, action: 'cmd_news' };
  if (lower.startsWith('/filter')) {
    const payload = text.replace(/^\/filter\s*/i, '').trim().slice(0, 600);
    return { chatId, action: payload ? `cmd_filter:${payload}` : 'cmd_rf' };
  }
  if (lower.startsWith('/rf')) return { chatId, action: 'cmd_rf' };
  if (lower.startsWith('/reel')) return { chatId, action: 'cmd_reel' };
  if (lower.startsWith('/generate')) return { chatId, action: 'cmd_generate' };

  return null;
}

async function tgCall(env, method, body) {
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

async function dispatchWorkflow(env, action) {
  const repo = env.GITHUB_REPO || 'aman078/instagram-systems-automation-';
  const workflowFile = env.WORKFLOW_FILE || 'telegram_action.yml';
  const url = `https://api.github.com/repos/${repo}/actions/workflows/${workflowFile}/dispatches`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.GITHUB_TOKEN}`,
      'Accept': 'application/vnd.github+json',
      'User-Agent': 'agsoft-telegram-bridge/1.0',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      ref: 'main',
      inputs: { action }
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub dispatch failed (${res.status}): ${errText.slice(0, 200)}`);
  }
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'GET') {
      return new Response('AG Telegram Cloud Bridge is running 24/7.', { status: 200 });
    }

    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    // Optional webhook secret header verification
    if (env.WEBHOOK_SECRET) {
      const incoming = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
      if (incoming !== env.WEBHOOK_SECRET) {
        return new Response('Unauthorized', { status: 401 });
      }
    }

    let update;
    try {
      update = await request.json();
    } catch {
      return new Response('Bad Request', { status: 400 });
    }

    const parsed = parseUpdate(update);
    if (!parsed || !parsed.action) {
      return new Response('OK', { status: 200 });
    }

    // Lock access strictly to Aman's chat ID
    if (env.TELEGRAM_CHAT_ID && parsed.chatId !== String(env.TELEGRAM_CHAT_ID)) {
      return new Response('OK', { status: 200 });
    }

    const handleWork = async () => {
      // Acknowledge button tap immediately so Telegram clears loading spinner
      if (parsed.callbackId) {
        await tgCall(env, 'answerCallbackQuery', {
          callback_query_id: parsed.callbackId,
          text: 'Running in cloud...'
        });
      }

      // Instant commands requiring zero GitHub Actions startup time
      if (parsed.action === 'cmd_help') {
        await tgCall(env, 'sendMessage', {
          chat_id: parsed.chatId,
          parse_mode: 'HTML',
          text:
            '🤖 <b>@systems.thinking.lab Cloud Control (24/7)</b>\n\n' +
            '🎬 <b>/reel</b> — Generate fresh Path-A Option-B Reel\n' +
            '🧪 <b>/rf</b> — Generate random Reality Filter Reel (named 60/40 Global/India)\n' +
            '🔍 <b>/filter &lt;quote&gt;</b> — Dissect any quote/claim into 5 parts\n' +
            '📡 <b>/radar</b> — Get 3 verified Path-A comments\n' +
            '🧵 <b>/threads</b> — Get 3-part Threads pack\n' +
            '⚙️ <b>/autopilot</b> — Toggle auto-publishing ON/OFF\n' +
            '❓ <b>/help</b> — Show this menu\n\n' +
            '<i>Runs on GitHub Cloud — works even when your laptop is OFF.</i>'
        });
        return;
      }

      if (parsed.action === 'discard') {
        await tgCall(env, 'sendMessage', {
          chat_id: parsed.chatId,
          text: '🗑️ Draft discarded. No action taken.'
        });
        return;
      }

      try {
        await dispatchWorkflow(env, parsed.action);
        await tgCall(env, 'sendMessage', {
          chat_id: parsed.chatId,
          text: `☁️ Triggered in GitHub Cloud (${parsed.action}) — no laptop needed. Give it ~1-2 min to complete!`
        });
      } catch (err) {
        await tgCall(env, 'sendMessage', {
          chat_id: parsed.chatId,
          text: `⚠️ Cloud bridge error: ${err.message}`
        });
      }
    };

    ctx.waitUntil(handleWork());
    return new Response('OK', { status: 200 });
  }
};
