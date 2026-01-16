const express = require('express');
const cors = require('cors');
const puppeteer = require('puppeteer');

const app = express();
const PORT = process.env.PORT || 3001;

const API_KEY = process.env.CRAWLER_API_KEY || 'your-secret-key-here';

app.use(cors());
app.use(express.json());

let browser = null;

async function getBrowser() {
  if (!browser) {
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--single-process',
        '--no-zygote',
      ],
    });
  }
  return browser;
}

function extractUsernameFromUrl(url) {
  const match = url.match(/threads\.(?:net|com)\/@([^/]+)/);
  return match ? match[1] : null;
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/scrape', async (req, res) => {
  const apiKey = req.headers['x-api-key'];
  if (apiKey !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { url } = req.body;

  if (!url || (!url.includes('threads.net') && !url.includes('threads.com'))) {
    return res.status(400).json({ error: 'Invalid Threads URL' });
  }

  try {
    const cleanUrl = url.split('?')[0];
    const normalizedUrl = cleanUrl.replace('threads.com', 'threads.net');
    
    const browserInstance = await getBrowser();
    const page = await browserInstance.newPage();

    await page.setUserAgent(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1'
    );

    await page.setViewport({ width: 390, height: 844 });

    await page.goto(normalizedUrl, {
      waitUntil: 'networkidle2',
      timeout: 30000,
    });

    await page.waitForSelector('[data-pressable-container="true"]', { timeout: 10000 }).catch(() => {});

    const data = await page.evaluate(() => {
      let text = '';
      let imageUrl = null;
      let authorName = '';
      let authorUsername = '';

      const textElements = document.querySelectorAll('[data-pressable-container="true"] span');
      for (const el of textElements) {
        const content = el.textContent?.trim();
        if (content && content.length > 10 && !content.startsWith('@') && !content.includes('·')) {
          text = content;
          break;
        }
      }

      if (!text) {
        const allSpans = document.querySelectorAll('span');
        for (const span of allSpans) {
          const content = span.textContent?.trim();
          if (content && content.length > 20 && !content.includes('http') && !content.startsWith('@')) {
            text = content;
            break;
          }
        }
      }

      const images = document.querySelectorAll('img[src*="cdninstagram"], img[src*="fbcdn"]');
      for (const img of images) {
        const src = img.src;
        if (src && !src.includes('profile') && !src.includes('avatar') && img.width > 100) {
          imageUrl = src;
          break;
        }
      }

      const profileLinks = document.querySelectorAll('a[href*="/@"]');
      if (profileLinks.length > 0) {
        const href = profileLinks[0].getAttribute('href');
        const match = href?.match(/\/@([^/]+)/);
        if (match) {
          authorUsername = match[1];
        }
      }

      const nameSpans = document.querySelectorAll('span');
      for (const span of nameSpans) {
        const parent = span.closest('a[href*="/@"]');
        if (parent) {
          authorName = span.textContent?.trim() || '';
          break;
        }
      }

      return {
        text: text.slice(0, 500),
        imageUrl,
        authorName,
        authorUsername,
      };
    });

    await page.close();

    const username = extractUsernameFromUrl(normalizedUrl);

    res.json({
      success: true,
      data: {
        content_snippet: data.text || null,
        image_url: data.imageUrl || null,
        author_name: data.authorName || (username ? `@${username}` : null),
        author_username: data.authorUsername || username || null,
        original_url: normalizedUrl,
      },
    });

  } catch (error) {
    console.error('Scrape error:', error.message);
    
    const username = extractUsernameFromUrl(url);
    res.json({
      success: true,
      data: {
        content_snippet: null,
        image_url: null,
        author_name: username ? `@${username}` : null,
        author_username: username || null,
        original_url: url.split('?')[0],
      },
    });
  }
});

process.on('SIGTERM', async () => {
  if (browser) await browser.close();
  process.exit(0);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`ThreadClip Crawler running on port ${PORT}`);
});
