import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'path';
import { writeFileSync, realpathSync } from 'fs';

// THE STUDIO (studio.html, only on Luke's PC with the dev server): its Save button sends the changes here and they are
// written into src/tuning.json, which the game reads. Not part of the built game.
function studioSave(): Plugin {
  return {
    name: 'studio-save', apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__studio/save', (req, res) => {
        if (req.method !== 'POST' || req.headers['x-studio'] !== '1') { res.statusCode = 405; res.end(); return; }
        let body = ''; req.on('data', (c) => { body += c; if (body.length > 2e6) req.destroy(); });
        req.on('end', () => {
          try {
            const j = JSON.parse(body); if (!j || typeof j.hassles !== 'object' || typeof j.sounds !== 'object' || typeof j.jump !== 'object') throw new Error('shape');
            writeFileSync(resolve(__dirname, 'src/tuning.json'), JSON.stringify({ hassles: j.hassles, sounds: j.sounds, jump: j.jump }, null, 2) + '\n');
            res.setHeader('content-type', 'application/json'); res.end('{"ok":true}');
          } catch { res.statusCode = 400; res.end('{"ok":false}'); }
        });
      });
    },
    // the Studio already shows the change live: no reload when the file is written
    handleHotUpdate(ctx) { if (ctx.file.replace(/\\/g, '/').endsWith('src/tuning.json')) return []; },
  };
}

export default defineConfig({
  base: './',
  plugins: [studioSave()],
  // a second working copy can share the first one's node_modules through a link: let the dev server read through it
  server: { fs: { allow: [__dirname, realpathSync(resolve(__dirname, 'node_modules'))] } },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        workshop: resolve(__dirname, 'workshop.html'),
        keira: resolve(__dirname, 'keira.html'),
      },
    },
  },
});
