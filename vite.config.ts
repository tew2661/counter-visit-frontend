import { defineConfig, loadEnv, type Connect } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';

// The production ingress replaces the same trusted marker on every HTML response.
function htmlPolicy(origin: URL, api: URL, previewRoot?: string): Connect.NextHandleFunction {
  return (req, res, next) => {
    if (req.headers.host !== origin.host) {
      res.statusCode = 403;
      res.end();
      return;
    }
    const path = req.url?.split('?')[0] ?? '/';
    if (previewRoot && /^\/web[123]$/.test(path)) {
      res.writeHead(308, { Location: path + '/' });
      res.end();
      return;
    }
    if (
      !/(?:\/|\.html)$/.test(req.url?.split('?')[0] ?? '') &&
      !req.headers.accept?.includes('text/html')
    )
      return next();
    delete req.headers['if-none-match'];
    delete req.headers['if-modified-since'];
    const nonce = randomBytes(24).toString('base64');
    const ws = origin.protocol === 'https:' ? 'wss' : 'ws';
    const end = res.end.bind(res);
    res.end = ((chunk: Buffer | string, ...args: []) => {
      if (
        chunk &&
        res.getHeader('Content-Type')?.toString().includes('text/html') &&
        !res.headersSent
      ) {
        chunk = Buffer.from(chunk.toString().replaceAll('__NONCE__', nonce));
        res.removeHeader('ETag');
        res.setHeader('Content-Length', chunk.length);
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader(
          'Content-Security-Policy',
          [
            "default-src 'self'",
            "object-src 'none'",
            "base-uri 'none'",
            "frame-ancestors 'none'",
            "form-action 'self'",
            "script-src 'nonce-" + nonce + "' 'strict-dynamic'",
            "style-src 'self' 'nonce-" + nonce + "'",
            "img-src 'self' data:",
            "connect-src 'self' " + api.origin + ' ' + ws + '://' + origin.host,
          ].join('; '),
        );
      }
      return end(chunk, ...args);
    }) as typeof res.end;
    if (!previewRoot) return next();
    // Vite preview normally pipes HTML without calling end(body). Serve only the four built documents.
    const route = /^\/(?:(web[123])\/)?(?:index\.html)?$/.exec(path);
    if (!route) {
      res.statusCode = 404;
      res.end();
      return;
    }
    readFile(resolve(previewRoot, route[1] ?? '.', 'index.html'), 'utf8')
      .then((html) => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(html);
      })
      .catch(next);
  };
}
export default defineConfig(({ mode }) => {
  if (mode === 'test')
    return {
      define: {
        'import.meta.env.VITE_API_URL': JSON.stringify('https://test.invalid/api'),
        'import.meta.env.VITE_APP_TIMEZONE': JSON.stringify('Asia/Bangkok'),
      },
    };
  const env = loadEnv(mode, process.cwd());
  const origin = new URL(env.VITE_PUBLIC_ORIGIN),
    api = new URL(env.VITE_API_URL);
  if (
    !['https', 'http'].includes(env.VITE_APP_PROTOCOL) ||
    [origin, api].some(
      (url) =>
        url.protocol !== env.VITE_APP_PROTOCOL + ':' ||
        url.username ||
        url.password ||
        url.hostname.includes('*'),
    ) ||
    api.origin + '/api' !== env.VITE_API_URL ||
    origin.origin !== env.VITE_PUBLIC_ORIGIN ||
    env.VITE_APP_TIMEZONE !== 'Asia/Bangkok'
  )
    throw new Error('Invalid public origin, protocol, API URL or time zone');
  const host = {
    host: origin.hostname,
    port: Number(origin.port || 5173),
    strictPort: true,
    allowedHosts: [origin.hostname],
  };
  return {
    server: host,
    preview: host,
    html: { cspNonce: '__NONCE__' },
    plugins: [
      react(),
      tailwind(),
      {
        name: 'visitly-csp',
        enforce: 'pre',
        // The backend and date controls operate in one explicit time zone. Bundle its full historical transitions only.
        transform(code, id) {
          if (!id.endsWith('/moment-timezone/data/packed/latest.json')) return;
          const data = JSON.parse(code);
          const zones = data.zones.filter((zone: string) =>
            zone.startsWith(env.VITE_APP_TIMEZONE + '|'),
          );
          if (!zones.length) throw new Error('Configured time zone absent from Moment');
          return JSON.stringify({ version: data.version, zones, links: [], countries: [] });
        },
        configureServer(s) {
          s.middlewares.use(htmlPolicy(origin, api));
        },
        configurePreviewServer(s) {
          s.middlewares.use(htmlPolicy(origin, api, resolve(s.config.root, s.config.build.outDir)));
        },
      },
    ],
    build: {
      rolldownOptions: {
        input: ['index.html', 'web1/index.html', 'web2/index.html', 'web3/index.html'].map((p) =>
          resolve(p),
        ),
      },
    },
  };
});
