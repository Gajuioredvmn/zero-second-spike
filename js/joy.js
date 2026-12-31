import { kin } from './config.js';
// What happens after a point. Every celebration, every camera move and every team scene is a card in a deck, and a card that has been played does not come back in the
// same match, whoever scored: us or them. This file holds the decks; anim.js moves the body, camera.js flies the lens, film.js deals the cards.
import { POSE } from './ways.js';

const CH = 'chest', HD = 'head', HP = 'hips', FL = 'floor', KN = 'knee';
// one arm each: [part of her own body, place x out, y up, z forward, fingers, palm, elbow, curl]
export const ARM = {
  up: [CH, .165, .455, .03, .05, 1, .05, 0, 0, 1, .9, 0, -.25, 1.35], open: [CH, .165, .450, .03, .05, 1, .05, 0, 0, 1, .9, 0, -.25, .08],
  vee: [CH, .420, .350, .03, .62, .78, .05, 0, 0, 1, .5, -.5, -.4, .10], veef: [CH, .400, .350, .05, .55, .83, .05, 0, 0, 1, .5, -.5, -.4, 1.35],
  pump: [CH, .225, .150, .170, .05, 1, .15, -.6, 0, .7, .7, -.7, -.1, 1.35], yes: [CH, .240, -.170, .100, -.10, .45, .90, -.35, .85, -.30, .35, -.35, -1, 1.4],
  wide: [CH, .545, .085, .03, 1, .08, .12, 0, .35, .94, 0, -1, -.35, .10], wing: [CH, .555, .055, -.01, 1, .02, -.02, 0, -1, .05, 0, -.2, -1, .06],
  hang: [HP, .245, -.060, .055, .05, -.98, .18, -1, 0, .15, .5, .2, -1, .42], hip: POSE.hips.a, crossA: POSE.cross.a, crossB: POSE.cross.b, nape: POSE.head.a, behind: POSE.back.a,
  salute: [HD, .182, .096, .090, -.78, .36, .34, -.15, -.62, .75, 1, -.15, .15, .04], ear: [HD, .188, .012, .010, .02, .97, -.12, 0, .1, 1, 1, -.35, -.1, .22],
  crown: [HD, .182, .222, .020, -.80, .58, .05, -.58, -.80, 0, 1, .1, 0, .10], clap: [CH, .054, .452, .070, 0, 1, .05, -1, 0, 0, .9, 0, .2, .05], clapw: [CH, .230, .425, .050, .20, .97, .05, -1, .2, 0, .9, 0, .2, .05],
  clapf: [CH, .040, .000, .300, 0, .75, .65, -1, 0, 0, .8, -.6, 0, .05], clapo: [CH, .150, -.010, .290, .10, .75, .65, -1, .1, 0, .8, -.6, 0, .05],
  kiss: [HD, .070, -.085, .185, -.30, .90, -.15, 0, -.15, -1, .55, -.85, .1, .12], give: [CH, .200, .060, .385, .10, .22, .97, 0, .97, -.22, .3, -.95, 0, .06], you: [CH, .150, .085, .405, 0, .03, 1, -.25, -.95, 0, .6, -.7, 0, .50],
  crest: [CH, -.030, -.055, .199, -.95, .22, -.05, 0, 0, -1, .75, -.6, .2, 1.3], crestb: [CH, -.010, -.055, .245, -.95, .22, -.05, 0, 0, -1, .75, -.6, .2, 1.3], heart: [CH, -.025, -.045, .170, -.93, .30, -.10, 0, 0, -1, .75, -.65, .2, .10],
  dust: [CH, -.140, .120, .130, -.80, .05, -.55, -.1, -.92, -.25, .55, -.6, .45, .15], dusto: [CH, -.210, .075, .160, -.92, -.10, -.35, -.1, -.92, -.25, .55, -.6, .45, .10],
  cheek: [HD, .122, -.108, .104, -.05, .97, .06, -.72, 0, -.68, .45, -.88, .2, .12], paw: [HD, .150, -.050, .158, -.05, -.35, .93, 0, -.93, -.35, .55, -.83, 0, 1.25], scope: [HD, .114, .000, .182, -.32, .92, -.12, -.92, -.35, -.1, .75, -.65, .1, .95],
  specs: [HD, .050, -.045, .212, -.22, .86, -.44, 0, -.45, -.88, .5, -.85, .15, .55], hide: [HD, .052, -.060, .186, -.06, .98, -.10, 0, -.1, -1, .6, -.8, .15, .05], peek: [HD, .118, -.060, .168, .18, .96, -.10, -.35, -.1, -.93, .7, -.7, .1, .05],
  pray: [CH, .049, -.030, .225, 0, .95, .28, -1, 0, 0, .9, -.5, 0, .04], shrug: [CH, .330, -.110, .170, .74, .10, .64, -.1, .98, -.1, .1, -.9, -.45, .10], me: [CH, .052, -.015, .178, -.84, .42, -.05, 0, 0, -1, .85, -.5, .15, .08],
  guard: [CH, .105, .105, .205, -.12, .97, .15, -.8, -.1, .5, .5, -.85, .1, 1.4], jab: [CH, .075, .090, .405, -.10, .05, .99, -.15, -.98, 0, .8, -.55, 0, 1.4], hook: [CH, .050, .190, .300, -.45, .85, .20, 0, -.1, -1, .7, -.6, .2, 1.4],
  rack: [CH, .225, .085, .105, 0, 1, .10, 0, -.1, 1, .25, -1, .1, 1.35], press: [CH, .235, .445, .010, 0, 1, 0, 0, 0, 1, .9, 0, 0, 1.35],
  bow: [CH, .500, .150, .150, .45, .80, .20, -.6, 0, .8, .1, -1, -.3, 1.2], string: [HD, .140, -.035, .080, -.85, .25, .45, -.2, -.9, .3, 1, .15, -.35, 1.1], loosed: [CH, .450, .130, -.120, .90, .20, -.35, 0, -.5, .8, .2, -.6, -.7, .15],
  hilt: [CH, -.055, -.225, .185, -.62, -.30, .72, -.3, .85, .2, .6, -.4, .3, 1.35], sheath: [HP, .161, .115, .115, .15, -.25, .95, -.95, 0, .15, .8, -.3, -.6, 1.2], slash: [CH, .400, .325, .120, .66, .70, .25, .3, -.2, .93, .6, -.6, -.2, 1.35],
  axe: [CH, .080, .020, .412, 0, -.05, 1, -1, 0, 0, .6, -.7, 0, .04], xa: [CH, .082, .045, .255, -.45, .88, .10, 0, .1, -1, .85, -.55, .25, 1.35], xb: [CH, .082, .045, .214, -.45, .88, .10, 0, .1, -1, .85, -.55, .25, 1.35],
  thrust: [CH, .110, .060, .412, 0, .05, 1, -.1, -1, 0, .8, -.5, 0, 1.4], hero: [CH, .170, .355, .245, .02, .80, .60, 0, -.5, .8, .8, -.4, 0, 1.4], belly: [HP, -.020, .165, .180, -.98, .05, .15, 0, 0, -1, .8, -.3, .2, .10], tailb: [HP, .400, .110, -.180, .80, -.30, -.50, 0, -.85, .5, .3, .2, -.9, .10],
  drum: [CH, .150, -.130, .300, -.10, .30, .95, 0, -.95, .3, .6, -.8, -.2, 1.35], royal: [HD, .222, .010, .060, .10, .98, .05, .15, 0, 1, .45, -.9, 0, .18], slap: [FL, .110, .050, .430, 0, -.05, 1, 0, -1, 0, .7, .7, -.1, .03],
  wipe: [HD, .020, .125, .178, -.98, .10, -.05, 0, -.2, .98, .9, .35, .2, .6], flick: [CH, .440, -.020, .160, .85, -.45, .20, 0, -.6, .8, .4, -.8, -.3, .10], lift: [CH, .250, -.060, .310, .15, -.10, .98, 0, 1, .1, .4, -.9, -.2, .08], lifth: [CH, .300, .270, .200, .25, .85, .45, 0, .6, -.8, .6, -.8, -.1, .08],
  bat: [CH, .205, .080, .135, -.55, .75, .30, -.3, 0, .9, .9, -.1, -.3, 1.3], batb: [CH, -.105, .050, .185, -.75, .60, .20, -.2, 0, -.95, .5, -.7, .5, 1.3], hit: [CH, -.020, .060, .385, -.30, .30, .90, 0, 1, .1, .6, -.7, 0, 1.3], hitb: [CH, .085, .045, .395, .10, .30, .95, 0, -1, .1, .6, -.7, 0, 1.3], thru: [CH, -.180, .170, .240, -.80, .55, .10, 0, .3, -.9, .5, -.3, .7, 1.3], thrub: [CH, .300, .180, .160, .50, .80, .10, 0, .3, .9, .6, -.7, -.2, 1.3],
  roll: [CH, .000, -.020, .250, -.97, .10, .10, 0, -.3, -.95, .8, -.6, .1, 1.35], knee: [KN, .010, .110, .074, -.22, -.80, .55, 0, -.55, -.83, .9, .15, -.30, .34], swing: [HP, .235, -.050, -.180, .05, -.80, -.55, -.2, -.2, .9, .4, .3, -.9, .20], bowl: [CH, .100, .110, .400, 0, .55, .83, 0, .83, -.55, .5, -.8, 0, .12], think: [HD, .060, -.110, .165, -.45, .80, -.35, 0, -.3, -.95, .4, -.9, .1, .9],
  phone: [HD, .140, -.055, .075, -.10, .92, .15, -.95, .1, 0, .7, -.7, 0, .9], tip: [HD, .150, .125, .125, -.62, .45, -.30, 0, -.9, -.2, .9, -.2, .2, .55], tipo: [CH, .330, .260, .230, .30, .60, .70, 0, -.7, .7, .6, -.7, 0, .30],
};
Object.assign(ARM, {
  mega: [HD, .092, -.075, .150, -.18, .55, .80, -.95, 0, -.25, .75, -.65, .1, .35], both: [CH, .185, .100, .385, .05, .25, .97, 0, .97, -.25, .5, -.85, 0, .08], low: [HP, .230, -.020, .160, .10, -.30, .95, -1, 0, 0, .7, -.2, -.7, 1.35], tuck: [CH, .055, .020, .195, -.15, .97, .12, -.85, 0, -.5, .15, -1, .10, 1.4], tops: [HD, .105, .215, .015, -.85, .20, .10, 0, -1, .1, 1, .1, -.1, .15],
});
const A = ARM, S1 = (t, f, o = 0) => Math.sin((t * f + o) * Math.PI * 2);
// A celebration: k = keys [when, how long the change takes, what changes], h = hops [when, how high], e = faces [when, mood], f = what keeps moving, T = length, fr = how much of her belongs in the picture
// (u: waist up, f: all of her, a: either). a/b: arm on her hitting side / the other one, null = the arm hangs as it likes. Angles in degrees, lengths in metres, drop = how deep the knees bend.
// go = steps she takes meanwhile [when, to the side, toward the camera, speed].
export const SOLO = {
  sky: { fr: 'f', T: 3.6, k: [[0, .22, { a: A.yes, b: A.yes, drop: .16, pitch: 16 }], [.34, .14, { a: A.up, b: A.yes, drop: 0, pitch: -6, nod: -10 }], [1.55, .16, { a: A.pump, drop: .03 }], [1.75, .14, { a: A.up, drop: 0 }], [2.15, .16, { a: A.pump, drop: .03 }], [2.35, .14, { a: A.up, drop: 0, roll: 5 }]], h: [[.36, .34]], e: [[0, 'grit'], [.36, 'roar'], [1.5, 'cheer'], [2.6, 'grin']] },
  pull: { fr: 'u', T: 3.6, k: [[0, .20, { a: A.up, b: A.up, pitch: -9, nod: -12 }], [.42, .13, { a: A.yes, b: A.yes, pitch: 20, drop: .10, nod: 14 }], [1.75, .35, { pitch: 4, drop: .03, nod: -8 }], [2.55, .14, { pitch: 14, drop: .07, nod: 6 }]], f: (u, P) => { P.nod += 3 * Math.sin(Math.PI * Math.min(1, u / 1.7)); }, e: [[0, 'oh'], [.42, 'kiai'], [1.7, 'roar'], [2.55, 'burn']] },
  sun: { fr: 'a', T: 3.9, k: [[0, .55, { a: A.wide, b: A.wide, pitch: -13, nod: -16 }], [2.5, .5, { a: A.vee, b: A.vee, pitch: -8, nod: -20 }]], f: (u, P) => { P.roll = 3.5 * S1(u, .32); P.turn = 9 * S1(u, .22); }, e: [[0, 'relief'], [1.2, 'proud'], [2.6, 'star']] },
  salute: { fr: 'u', T: 3.4, k: [[0, .16, { a: A.salute, b: A.hang, pitch: -4 }], [1.55, .14, { a: A.you, tilt: -7 }], [2.3, .3, { a: A.hip, b: A.hip, tilt: 0, roll: 3 }]], h: [[0, .05]], e: [[0, 'bold'], [1.5, 'wink'], [2.5, 'grin']] },
  listen: { fr: 'u', T: 3.9, k: [[0, .24, { a: A.ear, b: A.wing, pitch: 15, roll: -7, turn: 24, drop: .05 }], [1.45, .30, { a: A.wing, b: A.ear, roll: 7, turn: -24 }], [2.75, .22, { a: A.lifth, b: A.lifth, pitch: -4, roll: 0, turn: 0, drop: 0 }]], f: (u, P) => { if (u > 2.9) P.lift = .06 * S1(u, 1.6); }, e: [[0, 'cocky'], [1.4, 'oh'], [2.75, 'haha']] },
  bigheart: { fr: 'u', T: 3.8, k: [[0, .30, { a: A.crown, b: A.crown, tilt: 6 }]], f: (u, P) => { P.roll = 8 * S1(u, .62); P.tilt = 7 * S1(u, .62); P.drop = .025 * Math.abs(S1(u, .62)); }, e: [[0, 'warm'], [1.1, 'star'], [2.4, 'wink']] },
  crest: { fr: 'u', T: 3.6, k: [[0, .16, { a: A.crest, b: A.hang, pitch: 4 }], [.55, .10, { a: A.crestb }], [.68, .09, { a: A.crest }], [1.0, .10, { a: A.crestb }], [1.13, .09, { a: A.crest }], [1.75, .20, { a: A.you, pitch: -3, tilt: -5 }], [2.7, .25, { a: A.hip }]], e: [[0, 'burn'], [1.7, 'bold'], [2.6, 'grin']] },
  hairflip: { fr: 'u', T: 3.6, k: [[0, .28, { a: A.nape, b: A.hip, tilt: 9, turn: -12, roll: -4 }], [.75, .22, { a: A.flick, tilt: -8, turn: 16, roll: 4, nod: -6 }], [1.6, .35, { a: A.hang, tilt: 4, turn: 0, roll: -3 }]], e: [[0, 'cool'], [.75, 'smug'], [1.9, 'smirk']] },
  hipslaugh: { fr: 'u', T: 3.6, k: [[0, .22, { a: A.hip, b: A.hip, pitch: -10, nod: -14 }]], f: (u, P) => { P.pitch = -9 + 3.2 * S1(u, 3.1); P.nod = -13 + 4 * S1(u, 3.1, .1); P.drop = .012 * (1 + S1(u, 3.1)); }, e: [[0, 'haha'], [2.4, 'laugh']] },
  nodding: { fr: 'u', T: 3.4, k: [[0, .28, { a: [CH, -.042, -.102, .216, ...A.crossA.slice(4)], b: [CH, -.018, -.242, .173, ...A.crossB.slice(4)], pitch: -4 }]], f: (u, P) => { const q = u % 1.05; P.nod = u < 2.7 ? 15 * Math.sin(Math.PI * Math.min(1, q / .5)) : -6; }, e: [[0, 'proud'], [1.6, 'smug'], [2.7, 'cocky']] },
  dust: { fr: 'u', T: 3.5, k: [[0, .22, { a: A.dust, b: A.hip, turn: 26, nod: 8 }], [.45, .12, { a: A.dusto }], [.62, .12, { a: A.dust }], [.85, .12, { a: A.dusto }], [1.02, .12, { a: A.dust }], [1.25, .14, { a: A.dusto }], [1.75, .28, { a: A.hang, turn: 0, nod: -5, tilt: 6 }]], e: [[0, 'bored'], [1.7, 'smirk']] },
  shrug: { fr: 'u', T: 3.5, k: [[0, .22, { a: A.shrug, b: A.shrug, tilt: 10, lift: .10, roll: 3 }], [1.35, .22, { tilt: -10, roll: -3, lift: .06 }], [2.35, .28, { a: A.hip, b: A.hip, tilt: 0, lift: 0, roll: 0 }]], e: [[0, 'smug'], [1.3, 'tongue'], [2.4, 'grin']] },
  itsme: { fr: 'u', T: 3.6, k: [[0, .16, { a: A.me, b: A.me, pitch: -5 }], [.42, .10, { pitch: 3 }], [.55, .10, { pitch: -5 }], [1.25, .20, { a: A.wide, b: A.wide, pitch: -9, nod: -9 }], [2.35, .22, { a: A.me, b: A.hip, pitch: -3, nod: 0, tilt: 5 }]], e: [[0, 'cocky'], [1.2, 'roar'], [2.3, 'grin']] },
  overclap: { fr: 'a', T: 3.7, k: [[0, .20, { a: A.clapw, b: A.clapw }]], f: (u, P) => { const c = Math.pow(Math.abs(Math.cos(u * Math.PI * 1.35)), 6); P.mixa = [A.clapw, A.clap, c]; P.mixb = P.mixa; P.drop = .035 * Math.abs(S1(u, .675)); P.roll = 4 * S1(u, .3375); }, e: [[0, 'cheer'], [1.5, 'laugh'], [2.7, 'open']] },
  louder: { fr: 'a', T: 3.9, k: [[0, .20, { a: A.lift, b: A.lift, pitch: 8 }]], f: (u, P) => { const q = u % .95, r = q < .42 ? q / .42 : 1 - (q - .42) / .53, e = r * r * (3 - 2 * r); P.mixa = [A.lift, A.lifth, e]; P.mixb = P.mixa; P.pitch = 9 - 13 * e; P.drop = .06 * (1 - e); P.turn = 26 * Math.sin(u * 1.55); }, e: [[0, 'yah'], [1.3, 'roar'], [2.6, 'cheer']] },
  bowdeep: { fr: 'f', T: 3.7, k: [[0, .12, { a: A.hang, b: A.hang, pitch: -3 }], [.32, .42, { pitch: 30, hinge: 42, nod: 6 }], [1.55, .45, { pitch: 0, hinge: 0, nod: 0 }], [2.15, .22, { a: A.open, tilt: 5 }]], f: (u, P) => { if (u > 2.3) P.wag = 24 * S1(u, 2.1); }, e: [[0, 'calm'], [.4, 'proud'], [1.7, 'warm'], [2.3, 'laugh']] },
  encore: { fr: 'f', T: 3.9, k: [[0, .30, { a: A.tailb, b: A.vee, pitch: -4 }], [.55, .50, { b: A.belly, a: A.tailb, pitch: 20, hinge: 24, nod: 8, roll: -5, drop: .11, fore: .20 }], [2.05, .45, { pitch: 0, hinge: 0, nod: -4, roll: 0, drop: 0, fore: 0, a: A.give, b: A.hip }]], e: [[0, 'smug'], [.6, 'proud'], [2.1, 'smirk']] },
  bigwave: { fr: 'a', T: 3.7, k: [[0, .22, { a: A.open, b: A.hip, tilt: 5 }]], f: (u, P) => { P.sway = .16 * S1(u, 1.25); P.wag = 26 * S1(u, 1.25, .08); P.roll = 5 * S1(u, 1.25); }, h: [[.5, .10], [1.3, .10], [2.1, .10]], e: [[0, 'open'], [1.4, 'haha'], [2.6, 'smile']] },
  kiss: { fr: 'u', T: 3.6, k: [[0, .24, { a: A.kiss, b: A.hip, tilt: 7, pitch: -3 }], [.85, .26, { a: A.give, pitch: 11, tilt: -5, nod: -8 }], [2.1, .30, { a: A.cheek, b: [HD, .157, -.108, .137, ...A.cheek.slice(4)], pitch: 0, nod: 0, tilt: 8 }]], e: [[0, 'warm'], [.8, 'wink'], [2.1, 'shy']] },
  archer: { fr: 'a', T: 3.9, k: [[0, .26, { b: A.bow, a: A.hook, tw: 14, turn: 22 }], [.40, .62, { a: A.string, tw: 24, pitch: -4, turn: 30, drop: .06, side: .08 }], [1.45, .10, { a: A.loosed, tw: 8, pitch: -2 }], [2.55, .30, { a: A.hip, b: A.salute, tw: 0, turn: 0, drop: 0, side: 0, nod: -6 }]], e: [[0, 'focus'], [1.4, 'yah'], [2.0, 'bold'], [2.7, 'cocky']] },
  blade: { fr: 'a', T: 4.0, k: [[0, .24, { a: A.hilt, b: A.sheath, tw: 26, pitch: 15, drop: .14, nod: 8, fore: .14 }], [.75, .10, { a: A.slash, tw: -24, pitch: -3, drop: .05, nod: -4 }], [1.95, .75, { a: A.hilt, tw: 18, pitch: 6, nod: 14, drop: .02 }], [3.0, .22, { nod: -5, tw: 6, pitch: 0, fore: 0 }]], e: [[0, 'glare'], [.72, 'kiai'], [1.3, 'cool'], [3.0, 'smirk']] },
  boxing: { fr: 'a', T: 3.8, k: [[0, .16, { a: A.guard, b: A.guard, pitch: 9, drop: .07, nod: 6, fore: .10 }], [.40, .08, { b: A.jab, tw: 16 }], [.52, .10, { b: A.guard, tw: 0 }], [.72, .08, { a: A.jab, tw: -24 }], [.86, .10, { a: A.guard, tw: 0 }], [1.05, .08, { b: A.jab, tw: 16 }], [1.17, .10, { b: A.guard, tw: 0 }], [1.55, .14, { drop: .15, tw: 24, pitch: 16 }], [1.74, .09, { a: A.up, tw: -18, drop: 0, pitch: -8, nod: -10 }], [2.7, .22, { a: A.guard, b: A.guard, tw: 0, pitch: 4, nod: 0, drop: .04 }]], f: (u, P) => { if (u < 1.5 || u > 2.8) P.drop += .018 * Math.abs(S1(u, 1.9)); }, h: [[1.76, .16]], e: [[0, 'focus'], [.4, 'kiai'], [1.6, 'grit'], [1.75, 'roar'], [2.7, 'bold']] },
  barbell: { fr: 'f', T: 3.9, k: [[0, .28, { a: A.rack, b: A.rack, drop: .24, pitch: 9, side: .10 }], [.75, .38, { a: A.press, b: A.press, drop: .02, pitch: -5, nod: -10 }], [2.45, .20, { a: A.veef, b: A.veef, drop: .04 }], [2.95, .22, { a: A.hang, b: A.hang, pitch: 5, nod: 0, drop: 0, side: 0 }]], f: (u, P) => { if (u > 1.1 && u < 2.4) P.drop += .012 * Math.sin(Math.PI * (u - 1.1) / 1.3) ** 2; }, e: [[0, 'grit'], [.75, 'strain'], [1.5, 'grit'], [2.45, 'roar'], [3.0, 'phew']] },
  drums: { fr: 'u', T: 3.7, k: [[0, .16, { a: A.drum, b: A.drum, pitch: 9, nod: 4 }], [2.55, .12, { a: A.veef, b: A.veef, pitch: -8, nod: -12 }]], f: (u, P) => { if (u < 2.55) { const w = u < 1.5 ? 2.6 : 4.4; P.lifta = .085 * S1(u, w); P.liftb = -.085 * S1(u, w); P.nod = 4 + 5 * S1(u, w / 2); P.drop = .02 * Math.abs(S1(u, w / 2)); } }, e: [[0, 'tongue'], [1.4, 'burn'], [2.55, 'roar']] },
  sweat: { fr: 'u', T: 3.6, k: [[0, .26, { a: A.wipe, b: A.hip, nod: 9, pitch: 6 }], [.85, .14, { a: A.flick, nod: -4, pitch: -3, turn: 12 }], [1.7, .35, { a: A.hang, b: A.hang, turn: 0, nod: -8 }]], f: (u, P) => { if (u > 1.7) P.pitch += 2.2 * S1(u, .7); }, e: [[0, 'phew'], [.85, 'huff'], [1.9, 'relief'], [2.8, 'grin']] },
  thanks: { fr: 'u', T: 3.8, k: [[0, .28, { a: A.pray, b: A.pray, nod: 20, pitch: 5 }], [1.45, .35, { nod: -22, pitch: -6 }], [2.35, .35, { a: A.wide, b: A.wide, pitch: -9 }]], e: [[0, 'proud'], [1.5, 'relief'], [2.4, 'star']] },
  royal: { fr: 'u', T: 3.8, k: [[0, .40, { a: A.royal, b: A.hip, nod: -7, roll: -4, tilt: 5 }]], f: (u, P) => { P.wag = 15 * S1(u, .85); P.turn = 20 * Math.sin(u * 1.3); }, e: [[0, 'smug'], [1.5, 'proud'], [2.6, 'smirk']] },
  verdict: { fr: 'a', T: 3.7, k: [[0, .30, { a: A.open, b: A.hip, pitch: -7, nod: -6 }], [.70, .11, { a: A.axe, pitch: 9, nod: 5, drop: .05, tw: -14 }], [2.45, .32, { a: A.hip, b: A.open, pitch: -3, nod: -5, drop: 0, tw: 0 }]], e: [[0, 'cool'], [.68, 'roar'], [1.3, 'glare'], [2.5, 'cocky']] },
  burst: { fr: 'f', T: 3.7, k: [[0, .20, { a: A.xa, b: A.xb, drop: .24, pitch: 24, nod: 18 }], [.62, .12, { a: A.vee, b: A.vee, drop: 0, pitch: -8, nod: -12 }], [1.75, .22, { a: A.wide, b: A.wide, pitch: -5, side: .09 }], [2.6, .25, { a: A.pump, b: A.pump, pitch: 0, nod: 0, side: 0 }]], h: [[.64, .42]], star: [.66, .46], e: [[0, 'grit'], [.62, 'yah'], [1.7, 'cheer'], [2.7, 'grin']] },
  stomp: { fr: 'f', T: 3.6, go: [[.22, 0, .45, 3]], k: [[0, .16, { a: A.yes, b: A.pump, pitch: -4, tw: 18 }], [.42, .10, { a: A.thrust, b: A.yes, pitch: 14, drop: .16, tw: -18, fore: .26, nod: 2 }], [2.3, .3, { a: A.hip, b: A.hip, pitch: 0, drop: 0, tw: 0, fore: 0 }]], e: [[0, 'grit'], [.4, 'kiai'], [.9, 'burn'], [2.3, 'bold']] },
  armwave: { fr: 'u', T: 3.8, k: [[0, .24, { a: A.wing, b: A.wing }]], f: (u, P) => { const w = (x) => .11 * Math.max(0, Math.sin((u * 1.05 - x) * Math.PI * 2)); P.lifta = w(.50); P.liftb = w(0); P.lift = .5 * w(.25); P.wave = [w(.50) * 7, w(0) * 7]; P.roll = 4 * S1(u, 1.05); P.tilt = 6 * S1(u, 1.05, .1); P.drop = .02 * Math.abs(S1(u, 1.05)); }, e: [[0, 'cool'], [1.3, 'wink'], [2.6, 'laugh']] },
  groove: { fr: 'f', T: 4.0, k: [[0, .18, { a: A.pump, b: A.hip }]], f: (u, P) => { const q = u * 1.25, s = Math.sin(q * Math.PI * 2 / 2), L = s > 0; P.mixa = [A.hip, A.up, Math.max(0, Math.min(1, s * 2.2))]; P.mixb = [A.hip, A.up, Math.max(0, Math.min(1, -s * 2.2))]; P.roll = 9 * s; P.tilt = -7 * s; P.drop = .05 * (1 - Math.abs(s)); P.shift = .07 * s; P.tw = -8 * s; }, e: [[0, 'open'], [1.3, 'haha'], [2.6, 'wink']] },
  rollup: { paired: true, fr: 'a', T: 3.7, k: [[0, .18, { a: A.roll, b: A.roll, drop: .12, pitch: 12 }], [1.75, .14, { a: A.vee, b: A.vee, drop: 0, pitch: -8, nod: -10 }]], f: (u, P) => { if (u < 1.75) { const f = u * Math.PI * 2 * 2.3; P.rolla = [Math.sin(f) * .068, Math.cos(f) * .068]; P.rollb = [-Math.sin(f) * .068, -Math.cos(f) * .068]; P.drop = .13 - .07 * u; P.tw = 14 * Math.sin(u * 5); } }, h: [[1.77, .22]], e: [[0, 'tongue'], [1.7, 'cheer'], [2.7, 'laugh']] },
  plane: { fr: 'f', T: 4.0, run: 1, go: [[0, -1.5, .3, 4.6], [.42, -1.25, 1.6, 4.6], [.80, .15, 2.2, 4.6], [1.25, 1.35, 1.35, 4.4], [1.75, .85, .15, 4.0], [2.25, 0, .55, 3]], k: [[0, .20, { a: A.wing, b: A.wing, pitch: 12 }], [2.7, .25, { a: A.vee, b: A.vee, pitch: -6 }]], f: (u, P) => { if (u < 2.6) P.roll = u < .7 ? 13 * u / .7 : -14; }, e: [[0, 'haha'], [1.6, 'laugh'], [2.7, 'star']] },
  spin: { fr: 'f', T: 3.6, k: [[0, .20, { a: A.wing, b: A.crest, drop: .15, tw: 28 }], [.36, .12, { a: A.xa, b: A.xb, drop: 0, tw: 0 }], [.86, .14, { a: A.wide, b: A.wide, drop: .09, pitch: 5, side: .10 }], [1.45, .22, { drop: 0, pitch: -5, nod: -6 }], [2.4, .25, { a: A.hip, b: A.open, side: 0, tilt: 5 }]], h: [[.38, .38]], twirl: [.36, .62, 1], e: [[0, 'grit'], [.4, 'yah'], [1.3, 'star'], [2.5, 'wink']] },
  kneel: { fr: 'f', T: 3.9, go: [[0, 0, 1.15, 4.6]], k: [[0, .20, { a: A.pump, b: A.pump, pitch: 10 }], [.48, .22, { a: A.yes, b: [KN, .025, .135, .117, -.14, -.83, .55, ...A.knee.slice(7)], kneel: 1, pitch: 10, nod: 12 }], [1.05, .14, { a: A.up, pitch: -7, nod: -14 }], [2.0, .15, { a: A.pump, nod: -4, pitch: 2 }], [2.2, .14, { a: A.up, nod: -14, pitch: -6 }]], e: [[0, 'burn'], [.5, 'grit'], [1.05, 'roar'], [2.5, 'burn']] },
  pound: { fr: 'f', T: 3.9, k: [[0, .26, { a: A.slap, b: [KN, .035, .124, .121, -.03, -.78, .63, ...A.knee.slice(7)], drop: .52, pitch: 34, hinge: 34, nod: -26, side: .12 }], [.50, .11, { lifta: .26 }], [.64, .08, { lifta: 0 }], [.92, .11, { lifta: .28 }], [1.06, .08, { lifta: 0 }], [1.55, .20, { a: A.up, b: A.yes, drop: 0, pitch: -6, hinge: 0, nod: -10, side: 0 }]], h: [[1.62, .26]], thud: [.70, 1.12], e: [[0, 'kiai'], [.95, 'burn'], [1.55, 'roar'], [2.7, 'bold']] },
  heels: { fr: 'f', T: 3.5, k: [[0, .16, { a: A.hip, b: A.wing, drop: .13, pitch: 6 }], [.32, .10, { a: A.vee, b: A.wing, drop: 0, roll: 12 }], [.92, .18, { a: A.hip, b: A.hip, roll: 0, drop: .05 }], [1.25, .12, { drop: .13 }], [1.46, .10, { a: A.wing, b: A.vee, drop: 0, roll: -12 }], [2.05, .22, { a: A.wide, b: A.wide, roll: 0, pitch: -4 }]], h: [[.34, .30], [1.48, .30]], click: [[.36, .5, 1], [1.5, .5, -1]], e: [[0, 'open'], [.3, 'haha'], [1.4, 'laugh'], [2.2, 'grin']] },
  starjump: { fr: 'f', T: 3.7, k: [[0, .16, { a: A.hang, b: A.hang, drop: .14, pitch: 10 }], [.28, .10, { a: A.vee, b: A.vee, drop: 0, pitch: -5 }], [.80, .12, { a: A.pump, b: A.pump, drop: .13, pitch: 8 }], [1.02, .10, { a: A.vee, b: A.vee, drop: 0, pitch: -5 }], [1.56, .12, { a: A.pump, b: A.pump, drop: .13, pitch: 8 }], [1.78, .10, { a: A.vee, b: A.vee, drop: 0, pitch: -5 }], [2.4, .22, { a: A.wide, b: A.wide }]], h: [[.30, .30], [1.04, .30], [1.80, .38]], star: [.30, .42, 1.04, .42, 1.80, .48], e: [[0, 'open'], [.3, 'cheer'], [1.8, 'yah'], [2.5, 'laugh']] },
  scope: { fr: 'u', T: 3.6, k: [[0, .22, { a: A.scope, b: A.scope, pitch: 13, drop: .06 }], [2.35, .20, { a: A.wide, b: A.wide, pitch: -5, drop: 0 }]], f: (u, P) => { if (u < 2.3) P.turn = 34 * Math.sin(u * 2.35); }, e: [[0, 'oh'], [1.1, 'think'], [2.35, 'haha']] },
  peekaboo: { fr: 'u', T: 3.7, k: [[0, .20, { a: A.hide, b: A.hide, nod: 14, pitch: 8, drop: .04 }], [1.30, .16, { a: A.peek, b: A.peek, nod: 0, pitch: 2, tilt: 8 }], [2.1, .16, { a: A.hide, b: A.hide, nod: 10, tilt: 0 }], [2.7, .18, { a: A.vee, b: A.vee, nod: -8, pitch: -5, drop: 0 }]], f: (u, P) => { P.tw = 9 * S1(u, 1.3) * (u < 1.3 ? 1 : .2); }, e: [[0, 'shy'], [1.3, 'shy'], [2.1, 'teary'], [2.7, 'star']] },
  cheeks: { fr: 'u', T: 3.6, k: [[0, .22, { a: [HD, .135, -.110, .113, ...A.cheek.slice(4)], b: [HD, .135, -.110, .113, ...A.cheek.slice(4)], tilt: 8, nod: -3 }]], f: (u, P) => { P.tw = 10 * S1(u, 1.35); P.roll = 3 * S1(u, 1.35, .25); P.tilt = 6 * S1(u, .67); P.drop = .03 * Math.abs(S1(u, 1.35)); }, e: [[0, 'star'], [1.2, 'laugh'], [2.5, 'warm']] },
  paws: { fr: 'u', T: 3.6, k: [[0, .20, { a: A.paw, b: A.paw, tilt: 9, pitch: 4 }]], f: (u, P) => { const s = S1(u, 1.1); P.lifta = .035 * s; P.liftb = -.035 * s; P.tilt = 9 * S1(u, .55); P.roll = 5 * S1(u, .55); P.wagp = 24 * s; }, h: [[2.3, .10]], e: [[0, 'smile'], [1.0, 'wink'], [2.2, 'haha']] },
  hero: { fr: 'a', T: 3.6, k: [[0, .20, { a: A.yes, b: A.hip, drop: .10, pitch: 10, tw: 16 }], [.38, .13, { a: A.hero, b: A.hip, drop: .03, pitch: -5, tw: -14, nod: -12, fore: .16 }]], f: (u, P) => { if (u > .6) P.roll = 2.4 * S1(u, .5); }, e: [[0, 'grit'], [.38, 'yah'], [1.4, 'proud'], [2.5, 'bold']] },
  specsup: { fr: 'u', T: 3.6, k: [[0, .28, { a: A.specs, b: A.hip, nod: 12 }], [.62, .10, { nod: 4, lifta: .012 }], [.80, .16, { lifta: 0 }], [1.55, .28, { nod: -4, tilt: 5 }], [2.2, .28, { a: A.hip, b: A.hip, tilt: 0 }]], e: [[0, 'cool'], [.62, 'smirk'], [2.2, 'proud']] },
  lasso: { fr: 'a', T: 3.7, k: [[0, .20, { a: A.open, b: A.hip, pitch: -3 }], [2.35, .16, { a: A.axe, pitch: 8, drop: .05 }], [2.75, .14, { a: A.yes, pitch: -6, drop: .08 }]], f: (u, P) => { if (u < 2.35) { const f = u * Math.PI * 2 * 1.9; P.circa = [.085 * Math.cos(f), .085 * Math.sin(f)]; P.roll = 4 * Math.cos(f); P.shift = .02 * Math.sin(f); } }, e: [[0, 'cocky'], [1.2, 'haha'], [2.35, 'yah'], [2.8, 'grin']] },
  homer: { fr: 'a', T: 3.9, k: [[0, .26, { a: A.bat, b: A.batb, tw: -34, drop: .08, fore: .10 }], [.62, .10, { a: A.hit, b: A.hitb, tw: 6, drop: .05 }], [.72, .12, { a: A.thru, b: A.thrub, tw: 36, nod: -8 }], [1.55, .25, { a: A.salute, b: A.hip, tw: 0, drop: 0, nod: -14, fore: 0, turn: 10 }], [2.8, .22, { a: A.up, nod: -4, turn: 0 }]], e: [[0, 'focus'], [.6, 'kiai'], [1.1, 'oh'], [1.7, 'star'], [2.8, 'cheer']] },
  strike: { fr: 'f', T: 3.8, go: [[.15, 0, .7, 3.2]], k: [[0, .26, { a: A.swing, b: A.jab, pitch: 20, drop: .08 }], [.55, .16, { a: A.bowl, b: A.tailb, pitch: 26, drop: .22, fore: .24 }], [1.45, .18, { a: A.yes, b: A.yes, pitch: 6, drop: .05, fore: 0 }], [2.0, .16, { a: A.up, b: A.up, pitch: -6, drop: 0, nod: -8 }]], h: [[2.02, .16]], e: [[0, 'focus'], [.6, 'hurry'], [1.45, 'grit'], [2.0, 'haha']] },
  rocket: { fr: 'f', T: 3.6, k: [[0, .26, { a: A.clap, b: A.clap, drop: .32, pitch: 6 }], [.95, .10, { drop: 0, pitch: -4, nod: -12 }], [1.75, .22, { a: A.wide, b: A.wide, nod: 0, drop: .03 }]], f: (u, P) => { if (u > .3 && u < .95) { P.drop += .03 * (u - .3); } }, h: [[.97, .50]], e: [[0, 'huff'], [.95, 'yah'], [1.8, 'laugh'], [2.8, 'wink']] },
  phone: { fr: 'u', T: 3.6, k: [[0, .24, { a: A.phone, b: A.hip, tilt: -12, turn: 10 }], [1.6, .20, { a: A.you, tilt: 0, turn: 0, pitch: 5 }], [2.5, .25, { a: A.phone, tilt: -8, pitch: 0 }]], f: (u, P) => { if (u < 1.6) P.nod = 5 * Math.abs(S1(u, 1.1)); }, e: [[0, 'smile'], [.8, 'laugh'], [1.6, 'wink'], [2.6, 'tongue']] },
  hattip: { fr: 'u', T: 3.6, k: [[0, .26, { a: A.tip, b: A.hip, nod: 12, tilt: 6 }], [.75, .20, { a: A.tipo, nod: 18, pitch: 12 }], [1.75, .26, { a: A.tip, nod: 0, pitch: -2, tilt: -5 }], [2.45, .22, { a: A.hang }]], e: [[0, 'cool'], [.8, 'proud'], [1.8, 'smirk'], [2.6, 'wink']] },
  thinker: { fr: 'u', T: 3.6, k: [[0, .30, { a: A.think, b: A.crossB, tilt: 9, turn: 12 }], [1.65, .12, { a: A.up, b: A.hip, tilt: 0, turn: 0, nod: -8 }], [2.5, .24, { a: A.you, nod: 0 }]], h: [[1.67, .07]], e: [[0, 'think'], [1.62, 'star'], [2.5, 'grin']] },
};
// recorded celebrations are cards as well: [clip, from, speed, until, what the face does, how much of her is in the picture]
export const TAKE = { joy: ['joy', .32, 1.12, 3.1, 'f'], excited: ['excited', .15, 1.12, 4.6, 'f'], muscle: ['muscle', .05, 1, 1.02, 'u'], hearthands: ['heart', .15, 1.2, 4.6, 'u'], wag: ['wag', .12, 1.05, 2.5, 'u'], thumb: ['thumb', .15, 1, 2.9, 'u'], rally: ['rally', 1.2, 1, 5.6, 'f'], cheerA: ['cheer1', .25, 1.1, 4.6, 'f'], cheerC: ['cheer3', 1.6, 1.05, 5.6, 'a'], bouncy: ['hop', .12, 1.15, 1.85, 'f'] };
for (const k in TAKE) { const [clip, a, r, b, fr] = TAKE[k]; SOLO[k] = { clip, c0: a, cr: r, c1: b, fr, T: Math.max(3.4, (b - a) / r + .1), k: [], e: null }; }

// Let the face follow the gesture. Ease back to neutral before the next card.
const accent = (u, start, length) => Math.sin(Math.PI * Math.max(0, Math.min(1, (u - start) / length))) ** 2;
SOLO.thumb.f = (u, P, a) => {
  P.nod += 6 * accent(u, .50, .52);
  P.tilt = (a.left ? -5 : 5) * accent(u, .39, 1.65);
};
SOLO.hearthands.f = (u, P) => {
  const lean = accent(u, .7, 2.55);
  P.shift = .018 * lean;
  P.roll += 2 * lean;
  P.tilt = 5 * accent(u, .88, 2.3);
};
SOLO.wag.f = (u, P, a) => {
  P.turn = (a.left ? 1 : -1) * 4 * accent(u, .26, 1.9);
  P.nod += 3 * accent(u, 1.4, .7);
};

// whose style is what: these cards are dealt to her first, as long as they are still in the deck
export const STYLE = {
  ace: ['sky', 'stomp', 'crest', 'joy', 'kneel', 'boxing', 'pull'], setter: ['hattip', 'thinker', 'salute', 'hearthands', 'phone', 'thumb'], quick: ['spin', 'rocket', 'starjump', 'heels', 'plane', 'cheerC'], lefty: ['armwave', 'archer', 'wag', 'bigwave', 'sweat'], elegant: ['encore', 'hairflip', 'kiss', 'royal', 'cheerA', 'thanks'], tower: ['barbell', 'nodding', 'muscle', 'hipslaugh', 'bowdeep'], libero: ['groove', 'cheeks', 'excited', 'rollup', 'overclap'], xia: ['sun', 'bigwave', 'cheerA', 'thanks', 'plane'], han: ['nodding', 'hattip', 'dust', 'muscle', 'verdict'], tang: ['peekaboo', 'shrug', 'phone', 'groove', 'cheerC'],
  i_goggle: ['specsup', 'thinker', 'scope', 'thumb'], i_cannon: ['barbell', 'burst', 'drums', 'muscle', 'joy'], i_wall: ['nodding', 'verdict', 'crest', 'wag', 'pound'], i_violet: ['thanks', 'bowdeep', 'cheerA', 'bigheart'], i_wave: ['bigheart', 'kiss', 'hearthands', 'cheeks'], i_giant: ['hipslaugh', 'rally', 'muscle', 'sun'], i_libero: ['bouncy', 'heels', 'strike', 'excited'],
  b_shadow: ['blade', 'shrug', 'dust', 'wag', 'thumb'], b_wave: ['armwave', 'sun', 'bigwave', 'hearthands', 'cheerA'], b_spark: ['burst', 'lasso', 'excited', 'plane', 'cheerC'], b_violet: ['listen', 'hairflip', 'archer', 'wag', 'verdict'], b_cannon: ['homer', 'boxing', 'muscle', 'joy', 'pull'], b_wall: ['pound', 'stomp', 'rally', 'hero'], b_libero: ['paws', 'peekaboo', 'bouncy', 'cheeks', 'cheerC'],
  c_shadow: ['shrug', 'dust', 'hattip', 'thumb', 'blade'], c_queen: ['royal', 'verdict', 'encore', 'wag', 'itsme', 'rally'], c_giant: ['hero', 'sun', 'muscle', 'barbell'], c_goggle: ['specsup', 'sweat', 'cheerA', 'nodding'], c_violet: ['blade', 'kneel', 'archer', 'joy', 'listen'], c_spark: ['itsme', 'louder', 'lasso', 'excited', 'homer'], c_libero: ['salute', 'overclap', 'cheerC', 'bouncy', 'scope'],
  t_chart:  ['thinker','salute','thumb'],
  t_wake:   ['pull','joy','thumb'],
  t_reef:   ['nodding','overclap','thanks'],
  t_sail:   ['archer','dust','hero'],
  t_rill:   ['thanks','bowdeep','nodding'],
  t_bank:   ['heels','bouncy','rally'],
  t_pearl:  ['bigwave','thanks','thumb'],
  r_tempo:  ['drums','thinker','joy'],
  r_brass:  ['louder','burst','boxing'],
  r_sync:   ['stomp','rally','joy'],
  r_echo:   ['listen','thanks','nodding'],
  r_swing:  ['groove','armwave','heels'],
  r_bass:   ['nodding','hero','dust'],
  r_click:  ['excited','thumb','joy'],
  p_stem:   ['scope','thinker','nodding'],
  p_ridge:  ['sky','joy','rally'],
  p_ash:    ['plane','bowdeep','sun'],
  p_peak:   ['pull','barbell','hero'],
  p_leaf:   ['thanks','hearthands','bigwave'],
  p_grove:  ['hero','dust','nodding'],
  p_moss:   ['nodding','thanks','thumb'],
  f_lens:   ['scope','salute','thanks'],
  f_dawn:   ['sky','itsme','joy'],
  f_arc:    ['bouncy','heels','excited'],
  f_glint:  ['hero','salute','pull'],
  f_prism:  ['armwave','sun','thanks'],
  f_halo:   ['thinker','sky','nodding'],
  f_lux:    ['thumb','excited','bigwave'],
};
// Camera moves around one player. a: angle from straight ahead of her (degrees), r: distance, y: height of the lens, f: how many metres of height the picture holds, b: how far below the head joint
// the picture begins, o: how far the picture is tilted, x: how far she stands from the middle. Lists run from the first to the last picture; t: when each of them is reached (0..1). cut: starts there
// at once (the old picture melts), otherwise the camera flies there. n: held by hand. fr: what fits into it.
export const CAM = {
  push:     { fr: 'a', a: [24, 10], r: [3.1, 2.1], y: [1.18, 1.44], f: [1.45, 1.08], b: 0.51, o: [.03, .02], k: 2.6 },
  pullout:  { fr: 'f', cut: 1, a: [-14, -26], r: [1.5, 3.9], y: [1.56, 1.10], f: [.44, 2.35], b: [0.12, 1.62], t: [.10, .62], k: 6 },
  orbitR:   { fr: 'a', a: [78, 8], r: [2.7, 2.3], y: [1.25, 1.45], f: [1.4, 1.18], b: [0.501, 0.51], o: [-.05, 0], k: 2.8 },
  orbitL:   { fr: 'a', a: [-66, -8], r: [2.9, 2.5], y: [1.75, 1.35], f: [1.45, 1.28], b: [0.501, 0.51], o: [.05, 0], k: 2.8 },
  ring:     { fr: 'f', cut: 1, a: [-118, 30], r: [3.3, 3.0], y: [1.05, 1.35], f: [2.2, 2.1], b: [1.50, 1.48], e: 'out', k: 5.5, turn: 3 },
  low:      { fr: 'f', a: [-22, -8], r: [2.6, 2.4], y: [.82, .92], f: [2.2, 2.1], b: [1.46, 1.46], o: [.10, .05], k: 2.8 },
  rise:     { fr: 'a', cut: 1, a: [18, 30], r: [2.5, 2.5], y: [.88, 1.95], f: [1.55, 1.25], b: [0.55, 0.55], o: [0, -.05], k: 4.5 },
  crane:    { fr: 'f', cut: 1, a: [0, 14], r: [2.2, 2.6], y: [4.6, 1.35], f: [2.6, 1.35], b: [1.35, .53], t: [0, .72], k: 5, turn: 2.4 },
  above:    { fr: 'f', cut: 1, a: [-40, 60], r: [.75, 1.05], y: [4.3, 3.6], f: [2.4, 1.9], b: [1.0, .80], o: [.30, -.20], k: 5, turn: 3 },
  vertigo:  { fr: 'u', cut: 1, a: [8, 4], r: [6.2, 1.55], y: [1.40, 1.46], f: [1.30, 1.15], b: 0.501, t: [.08, .60], k: 7 },
  vertigo2: { fr: 'u', cut: 1, a: [-6, -10], r: [1.45, 6.4], y: [1.42, 1.50], f: [1.15, 1.35], b: [0.54, 0.514], t: [.12, .85], k: 7 },
  slide:    { fr: 'a', cut: 1, a: [82, 60], r: [2.6, 2.5], y: [1.35, 1.38], f: [1.45, 1.30], b: 0.51, x: [-.24, .06], k: 4 },
  reveal:   { fr: 'a', cut: 1, a: [172, 172, 22], r: [2.0, 1.9, 2.3], y: [1.42, 1.42, 1.38], f: [1.25, 1.15, 1.25], b: 0.523, t: [0, .26, .60], k: 6.5, turn: 4 },
  dutch:    { fr: 'u', a: [30, 16], r: [2.5, 2.0], y: [1.10, 1.30], f: [1.35, 1.05], b: 0.505, o: [-.26, .12], k: 3 },
  snap3:    { fr: 'a', cut: 1, a: [6, 6, 6, 6, 6, 6], r: [3.4, 3.4, 2.7, 2.7, 1.9, 1.8], y: [1.25, 1.25, 1.36, 1.36, 1.50, 1.50], f: [2.35, 2.30, 1.35, 1.32, .66, .62], b: [1.6, 1.58, 0.523, 0.519, 0.2, 0.18], t: [0, .17, .20, .37, .40, 1], k: 16, beat: [.20, .40] },
  pendulum: { fr: 'a', a: [-34, 34, -26, 10], r: [2.6, 2.5, 2.4, 2.3], y: [1.35, 1.22, 1.35, 1.40], f: [1.45, 1.40, 1.35, 1.22], b: 0.514, o: [.08, -.08, .06, 0], k: 3.4 },
  spiral:   { fr: 'f', a: [-10, 96], r: [2.2, 4.2], y: [1.45, 2.7], f: [1.30, 3.1], b: [.54, 1.75], t: [.15, 1], k: 3, turn: 2.2 },
  longlens: { fr: 'a', cut: 1, a: [-10, -3], r: [8.2, 7.6], y: [1.45, 1.45], f: [1.55, 1.30], b: [0.536, 0.514], k: 4 },
  wideeye:  { fr: 'f', cut: 1, a: [-12, 8], r: [1.45, 1.30], y: [.95, 1.12], f: [2.35, 2.2], b: [1.46, 1.44], o: [-.06, .04], k: 4.5 },
  selfie:   { fr: 'u', cut: 1, a: [24, 14], r: [1.00, .95], y: [1.95, 1.88], f: [1.05, .95], b: [0.42, 0.36], x: [-.05, -.03], o: [.16, .08], n: .6, k: 6 },
  fist:     { fr: 'a', cut: 1, at: ['hand', 'hand', 'head'], a: [16, 14, 10], r: [2.1, 2.1, 2.0], y: [1.55, 1.55, 1.42], f: [.80, .82, 1.12], b: [0.501, 0.501, 0.54], t: [0, .30, .58], k: 6 },
  whip:     { fr: 'u', cut: 1, a: [34, 12], r: [2.5, 2.2], y: [1.40, 1.40], f: [1.35, 1.12], b: 0.51, x: [6.5, 0, 0], tx: [0, .10, 1], k: 9, turn: 14 },
  crash:    { fr: 'u', cut: 1, a: [12, 10, 8], r: [9.4, 9.2, 8.8], y: [3.3, 3.2, 3.0], f: [8.0, 1.20, 1.10], b: [3.6, 0.505, 0.54], t: [0, .15, 1], n: .5, k: 11 },
  handheld: { fr: 'a', a: [-32, -8], r: [2.2, 1.9], y: [1.30, 1.46], f: [1.40, 1.10], b: 0.51, n: 1.6, k: 4 },
  lifted:   { fr: 'f', a: [10, 16], r: [2.9, 2.6], y: [1.30, 1.42], f: [2.25, 2.1], b: [1.48, 1.46], k: 9, hopk: 1 },
  unwind:   { fr: 'a', cut: 1, a: [-20, 6], r: [2.6, 2.3], y: [1.30, 1.42], f: [1.65, 1.20], b: [0.541, 0.51], o: [1.25, 0], t: [.02, .46], e: 'out', k: 6 },
  swoop:    { fr: 'a', cut: 1, a: [-70, 6, 18], r: [4.6, 2.3, 2.2], y: [3.4, 1.05, 1.36], f: [3.0, 1.35, 1.15], b: [1.5, 0.51, 0.505], o: [.22, -.10, 0], t: [0, .42, 1], k: 5, turn: 2.6 },
  plunge:   { fr: 'u', cut: 1, a: [0, 0, 6], r: [1.2, 1.5, 2.1], y: [6.6, 2.0, 1.48], f: [5.2, 1.4, 1.05], b: [2.2, 0.501, 0.5], t: [0, .30, .80], k: 8, turn: 5 },
  tripod:   { fr: 'f', cut: 1, a: [-4, -4], r: [4.9, 4.9], y: [1.15, 1.15], f: [2.75, 2.65], b: [1.62, 1.6], k: 2.2 },
  half:     { fr: 'a', a: [4, 62], r: [2.2, 2.4], y: [1.46, 1.40], f: [1.15, 1.40], b: [0.501, 0.519], k: 2.8 },
  profile:  { fr: 'u', cut: 1, a: [92, 92, 40], r: [2.1, 2.0, 2.0], y: [1.50, 1.50, 1.46], f: [.90, .84, 1.00], b: [0.36, 0.34, 0.44], t: [0, .45, .85], k: 5 },
  netside:  { fr: 'a', cut: 1, a: [102, 34], r: [3.1, 2.5], y: [2.50, 1.45], f: [1.75, 1.28], b: [0.514, 0.51], t: [0, .80], k: 4.5, turn: 2.4 },
  floorin:  { fr: 'f', a: [-46, 18], r: [3.6, 2.8], y: [.80, 1.20], f: [2.3, 2.15], b: [1.42, 1.46], k: 3 },
  drift:    { fr: 'u', a: [40, 30], r: [2.0, 2.0], y: [1.42, 1.46], f: [1.00, .92], b: [0.48, 0.42], x: [-.10, .08], k: 2.6 },
  heli:     { fr: 'f', cut: 1, a: [-104, 0], r: [4.6, 3.4], y: [3.8, 1.9], f: [3.6, 2.2], b: [1.7, 1.48], e: 'io', k: 4.2, turn: 2.6 },
  eyes:     { fr: 'u', cut: 1, a: [2, 2, 12], r: [1.7, 1.7, 2.3], y: [1.56, 1.56, 1.42], f: [.46, .44, 1.25], b: [0.165, 0.155, 0.51], t: [0, .28, .55], k: 13 },
  shoulder: { fr: 'a', cut: 1, a: [150, 118, 26], r: [1.8, 2.1, 2.3], y: [1.85, 1.60, 1.42], f: [1.35, 1.40, 1.22], b: [0.514, 0.514, 0.505], t: [0, .40, .90], k: 4, turn: 2.6 },
};
// Pages of the comic instead of a camera on the court: they are cards of the same deck.
export const PAGES = { splash: 'u', strips: 'u', twins: 'u', photo: 'a', diagonal: 'u', number: 'u' };
export const SHOTS = [...Object.keys(CAM), ...Object.keys(PAGES)];
// what the whole team does then
export const TEAM = ['five', 'stackTop', 'stackLow', 'row', 'wavechain', 'vee', 'squad', 'carousel', 'pat', 'bump', 'backs', 'winner', 'bowall', 'applause', 'jumpall', 'knuckles', 'train', 'arch', 'present', 'dance', 'highten', 'saluteall', 'mosh', 'chase'];

// A deck for one match: a card leaves it for good when it is played.
export class Deck {
  constructor(cards) { this.left = cards.slice(); this.all = cards.slice(); this.played = []; }
  // w(card) > 0: how much we would like to see it now
  draw(w = () => 1) { if (!this.left.length) { const n = Math.ceil(this.all.length / 2); this.left = this.played.slice(0, n).filter((c, i, l) => l.indexOf(c) === i); } const W = this.left.map(c => Math.max(0, w(c))), sum = W.reduce((a, b) => a + b, 0); let i = 0; if (sum <= 0) i = Math.floor(Math.random() * this.left.length); else { let r = Math.random() * sum; while (i < W.length - 1 && (r -= W[i]) > 0) i++; } const c = this.left.splice(i, 1)[0]; this.played.push(c); return c; }
}
// Team-mates around the scorer: something for the arms times something for the body. Every player goes through her own list, so nobody does the same thing twice in a match either.
const HANDS = {
  clap: r => ({ on: [A.clapo, A.clapo], f: (u, P) => { const c = Math.pow(Math.abs(Math.cos(u * Math.PI * r)), 6); P.mixa = P.mixb = [A.clapo, A.clapf, c]; } }),
  over: r => ({ on: [A.clapw, A.clapw], f: (u, P) => { const c = Math.pow(Math.abs(Math.cos(u * Math.PI * r * .7)), 6); P.mixa = P.mixb = [A.clapw, A.clap, c]; } }),
  punch: r => ({ on: [A.pump, A.hip], f: (u, P) => { P.mixa = [A.pump, A.up, Math.pow(Math.max(0, Math.sin(u * Math.PI * r * .8)), .6)]; } }),
  twin: r => ({ on: [A.pump, A.pump], f: (u, P) => { const c = Math.pow(Math.max(0, Math.sin(u * Math.PI * r * .8)), .6); P.mixa = P.mixb = [A.pump, A.up, c]; } }),
  turns: r => ({ on: [A.pump, A.pump], f: (u, P) => { const s = Math.sin(u * Math.PI * r * .8); P.mixa = [A.pump, A.up, Math.max(0, s)]; P.mixb = [A.pump, A.up, Math.max(0, -s)]; } }),
  yes: r => ({ on: [A.yes, A.yes], f: (u, P) => { P.lift = .03 * Math.sin(u * Math.PI * r); P.lifta = P.liftb = .05 * Math.sin(u * Math.PI * 2 * r * .8); } }),
  wave: r => ({ on: [A.open, A.hip], f: (u, P) => { P.wag = 24 * Math.sin(u * Math.PI * r); } }),
  mega: r => ({ on: [A.mega, A.mega], f: (u, P) => { P.pitch = (P.pitch || 0) + 5 * Math.max(0, Math.sin(u * Math.PI * r * .6)); } }),
  give: r => ({ on: [A.both, A.both], f: (u, P) => { P.lifta = P.liftb = .03 * Math.sin(u * Math.PI * r); } }),
  cheeks: () => ({ on: [A.cheek, A.cheek], f: () => {} }), cross: () => ({ on: [A.crossA, A.crossB], f: () => {} }), hips: () => ({ on: [A.hip, A.hip], f: () => {} }),
  wow: () => ({ on: [A.tops, A.tops], f: () => {} }), you: r => ({ on: [A.you, A.hip], f: (u, P) => { P.lifta = .03 * Math.sin(u * Math.PI * r * 1.4); } }),
};
const MOVES = {
  hop: r => ({ h: r, f: () => {} }), sway: r => ({ f: (u, P) => { P.roll = (P.roll || 0) + 5 * Math.sin(u * Math.PI * r * .6); P.shift = .04 * Math.sin(u * Math.PI * r * .6); } }),
  dip: r => ({ f: (u, P) => { P.drop = (P.drop || 0) + .05 * Math.abs(Math.sin(u * Math.PI * r * .7)); } }), nod: r => ({ f: (u, P) => { P.nod = (P.nod || 0) + 9 * Math.max(0, Math.sin(u * Math.PI * r)); } }),
  twist: r => ({ f: (u, P) => { P.tw = 9 * Math.sin(u * Math.PI * r * .7); } }), laugh: r => ({ f: (u, P) => { P.pitch = (P.pitch || 0) - 5 + 2 * Math.sin(u * Math.PI * 5); P.nod = (P.nod || 0) - 6; } }),
};
const GLAD = ['cheer', 'laugh', 'haha', 'open', 'star', 'grin', 'yah', 'smile', 'wink', 'warm', 'bold', 'proud'];
export const COMBOS = Object.keys(HANDS).flatMap(a => Object.keys(MOVES).map(b => a + '+' + b));
export function mateCard(name, r = Math.random) {
  const [a, b] = name.split('+'), q = 1.6 + r() * 1.0, X = HANDS[a](q), Y = MOVES[b](q), h = []; if (Y.h) for (let t = .15 + r() * .2; t < 7; t += .52 + r() * .22) h.push([t, .06 + r() * .10]); const n = Math.floor(r() * GLAD.length);
  return { T: 99, k: [[0, .26, { a: X.on[0], b: X.on[1] }]], h, f: (u, P) => { Y.f(u, P); X.f(u, P); }, e: [0, 1, 2, 3, 4].map(i => [i * 1.35, GLAD[(n + i * 5) % GLAD.length]]) };
}


// Gentle dolly, then hold the hands and face in the frame for both poses.
for (const [i, angle] of [14, -16, 6, -8].entries()) {
  CAM['portrait' + i] = { fr: 'u', cut: 1, a: [angle, angle * .2],
    r: [2.1, 1.8], y: [1.48, 1.5], f: [1.08, .84], b: [.57, .46], k: 3 };
}
kin(TAKE, STYLE);
