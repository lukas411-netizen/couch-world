// round 20 tools, shared: where the pictures go (the system temp folder, so it works on Windows too) and a film-strip
// maker that needs no ImageMagick (sharp, or `montage` if sharp is not there).
const os = require('os'), path = require('path'), fs = require('fs');
exports.outDir = (name) => process.env.OUT || path.join(os.tmpdir(), 's20', name);
/** files -> one sheet, cols across, each cell w x h (the picture is fitted inside). crop = [left, top, width, height] of each picture first. */
exports.montage = async (files, out, cols, w, h, crop) => {
  let sharp; try { sharp = require('sharp'); } catch { sharp = null; }
  if (!sharp) { require('child_process').execSync(`montage ${files.join(' ')} -tile ${cols}x -geometry ${w}x${h}+2+2 -background '#222' ${out}`); return; }
  const rows = Math.ceil(files.length / cols), G = 2, bg = { r: 34, g: 34, b: 34, alpha: 1 };
  const parts = [];
  for (let i = 0; i < files.length; i++) {
    let s = sharp(files[i]); if (crop) s = s.extract({ left: crop[0], top: crop[1], width: crop[2], height: crop[3] });
    parts.push({ input: await s.resize(w, h, { fit: 'contain', background: bg }).png().toBuffer(), left: G + (i % cols) * (w + 2 * G), top: G + Math.floor(i / cols) * (h + 2 * G) });
  }
  await sharp({ create: { width: cols * (w + 2 * G), height: rows * (h + 2 * G), channels: 4, background: bg } }).composite(parts).png().toFile(out);
};
exports.frames = (dir, re) => fs.readdirSync(dir).filter((f) => re.test(f)).sort().map((f) => path.join(dir, f));
