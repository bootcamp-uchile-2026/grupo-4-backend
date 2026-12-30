import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const challengeDir = '/var/www/certbot/.well-known/acme-challenge';
const challengeRoute = /^\/\.well-known\/acme-challenge\/([A-Za-z0-9_-]+)$/;

createServer(async (req, res) => {
  const match = challengeRoute.exec(req.url ?? '');

  if (req.method !== 'GET' || !match) {
    res.writeHead(404).end();
    return;
  }

  try {
    const content = await readFile(join(challengeDir, match[1]));
    res.writeHead(200, { 'Content-Type': 'text/plain' }).end(content);
  } catch {
    res.writeHead(404).end();
  }
}).listen(8080, '0.0.0.0');