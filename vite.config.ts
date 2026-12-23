import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'path';
import { writeFileSync, realpathSync, copyFileSync, mkdirSync, readdirSync } from 'fs';
import { execFileSync } from 'child_process';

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
            writeFileSync(resolve(__dirname, 'src/tuning.json'), JSON.stringify({ hassles: j.hassles, sounds: j.sounds, jump: j.jump, dad: j.dad ?? {} }, null, 2) + '\n');
            res.setHeader('content-type', 'application/json'); res.end('{"ok":true}');
          } catch { res.statusCode = 400; res.end('{"ok":false}'); }
        });
      });
      // Dad's own model file, rebuilt by the Studio's Dad tab. An empty body puts back the Dad the game shipped with.
      server.middlewares.use('/__studio/dad', (req, res) => {
        if (req.method !== 'POST' || req.headers['x-studio'] !== '1') { res.statusCode = 405; res.end(); return; }
        const parts: Buffer[] = []; let n = 0; req.on('data', (c: Buffer) => { parts.push(c); n += c.length; if (n > 4e7) req.destroy(); });
        req.on('end', () => {
          try {
            const buf = Buffer.concat(parts), to = resolve(__dirname, 'public/cast/dad.glb');
            if (!buf.length) copyFileSync(resolve(__dirname, 'art/family/dad-round15.glb'), to);
            else { if (buf.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a model'); writeFileSync(to, buf); }
            execFileSync(process.execPath, [resolve(__dirname, 'scripts/embed-cast.mjs')]);
            res.setHeader('content-type', 'application/json'); res.end('{"ok":true}');
          } catch { res.statusCode = 400; res.end('{"ok":false}'); }
        });
      });
      // the idea board's Send to Claude: the board as a picture, the words, and what is changed in the Studio right now, kept in ideas/
      server.middlewares.use('/__studio/idea', (req, res) => {
        if (req.method !== 'POST' || req.headers['x-studio'] !== '1') { res.statusCode = 405; res.end(); return; }
        let body = ''; req.on('data', (c) => { body += c; if (body.length > 6e7) req.destroy(); });
        req.on('end', () => {
          try {
            const j = JSON.parse(body); if (typeof j.png !== 'string' || !j.png.startsWith('data:image/png;base64,')) throw new Error('shape');
            const d = new Date(), p2 = (n: number) => String(n).padStart(2, '0'), day = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
            const root = resolve(__dirname, 'ideas'); mkdirSync(root, { recursive: true });
            const n = readdirSync(root).filter((f) => f.startsWith(day)).length + 1, name = `${day}-${n}`, dir = resolve(root, name); mkdirSync(dir);
            writeFileSync(resolve(dir, 'board.png'), Buffer.from(j.png.slice(22), 'base64'));
            writeFileSync(resolve(dir, 'idea.txt'), [String(j.text ?? ''), '', ...(Array.isArray(j.notes) ? j.notes.map((t: unknown) => '- ' + String(t)) : [])].join('\n') + '\n');
            writeFileSync(resolve(dir, 'changes.json'), JSON.stringify(j.changes ?? {}, null, 2) + '\n');
            res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ ok: true, name }));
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
        plunger: resolve(__dirname, 'plunger.html'),
        mix: resolve(__dirname, 'mix.html'),   // the Road Trip sound mix listen page (2026-12-14)
        selfie: resolve(__dirname, 'selfie.html'), // big lips bobblehead photo test (2026-12-22)
        suckers: resolve(__dirname, 'suckers.html'), // Glass Suckers jungle test (2026-12-22)
        story: resolve(__dirname, 'story.html'),     // STORY MODE walk-around stops, the house first (2026-12-23)
      },
    },
  },
});
