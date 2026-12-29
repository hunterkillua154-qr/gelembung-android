import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AndroidProjectFile {
  path: string;
  content: string;
}

function collectAndroidFiles(rootDir: string, baseDir: string = rootDir): AndroidProjectFile[] {
  if (!fs.existsSync(rootDir)) return [];
  const entries = fs.readdirSync(rootDir, { withFileTypes: true });
  const results: AndroidProjectFile[] = [];

  for (const entry of entries) {
    const fullPath = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'build' || entry.name === '.gradle' || entry.name === '.idea') continue;
      results.push(...collectAndroidFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      results.push({
        path: relPath,
        content: fs.readFileSync(fullPath, 'utf-8'),
      });
    }
  }

  return results.sort((a, b) => a.path.localeCompare(b.path));
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'Arthaku Android Companion' });
  });

  app.get('/api/arthaku-files', (_req, res) => {
    const androidRoot = path.resolve(__dirname, 'arthaku-android');
    const files = collectAndroidFiles(androidRoot);
    res.json({
      stage: 5,
      projectDir: 'arthaku-android',
      fileCount: files.length,
      files,
    });
  });

  app.get('/api/market-prices', async (_req, res) => {
    const fetchJson = async (url: string) => {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Arthaku-Preview/1.0' },
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json() as Promise<Record<string, unknown>>;
    };

    let btcIdr: number | null = null;
    let usdIdr: number | null = null;
    let qqqUsd: number | null = null;

    await Promise.all([
      (async () => {
        try {
          const indodax = await fetchJson('https://indodax.com/api/ticker/btcidr') as {
            ticker?: { last?: string };
          };
          const val = Number(indodax?.ticker?.last);
          if (Number.isFinite(val) && val > 0) btcIdr = val;
        } catch {
          try {
            const cg = await fetchJson('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=idr') as {
              bitcoin?: { idr?: number };
            };
            const val = Number(cg?.bitcoin?.idr);
            if (Number.isFinite(val) && val > 0) btcIdr = val;
          } catch {
            // fallback null
          }
        }
      })(),
      (async () => {
        try {
          const fx = await fetchJson('https://open.er-api.com/v6/latest/USD') as {
            rates?: { IDR?: number };
          };
          const val = Number(fx?.rates?.IDR);
          if (Number.isFinite(val) && val > 0) usdIdr = val;
        } catch {
          // fallback null
        }
      })(),
      (async () => {
        try {
          const yahoo = await fetchJson('https://query1.finance.yahoo.com/v8/finance/chart/QQQ?interval=1d&range=1d') as {
            chart?: { result?: Array<{ meta?: { regularMarketPrice?: number } }> };
          };
          const val = Number(yahoo?.chart?.result?.[0]?.meta?.regularMarketPrice);
          if (Number.isFinite(val) && val > 0) qqqUsd = val;
        } catch {
          // fallback null
        }
      })(),
    ]);

    const qqqIdr = usdIdr && qqqUsd ? Math.round(qqqUsd * usdIdr) : null;
    res.json({
      ok: Boolean(btcIdr || qqqIdr),
      btcIdr: btcIdr ? Math.round(btcIdr) : null,
      qqqIdr,
      usdIdr,
      fetchedAt: Date.now(),
    });
  });

  const server = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Arthaku companion server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
