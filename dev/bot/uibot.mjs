import { Bot } from './bot.mjs';
// the same player, but on the real page: her taps show on the button and the words
export function uiBot(o = {}) { const m = dev.g.m, d = m.down.bind(m); m.down = (s, w) => { dev.touch.press(typeof w === 'string' ? w : null); d(s, w); }; return new Bot(m, o); }
