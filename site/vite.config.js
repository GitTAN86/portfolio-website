import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { LANGS, contentFor } from './src/lang/index.js';
import { page } from './src/page.js';

const others = Object.keys(LANGS).filter((l) => l !== 'en');
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 600, rollupOptions: { input: ['index.html', 'admin/index.html'] } }, // three.js, loaded after the first paint
  plugins: [{ name: 'page', transformIndexHtml: { order: 'pre', handler: (html) => (html.includes('<!--body-->') ? page(html, contentFor('en')) : html) },
    // The same page in the other languages: /de/, /es/, /ms/, /fa/.
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const lang = others.find((l) => req.url.split('?')[0] === `/${l}/`);
        if (!lang) return next();
        try { res.setHeader('Content-Type', 'text/html'); res.end(page(await server.transformIndexHtml('/index.html', readFileSync('index.html', 'utf8')), contentFor(lang))); } catch (e) { next(e); }
      });
    },
    generateBundle: { order: 'post', handler(_, files) {
      for (const lang of others) this.emitFile({ type: 'asset', fileName: `${lang}/index.html`, source: page(files['index.html'].source, contentFor(lang)) });
      // Keep the design stamp at the top of the built stylesheet.
      const stamp = readFileSync('src/style.css', 'utf8').split('@import')[0]; for (const f of Object.values(files)) if (f.fileName.endsWith('.css')) f.source = stamp + f.source;
    } } }],
});
