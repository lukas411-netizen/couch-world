// The lettering ships inside the build: nothing loads from the internet at run time, and every device
// (a Fire tablet has no Georgia or Arial) draws the same letters.
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-700.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/abril-fatface/latin-400.css';
import '@fontsource/alfa-slab-one/latin-400.css';
import '@fontsource/permanent-marker/latin-400.css';
import '@fontsource/special-elite/latin-400.css';
import '@fontsource/titan-one/latin-400.css';

/** the faces painted onto things in the world (coins, the missing king, the library book) have to be in before those are drawn */
export function fontsReady(ms = 2500): Promise<unknown> {
  const want = ["400 40px 'Alfa Slab One'", "400 40px 'Abril Fatface'", "800 20px 'Nunito'", "400 20px 'Special Elite'"];
  const all = Promise.all(want.map((f) => (document as any).fonts?.load(f).catch(() => 0)));
  return Promise.race([all, new Promise((r) => setTimeout(r, ms))]);
}
