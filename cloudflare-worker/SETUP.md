# 24/7 Free Cloud Telegram Setup (No Laptop Needed)

This connects your Telegram bot (`@Agsoft123_bot`) directly to **GitHub Actions** via a free **Cloudflare Worker**, so tapping **`Publish Reel`**, **`/reel`**, **`/radar`**, or **`/autopilot`** works 24/7 even when Windows and Antigravity are shut off.

---

## Step 1: Create a GitHub Token (1 minute)
1. Open **GitHub → Settings → Developer Settings → Personal Access Tokens → Fine-grained tokens**.
2. Click **Generate new token**.
3. Repository access: **Only select repositories** → `aman078/instagram-systems-automation-`.
4. Permissions → Repository permissions → **Actions**: **Read and write**.
5. Copy the generated token (`github_pat_...`).

---

## Step 2: Create the Free Cloudflare Worker (1 minute)
1. Log into [dash.cloudflare.com](https://dash.cloudflare.com) (free plan — no card required).
2. Go to **Workers & Pages → Create → Create Worker**.
3. Name it `ag-telegram-bridge` and click **Deploy**.
4. Click **Edit Code**, delete the default snippet, paste the full contents of [`worker.js`](./worker.js), and click **Deploy**.

---

## Step 3: Add 4 Secrets in Worker Settings (30 seconds)
Inside your Worker → **Settings → Variables and Secrets**, add:
- `TELEGRAM_BOT_TOKEN` = *(same value from your `.env`)*
- `TELEGRAM_CHAT_ID` = *(same value from your `.env`)*
- `GITHUB_TOKEN` = *(the `github_pat_...` token from Step 1)*
- `GITHUB_REPO` = `aman078/instagram-systems-automation-`
- *(Optional)* `WEBHOOK_SECRET` = any random passphrase string

Click **Save and Deploy**, then copy your Worker URL (`https://ag-telegram-bridge.<your-subdomain>.workers.dev`).

---

## Step 4: Connect Telegram to Your Worker (10 seconds)
Open this URL once in any browser (or run via PowerShell), replacing `<BOT_TOKEN>` and `<WORKER_URL>`:

```text
https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=<WORKER_URL>
```

*(If you added `WEBHOOK_SECRET`, append `&secret_token=<YOUR_SECRET>`.)*

You should see: `{"ok":true,"result":true,"description":"Webhook was set"}`.

---

## Done!
From this moment on:
- You do **NOT** need Antigravity or your laptop running to publish or run commands from Telegram.
- Once the webhook is set, local polling (`node src/bot_listener.js`) is no longer needed.
