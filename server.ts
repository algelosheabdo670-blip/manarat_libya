import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ASSETLINKS_JSON = JSON.stringify([
  {
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: 'app.run.europe_west2.ai_raddad_ai_264397810074.twa',
      sha256_cert_fingerprints: [
        'A4:5F:6E:25:0F:FC:85:60:A0:E1:19:5A:15:48:16:EE:2A:05:9E:6D:0F:42:C7:FC:D2:7C:34:F6:9B:A7:6E:D9',
      ],
    },
  },
]);

const app = express();
app.set('trust proxy', true);

app.get('/.well-known/assetlinks.json', (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=300',
  });
  res.end(req.method === 'HEAD' ? undefined : ASSETLINKS_JSON);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { dotfiles: 'allow' }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || (isProd ? 8080 : 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Manarat Libya server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Manarat Libya server:', err);
  process.exit(1);
});
