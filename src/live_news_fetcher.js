/**
 * Zero-cost live trending news fetcher using public Google News RSS (US + India, Business, Tech, Entertainment)
 * plus targeted 72-hour brand/concert/celebrity search queries and Hacker News.
 */

function decodeEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseGoogleRssItems(xmlText, categoryTag, limit = 10) {
  const items = [];
  const itemMatches = xmlText.match(/<item>[\s\S]*?<\/item>/gi) || [];

  for (const raw of itemMatches) {
    if (items.length >= limit) break;
    const titleMatch = raw.match(/<title>([\s\S]*?)<\/title>/i);
    const pubMatch = raw.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const sourceMatch = raw.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
    const descMatch = raw.match(/<description>([\s\S]*?)<\/description>/i);

    if (!titleMatch) continue;
    let title = decodeEntities(titleMatch[1]);
    const source = sourceMatch ? decodeEntities(sourceMatch[1]) : categoryTag;
    title = title.replace(/\s+-\s+[^-]{2,45}$/, '').trim();
    const pubDate = pubMatch ? pubMatch[1].trim() : '';

    let summary = descMatch ? decodeEntities(descMatch[1]) : '';
    if (summary.toLowerCase().startsWith(title.toLowerCase().slice(0, 24))) {
      summary = '';
    }
    summary = summary.slice(0, 180);

    if (pubDate) {
      const ageMs = Date.now() - new Date(pubDate).getTime();
      if (!isNaN(ageMs) && ageMs > 72 * 3600 * 1000) continue;
    }

    if (title.length > 20) {
      items.push({ title, summary, source, categoryTag, pubDate });
    }
  }
  return items;
}

async function fetchWithTimeout(url, timeoutMs = 6500) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SystemsThinkingLab/1.0)' },
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

/**
 * Fetches 30-45 fresh real-world trending headlines (named celebrities, concerts, brands, tech, AI)
 * from the past 48-72 hours, deduplicated against news_history.json.
 */
export async function fetchLiveTrendingHeadlines(history = []) {
  const feeds = [
    {
      name: 'India Entertainment & Pop',
      type: 'rss',
      url: 'https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=en-IN&gl=IN&ceid=IN:en'
    },
    {
      name: 'Global Entertainment & Pop',
      type: 'rss',
      url: 'https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=en-US&gl=US&ceid=US:en'
    },
    {
      name: 'India Business & Startups',
      type: 'rss',
      url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-IN&gl=IN&ceid=IN:en'
    },
    {
      name: 'Global Business',
      type: 'rss',
      url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en'
    },
    {
      name: 'Tech & Apps',
      type: 'rss',
      url: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-IN&gl=IN&ceid=IN:en'
    },
    {
      name: 'Concerts & Brand Launches',
      type: 'rss',
      url: 'https://news.google.com/rss/search?q=(concert+OR+tickets+OR+%22brand+launch%22+OR+BookMyShow+OR+Zomato+OR+Zepto+OR+Netflix+OR+Apple)+when:3d&hl=en-IN&gl=IN&ceid=IN:en'
    },
    {
      name: 'Hacker News',
      type: 'hn',
      url: 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=10'
    }
  ];

  const settled = await Promise.allSettled(
    feeds.map(async feed => {
      const res = await fetchWithTimeout(feed.url, 6500);
      if (feed.type === 'hn') {
        const json = await res.json();
        return (json.hits || [])
          .filter(h => h.title && h.title.length > 18)
          .slice(0, 6)
          .map(h => ({
            title: decodeEntities(h.title),
            summary: '',
            source: 'Hacker News',
            categoryTag: 'Tech',
            pubDate: h.created_at || ''
          }));
      }
      const xml = await res.text();
      return parseGoogleRssItems(xml, feed.name, 8);
    })
  );

  const combined = [];
  for (const r of settled) {
    if (r.status === 'fulfilled' && Array.isArray(r.value)) {
      combined.push(...r.value);
    }
  }

  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
  const historyNorms = history.map(norm);
  const seen = new Set();
  const filtered = [];

  for (const item of combined) {
    const n = norm(item.title);
    const key = n.split(/\s+/).slice(0, 5).join(' ');
    if (!key || seen.has(key)) continue;

    const alreadyUsed = historyNorms.some(h => {
      const wordsA = new Set(n.split(/\s+/).filter(w => w.length > 3));
      const wordsB = new Set(h.split(/\s+/).filter(w => w.length > 3));
      let overlap = 0;
      for (const w of wordsA) if (wordsB.has(w)) overlap++;
      return overlap >= 3;
    });
    if (alreadyUsed) continue;

    seen.add(key);
    filtered.push(item);
  }

  return filtered.slice(0, 36);
}
