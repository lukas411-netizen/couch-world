// STORY MODE ("Don't Tell Your Mother"): which walk-around stop to open. story.html = the house, story.html?at=gas = the gas station.
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import '@fontsource/alfa-slab-one/latin-400.css';
import { boot, Q } from './engine';

void (['gas', 'town'].includes(Q.get('at') || '') ? import('./stop-gas').then((m) => boot(m.GAS, m.gas)) : import('./stop-house').then((m) => boot(m.HOUSE, m.house)));
