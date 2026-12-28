import { acknowledgements } from './acknowledge.js';
import { encore, ENCORE } from './encore.js';
import { portraits } from './portraits.js';
// Everybody celebrates in her own way, and nobody else does it like her. The ideas come from what they are called and what they are known for on the court:
// 陳颯 is a cannon and a gust of wind, 林曜晴 the sun, 方小羽 a feather, 葉知夏 a summer leaf ... Every player goes through her own list, one after the other, never the same twice in a match.
// (how a line is read: see signs.js)
import { sign } from './signs.js';
import { ARM, SOLO } from './joy.js';

const W = {
  // ---------------- 港灣颶風 ----------------
  ace: { keep: ['sky', 'stomp', 'boxing', 'joy'], // the cannon that breaks walls
    cannon: '0 lo.f.fist hip d.12 w-20 p8 @grit | .5 fr.d.fist - /.09 w20 d.04 f.1 @kiai | .82 fr.u.five - /.20 @yah | 1.9 hh.c.fist:32,0,75 hip p-4 w0 f0 d0 @bold | 2.8 hh.c.fist:32,0,75 hip n-8 @grin',
    first: '0 ch.U.one hip n6 p5 @burn | .5 up.u.one - /.14 p-6 n-10 ^.12 @roar | 1.45 up.u.one - +wag15x1.3 @cheer | 2.45 ch.v.thumb hip p-4 n0 +push.02x2 @bold',
    blast: '0 ct.c.fist ct.c.fist d.1 p12 n10 @focus | .6 wd.T.five wd.T.five /.1 d0 p-8 n-10 ^.18 +flutB14x7 @roar | 1.95 ch.c.fist hip p0 n0 @burn | 2.8 ch.c.fist hip n-6 @grin',
    wall: '0 ch.u.flat ch.u.flat p-4 @grit | .42 fr.u.five fr.u.five /.1 p12 f.12 @kiai | .82 ch.u.flat ch.u.flat /.16 p-3 | 1.18 fr.u.five fr.u.five /.1 p14 @kiai | 1.85 wd.T.fist wd.T.fist p-7 n-8 f0 @roar',
    thumbself: '0 mo.c.thumb hip t7 n4 @cocky | .5 mo.c.thumb hip /.12 +shake.03x2 | 1.05 ch.v.thumb hip /.18 p-6 t-5 +push.022x2.2 @bold | 2.1 up.u.thumb hip r4 @cheer',
    gust: '0 sh.c.five hang w-26 p6 u-14 @focus | .55 sd.x.five hang /.2 w26 r-6 u20 +flut12x5 @yah | 1.35 sh.c.five hang w-22 r4 u-14 | 1.75 sd.x.five wd.T.five /.18 w20 p-6 u0 +flutB12x5 @star',
    four: '0 bf.u.four hip t7 @grin | .7 fc.u.four hip /.16 p7 @bold | 1.4 up.u.four hip ^.1 p-4 +wag13x1.2 @cheer | 2.5 ch.c.fist hip n-4 @proud',
    fuse: '0 fl.A.fist bf.u.pinch n10 p6 @tongue | .55 fl.A.fist fl.a.pinch +flutB6x9 @hurry | 1.45 er.i.flat er.i.flat /.14 d.14 p12 n14 @teary | 2.05 wd.T.five wd.T.five /.1 d0 p-9 n-10 ^.2 @roar',
  },
  setter: { keep: ['salute', 'phone', 'thumb'], // the sun of the team, and its conductor
    heart: '0 hr.l.small hr.l.small n5 @warm | 1.0 hr.l.small hr.l.small +pumpB.012x2.2 t6 @star | 2.3 hr.l.small hr.l.small t-6 n0 @wink',
    sunrise: '0 ct.a.arch ct.a.arch n10 d.08 @calm | .55 ov.t.arch ov.t.arch /.5 n-10 d0 @smile | 1.3 ov.t.arch ov.t.arch +sway5x.6 @star | 2.45 hi.T.five hi.T.five +flutB9x5 @laugh',
    baton: '0 hi.t.pinch lo.a.soft @focus | .4 fc.t.pinch lo.a.soft +circ.075x1.35 @smile | 1.75 hi.t.pinch hi.t.soft /.2 n-6 @open | 2.3 ch.c.fist ch.c.fist /.12 n12 @proud | 2.8 sd.Y.flat hip n-3 p8 @wink',
    shush: '0 cn.i.one hip t8 n5 @wink | .9 cn.i.one hip +push.012x1.6 @smirk | 1.7 er.f.five hip /.2 u14 t-5 @grin | 2.5 cn.i.one hip u0 t6 @wink',
    second: '0 fh.p.soft hip t-6 @oh | .5 fh.p.soft hip +nodh22x1.5 @smirk | 1.3 fr.n.five hip /.14 p6 @cocky | 1.9 mo.c.cup hip p0 t8 @star | 2.7 mo.c.cup hip t-4 n4 @haha',
    map: '0 fl.D.flat fc.d.one n14 p6 @think | .5 fl.D.flat fc.d.one +shakeB.03x1.5 @focus | 1.35 tp.i.one hip n0 t7 @bold | 2.1 tp.i.one hip +push.012x2 @wink',
    shade: '0 fo.a.flat hip n-8 u20 @oh | .8 fo.a.flat hip u-22 /.5 @think | 1.7 up.u.open hip u0 n-4 +wag22x1.4 @laugh | 2.7 hip hip @smile',
    toss: '0 fl.D.cup fl.D.cup d.12 n6 @focus | .45 up.t.five up.t.five /.12 d0 n-14 p-5 ^.08 @yah | 1.35 fr.D.flat hh.c.flat n4 p10 @warm | 2.4 hip hip t6 @grin',
    window: '0 wn.t.five wn.t.five n-10 @focus | .6 wn.t.five wn.t.five +look12x.7 @think | 1.6 up.t.five up.t.five /.14 n-12 ^.10 @yah | 2.4 fr.t.soft hip p5 n0 @wink',
  },
  quick: { keep: ['rocket', 'spin', 'plane', 'starjump'], // a little feather, faster than the clock
    bird: '0 ct.w.five:24 ct.w.five:24 @smile | .3 cu.w.five:24 cu.w.five:24 +flutB26x3.2 n-4 @open | 1.2 hi.w.five hi.w.five /.7 +flutB26x3.6 n-14 @star | 2.4 wd.Y.open wd.Y.open +wagB14x2 @laugh',
    zero: '0 ch.a.fist fl.a.flat n14 @focus | .45 ch.a.fist fl.a.flat +push.01x3 n16 @hurry | 1.15 fc.u.ok hip /.14 n0 p5 t6 @wink | 2.0 up.u.ok up.u.ok ^.16 n-6 @cheer',
    feather: '0 hi.a.pinch hip n-12 @smile | .6 fl.a.soft hip /1.1 +shake.09x1.3 n10 @warm | 1.8 fl.D.flat fl.D.flat /.2 n12 @oh | 2.35 mo.j.flat mo.j.flat n-6 p6 @star',
    seven: '0 bf.u.five bf.u.two @grin | .6 fh.u.five fh.u.two /.18 p7 ^.1 @cheer | 1.25 bf.u.five bf.u.two /.21 +pumpB.02x3 | 1.9 hi.u.five hi.u.two p-4 +wagB9x1.6 @laugh',
    swoosh: '0 sh.c.flat hang u-24 w-18 @focus | .4 sd.x.flat hang /.1 u24 w22 @yah | .85 sh.c.flat sd.x.flat /.12 u-24 w-22 | 1.3 sd.x.flat sh.c.flat /.12 u24 w22 @haha | 1.8 hip up.u.two u0 w0 ^.14 @cheer',
    hatch: '0 ck.i.fist ck.i.fist d.2 p14 n16 @shy | .75 bf.u.five bf.u.five /.1 d0 p-4 n-4 ^.14 +flutB12x6 @yah | 1.8 ck.i.flat ck.i.flat t8 +sway5x1.2 @star',
    ticker: '0 fc.u.one hip @smile | .3 fc.u.one hip +wag34x2 t0 @tongue | 1.4 fc.u.one hip +wag34x3.4 @hurry | 2.1 up.u.fist up.u.fist /.12 ^.2 n-8 @roar',
    peck: '0 mo.e.pinch hip n8 @tongue | .4 mo.e.pinch hip +push.02x3 +nods10x3 @smile | 1.4 bf.f.pinch bf.f.pinch +pushM.03x2.4 t6 @haha | 2.5 sd.X.five sd.X.five +pumpB.08x2.2 @open',
  },
  lefty: { keep: ['bigwave', 'armwave', 'wag'], // a leaf in summer; the left hand that bends the ball
    leaf: '0 up.a.soft hip n-10 u8 @calm | .5 lo.a.soft hip /1.6 +shake.12x.95 n10 u0 @warm | 2.3 fl.D.soft hip /.22 n8 @smile | 2.8 fl.D.soft hip t6 n-2 @wink',
    curve: '0 sh.c.duo hip w-20 @focus | .45 fh.p.duo hip /.35 w0 u6 @bold | .9 sd.x.duo hip /.35 w22 u22 @smirk | 1.6 ch.i.duo hip /.2 w0 u0 n6 @cool | 2.1 fc.p.duo hip /.12 p5 @wink',
    southpaw: '0 bf.U.five hip n4 u10 @oh | .7 bf.u.five hip /.18 u0 @smile | 1.25 bf.u.five hip +wag14x1.4 | 2.1 bf.u.fist hip /.14 +pump.03x2 @bold',
    wand: '0 fh.t.pinch fl.A.five n4 @think | .4 fh.t.pinch fl.A.five +circ.06x1.5 @smile | 1.4 fl.p.pinch fl.A.five /.12 n10 @focus | 1.75 fl.p.pinch fl.t.five /.12 +flutB16x6 n-2 @star | 2.7 fh.t.pinch hip t7 @wink',
    fan: '0 bf.i.four hip t6 @bored | .4 bf.i.four hip +wag16x2 n-6 @relief | 1.5 ck.v.four hip /.2 t8 @smirk | 2.2 fl.d.four hip /.2 p5 @cool',
    nine: '0 bf.u.four fc.u.five @calm | .6 fc.u.four fc.u.five /.16 p5 @smile | 1.3 ch.U.four ch.U.five /.18 t6 @wink | 2.0 wd.T.four wd.T.five p-5 @laugh',
    cicada: '0 er.o.five er.o.five n4 @smile | .4 er.o.five er.o.five +flutB12x8 t8 @tongue | 1.3 er.o.five er.o.five +flutB12x8 t-8 @haha | 2.2 hi.U.soft hip n-6 @relief',
    straw: '0 mo.i.pinch fl.f.grip n12 @smile | .6 mo.i.pinch fl.f.grip +nods6x1.2 @warm | 1.6 hi.u.five fl.f.grip /.2 n-10 p-6 @relief | 2.4 ck.c.five hip n0 t6 @wink',
  },
  elegant: { keep: ['encore', 'cheerA', 'kiss'], // the moon and the ballet
    moon: '0 lo.D.soft ov.t.soft n-4 r-4 @calm | .5 fl.A.arch ov.t.arch /.5 r-7 t8 @warm | 1.5 fl.A.arch ov.t.arch +sway4x.5 @smile | 2.5 fr.D.soft hip r0 t-5 @wink',
    arc: '0 up.u.flat hip n-8 u10 @focus | .5 sh.c.soft hip /.45 n4 u-20 w-16 @cool | 1.2 sh.c.soft hip u-10 @smug | 1.8 sd.X.soft hip /.3 u12 w12 @proud | 2.6 hip hip t6 u0 w0 @smirk',
    pirou: '0 ct.A.soft ct.A.soft d.08 @calm | .5 ov.t.soft ov.t.soft /.5 d0 n-6 @smile | 1.4 sd.X.soft ov.t.soft /.45 r5 u14 @warm | 2.3 sd.X.soft sd.X.soft /.4 r0 u0 p8 n6 @proud',
    veil: '0 mo.c.flat hip u16 t6 @shy | .8 mo.c.flat hip t-6 u-10 @wink | 1.5 sd.x.soft hip /.35 u0 t0 @open | 2.3 sd.x.soft hip +flut8x2 t6 @smile',
    pearls: '0 er.i.pinch hip t8 u14 @cool | .8 er.i.pinch hip +shake.01x2 @smug | 1.5 er.i.pinch er.i.pinch t0 u0 n-5 @smile | 2.3 fr.D.pinch hip p6 @wink',
    eleven: '0 ch.i.one ch.i.one n3 @calm | .7 fc.u.one fc.u.one /.25 @smile | 1.3 fc.u.one fc.u.one +sway6x.9 @warm | 2.2 fc.t.one fc.t.one /.2 t8 @wink',
    chiffon: '0 dn.X.soft up.t.soft r8 u-10 @calm | .8 up.t.soft dn.X.soft /.5 r-8 u10 @warm | 1.7 dn.X.soft up.t.soft /.5 r8 u-10 @smile | 2.6 hh.c.flat dn.X.soft r0 u0 n8 @proud',
    fingertip: '0 cn.a.flat:5 hip n-7 t7 u-12 @smug | .9 cn.a.flat:5 cn.a.flat:5 t0 u0 n-3 @cool | 1.7 cn.a.flat:5 cn.a.flat:5 t8 +sway3x.8 @smile | 2.5 fc.n.soft hip p5 @smirk',
  },
  tower: { keep: ['barbell', 'muscle'], // the silver wall
    nod: '0 hip hang n-4 @calm | .45 hip hang n15 @smile | .83 hip hang n-3 @warm | 1.43 hip hang n12 @proud | 1.88 hip hang n-2 @smile',
    height: '0 lo.a.flat hip n10 @bored | .5 tt.a.flat hip /.4 n-4 @cool | 1.2 up.a.flat hip /.35 n-14 @proud | 2.1 up.a.flat hip +pump.02x2 @smirk | 2.8 hip hip n4 @cool',
    halt: '0 ch.u.flat hang p-3 @calm | .45 fr.u.flat hang /.1 p6 f.1 @glare | 1.4 fr.u.flat fr.u.flat /.1 @cool | 2.3 rb.c.fist hip p-4 f0 @smug',
    bricks: '0 fl.a.flat fl.a.flat n12 @focus | .35 ct.a.flat fl.a.flat /.16 | .7 ct.a.flat cu.a.flat /.16 n6 | 1.05 cu.a.flat hi.a.flat /.16 n-2 | 1.4 up.a.flat hi.a.flat /.16 n-10 @proud | 2.1 fc.u.flat fc.u.flat /.14 n0 p5 @bold',
    frost: '0 fc.t.soft hip n6 @cool | .45 mo.j.soft hip n8 p3 @huff | 1.3 fr.q.five hip /.3 +flut9x4 n-3 @smirk | 2.3 fr.u.fist hip /.1 p4 @glare',
    fence: '0 cu.o.flat cu.o.flat d.06 @calm | .4 up.u.flat up.u.flat /.14 d0 n-8 @grit | 1.1 up.u.flat up.u.flat +shakeM.05x1.4 @glare | 2.0 dn.X.flat dn.X.flat /.2 n5 @cool',
    twelve: '0 ch.U.one ch.U.two n5 @bored | .6 bf.u.one bf.u.two /.2 n0 @calm | 1.3 fc.u.one fc.u.two /.2 p4 @smirk | 2.2 fc.u.one fc.u.two t6 @grin',
    lid: '0 up.d.flat hip n-6 @cool | .5 lo.d.flat hip /.12 d.06 n12 p8 @kiai | 1.2 lo.d.flat hip +pump.02x2.4 n10 @smug | 2.1 ch.u.flat hip d0 n-4 p0 +wag12x1.4 @tongue',
    yawn: '0 hang hang n-10 p-5 @oh | .9 up.v.fist wd.v.fist /.6 n-14 p-9 @relief | 1.9 nape hip n0 p0 t8 @bored | 2.7 nape hip t4 @smirk',
  },
  libero: { keep: ['rollup', 'cheeks'], // a little bell, a swallow close to the ground
    ring: '0 hang hang d.12 @smile | .4 hi.u.five hang ^.17 d0 @yah | 1.2 hi.u.five hip +wag12x1.6 @laugh | 2.5 hip hang @warm',
    bell: '0 hi.t.grip hip @smile | .3 hi.t.grip hip +wag28x2.4 t5 @open | 1.4 hi.t.grip hi.t.grip +wagM28x2.8 t-5 @laugh | 2.5 bf.w.grip hip +wag22x3 u14 t8 @star',
    swallow: '0 sh.a.flat:0,-16,30 hip d.06 @focus | .45 sd.X.flat hip /.5 r-10 u18 @smile | 1.1 sh.a.flat:0,-16,30 hip /.5 r9 u-14 d.12 @open | 1.8 up.t.flat hip /.35 r0 u0 d0 n-10 ^.12 @cheer | 2.6 hip hip @haha',
    jingle: '0 up.u.five up.u.five @open | .25 up.u.five up.u.five +flutB20x5 +sway6x1.2 @haha | 1.3 fl.d.five fl.d.five /.9 +flutB20x5 n8 @smile | 2.4 bf.o.five bf.o.five /.16 n0 t7 +flutB16x6 @star',
    floor: '0 lo.d.flat lo.d.flat d.22 p18 n-12 @grit | .5 lo.d.flat lo.d.flat d.26 p22 +pumpM.05x3 @burn | 1.4 up.u.five up.u.five /.13 d0 p-6 n-8 ^.24 @yah | 2.4 bf.u.two bf.u.two t7 @tongue',
    tiny: '0 bf.f.pinch hip t8 @smirk | .6 fc.f.pinch hip p5 +push.015x2 @tongue | 1.4 up.T.five up.T.five /.14 p-6 n-8 ^.14 @roar | 2.4 fc.f.pinch hip t-7 p3 @wink',
    two: '0 ey.v.two hip t7 @wink | .7 ey.v.two hip /.14 t-7 +shake.02x2 @haha | 1.5 bf.u.two dn.f.fist /.16 +wag14x2.2 ^.1 @cheer | 2.5 bf.u.two hip t6 @star',
    catchme: '0 ck.c.one hip t10 @tongue | .8 fc.D.one hip /.16 p4 +nodh24x2.2 @cocky | 1.9 ck.c.one hip t-8 @wink | 2.6 hi.w.five hip +wag22x2 @laugh',
    windup: '0 er.f.pinch hip u10 @bored | .4 er.f.pinch hip +turn.04x2.2 @hurry | 1.3 yes yes /.1 u0 p6 +bob.05x3.2 +twist10x3.2 @haha | 2.3 hi.u.five hi.u.five ^.16 p-3 @yah',
  },
  // ---------------- on the bench of 港灣颶風 ----------------
  xia: { keep: [], // the sea wind; her serve floats
    surf: '0 lo.a.flat hip n8 @calm | .5 fl.d.five hip /.3 ~wave1x1.4 n4 @smile | 1.3 sd.x.five hip /.35 ~wave1x2 w10 u10 @open | 2.3 hi.u.five hip /.2 w0 u0 n-4 +wag15x1.6 @laugh',
    shell: '0 fl.D.cup fl.D.cup n14 @oh | .7 er.c.cup hip /.3 t8 u10 n0 @calm | 1.5 er.c.cup hip t11 +sway3x.8 @relief | 2.6 fr.D.cup hip t0 u0 p6 @smile',
    floater: '0 fl.A.flat hip n8 @focus | .4 fh.A.flat hip /.5 +shake.05x1.6 n-4 @oh | 1.5 hi.A.flat hip /.5 +shake.06x1.8 n-10 @star | 2.5 bf.u.duo hip n0 t6 @wink',
    paddle: '0 sh.c.fist fl.c.fist w-16 d.06 @focus | .45 fl.c.fist sh.c.fist /.25 w16 | .9 sh.c.fist fl.c.fist /.25 w-16 | 1.35 fl.c.fist sh.c.fist /.25 w16 @grit | 1.95 up.u.fist up.u.fist /.14 w0 d0 n-8 ^.1 @cheer',
    gull: '0 wd.Y.flat wd.Y.flat p8 n-4 @smile | .3 wd.Y.flat wd.Y.flat +flutB9x2.2 r6 | 1.2 wd.Y.flat wd.Y.flat +flutB9x2.2 r-6 @open | 2.2 bf.f.beak hip p0 r0 ~talk1x4 @haha',
    fishing: '0 ch.c.fist ct.c.fist p-4 @focus | .4 ch.c.fist ct.c.fist +pushM.03x2.6 n8 @grit | 1.35 hi.t.fist fh.t.fist /.12 p-10 n-8 @yah | 2.2 fl.i.flat fl.i.flat /.2 p0 n8 @oh | 2.7 wd.i.flat wd.i.flat /.2 n-4 @laugh',
    eight8: '0 bf.i.fist bf.i.fist t6 @smile | .6 bf.u.five bf.u.three /.2 p5 t0 | 1.2 bf.u.five bf.u.three +wagB10x1.6 @cheer | 2.2 hi.u.five hi.u.three ^.1 n-6 p0 @laugh',
    breeze: '0 nape hip n-8 t8 @relief | .9 sd.x.soft hip /.5 n-6 t-4 @calm | 1.7 sd.X.five sd.X.five /.4 n-10 t0 ~waveB.8x1.2 @smile | 2.7 hh.c.flat hip n4 @warm',
    splash: '0 lo.n.cup lo.n.cup d.12 p14 n8 @grin | .5 up.T.five up.T.five /.12 d0 p-6 n-10 ~wigB1x4 @laugh | 1.4 fc.n.five fc.n.five /.5 ~wigB1x4 n0 p0 | 2.2 ck.i.flat ck.i.flat t8 @haha',
  },
  han: { keep: [], // the cliff; says little
    plank: '0 fc.n.two ch.a.flat n8 ~walk1x2.2 @bored | 1.3 fl.n.two ch.a.flat /.16 n14 @oh | 2.0 yes hip n-3 @smirk',
    door: '0 sd.i.flat sd.i.flat n-2 @calm | .5 ch.i.flat:10,0,45 ch.i.flat:10,0,45 /.1 p6 @glare | 1.3 ch.i.flat:10,0,45 ch.i.flat:10,0,45 @grit | 2.0 rb.c.fist:15,0,40 hip:12,0,0 /.36 p-3 n0 @cool',
    boulder: '0 bf.c.fist hip n3 @cool | .5 bf.c.fist hip +shake.01x8 @grit | 1.1 fl.d.fist hip /.1 d.08 p8 @kiai | 1.9 fl.D.five hip /.3 d0 p0 n6 @calm | 2.6 hip hip n0 @proud',
    twofinger: '0 tp.a.duo hip @cool | .6 fr.u.duo hip /.14 t5 @smirk | 1.5 hip hip /.3 t0 n-3 @proud',
    fifteen: '0 ch.U.one ch.U.five n5 @cool | .7 fc.u.one fc.u.five /.2 p4 @glare | 1.5 fc.u.one fc.u.five +pumpB.015x2 | 2.3 hip hip p0 n-3 @proud',
    shove2: '0 rb.c.flat rb.c.flat d.05 @focus | .4 fr.p.flat fr.p.flat /.1 p8 d0 f.06 @kiai | 1.1 rb.c.flat rb.c.flat /.2 p0 f0 | 1.5 fr.p.flat fr.p.flat /.1 p8 f.06 @kiai | 2.3 hip hip p0 f0 @cool',
    watching: '0 ck.v.two hip n3 @glare | .8 fr.f.duo hip /.18 p5 | 1.5 ck.v.two hip /.2 p0 | 2.2 fr.f.duo hip /.16 p6 @smirk',
    mist: '0 dn.X.flat dn.X.flat n-6 @calm | .7 ov.a.flat ov.a.flat /.7 n-12 @relief | 1.9 dn.X.flat dn.X.flat /.6 n2 @calm | 2.7 hh.c.flat hip n8 @warm',
    chalk: '0 ct.a.flat:13 ct.A.flat:13 n10 @focus | .3 ct.a.flat:13 ct.A.flat:13 +pushM.03x3 | 1.2 fr.u.five fr.u.five /.2 n0 p3 ~starB1x2 @cool | 2.2 hip hip p-2 @smug',
  },
  tang: { keep: [], // sweets and tricks
    cheek: '0 ck.i.fist hip t7 @tongue | .5 ck.i.fist hip +push.012x3 @smile | 1.3 fr.D.five hip /.16 p5 t0 @open | 2.1 mo.e.pinch hip t8 n3 @haha',
    jackbox: '0 ct.h.flat ct.h.flat n10 @grin | .5 ct.h.flat ct.h.flat +shake.02x5 @tongue | 1.1 up.T.five up.T.five /.1 p-6 n-8 ^.14 @haha | 2.2 mo.j.flat:12 mo.j.flat:12 n4 t7 p0 @haha',
    whichhand: '0 lo.D.fist:95,0,50 lo.D.fist:95,0,50 n-2 @smirk | .6 fr.D.fist lo.D.fist:95,0,50 /.28 @grin | 1.2 lo.D.fist:95,0,50 fr.D.fist /.28 @tongue | 1.8 fr.D.five fr.D.five /.16 p6 @haha | 2.6 hip hip t8 p0 @wink',
    looky: '0 fr.f.one hip u0 @open | .5 sd.x.one hip /.12 u24 @tongue | 1.1 sh.c.one hip /.18 u-22 | 1.7 up.u.one hip /.16 u0 n-12 @haha | 2.4 bf.u.two hip t7 n0 @wink',
    tenten: '0 bf.u.fist hip @grin | .5 bf.u.fist hip +wag16x2 @tongue | 1.4 fc.u.one bf.i.ok /.16 p5 @open | 2.3 fc.u.one bf.i.ok t8 @wink',
    ghosty: '0 ch.n.soft ch.n.soft t8 n6 @blank | .7 ch.n.soft ch.n.soft /.4 t-8 +sway5x.9 @tongue | 1.7 up.T.five up.T.five /.1 p8 n-4 t0 @haha | 2.6 hip hip p0 t6 @grin',
    lolly: '0 mo.i.one hip n3 @tongue | .5 mo.i.one hip +circ.012x1.6 @warm | 1.4 up.u.one hip /.2 n-8 @star | 2.2 up.u.one hip +wag15x2 @laugh',
    gum: '0 mo.e.pinch hip @focus | .5 ct.i.cup ct.i.cup /.3 n-2 @huff | 1.2 cu.i.five cu.i.five /.6 n-4 @huff | 2.0 up.T.five up.T.five /.09 p-5 @shock | 2.6 mo.a.flat hip t8 p0 @haha',
    wrapper: '0 ct.i.pinch ct.i.pinch n10 @focus | .4 ct.i.pinch ct.i.pinch +twist8x1.6 @smile | 1.2 sd.i.pinch sd.i.pinch /.14 n0 @open | 1.9 fr.D.flat hip /.2 p7 @smile | 2.6 ch.c.fist hip p0 t7 @tongue',
  },
  // ---------------- 鐵壁鋼構 ----------------
  i_goggle: { keep: ['specsup', 'scope'], // she calculates
    abacus: '0 fl.d.claw ct.A.flat n14 @focus | .3 fl.d.claw ct.A.flat +flut16x5 +shake.05x1.6 @think | 1.4 fl.p.pinch ct.A.flat /.14 +shake.04x3 n8 @focus | 2.2 hh.i.flat hip n-4 t6 @proud',
    tick: '0 fh.p.one hip n0 @cool | .35 fl.p.one hip /.16 | .55 hi.p.one hip /.2 r-4 @proud | 1.5 hip hip r0 n8 @smug | 2.4 hip hip n-5 t6 @grin',
    frame: '0 ck.T.gun ck.T.gun n4 @think | .7 ck.T.gun ck.T.gun +sway5x.7 @focus | 1.6 fc.T.gun fc.T.gun /.2 p5 @smile | 2.3 ck.T.gun hip t6 p0 @wink',
    chalk: '0 fh.p.pinch hip u10 @calm | .3 fh.p.pinch hip +shake.11x1.1 @focus | 1.2 fl.p.pinch hip /.14 | 1.5 fl.p.pinch hip +shake.09x1.4 | 2.3 ch.a.flat ch.D.flat /.16 u0 n8 +pushM.03x3 @phew',
    three: '0 bf.u.three hip t-6 @cool | .7 bf.u.three hip +wag22x.9 @think | 1.5 fc.u.three hip /.2 p5 @smile | 2.2 fc.u.three hip +nodh14x1.4 t5 @smirk',
    antenna: '0 tp.i.duo tp.i.duo n8 @focus | .5 tp.i.duo tp.i.duo +sway3x1.5 @think | 1.4 an.T.duo an.T.duo /.14 n-6 @star | 2.3 an.T.duo an.T.duo t8 n0 @bold',
    herb: '0 rb.a.grip ct.A.cup n14 @focus | .3 rb.a.grip ct.A.cup +circ.035x2.2 | 1.4 ct.j.cup ct.j.cup /.25 n12 @relief | 2.3 ct.j.cup ct.j.cup t7 n0 @smile',
    plan: '0 fl.D.flat fc.d.duo n14 @think | .4 fl.D.flat fc.d.duo +pushB.025x2 @focus | 1.2 ct.c.flat ct.c.flat /.2 n4 @smug | 2.0 cn.v.fist hip t8 n0 @smirk',
  },
  i_cannon: { keep: ['burst', 'drums'], // an angry wave, and a horse that will not stop
    reins: '0 ct.f.grip ct.f.grip d.12 p8 @burn | .3 ct.f.grip ct.f.grip +pumpB.05x3 +bob.07x3 @yah | 1.7 up.t.grip ct.f.grip /.14 +circ.06x2.2 p-4 @roar | 2.7 hip ct.f.grip d0 p0 @grin',
    wave: '0 dn.X.soft dn.X.soft d.1 r-6 @grit | .4 fr.a.five sd.X.five /.3 r6 +flutB14x4 @yah | 1.0 sd.X.five fr.a.five /.3 r-6 | 1.6 wd.w.flat wd.w.flat /.22 r0 d0 n-8 ^.16 +flutB14x6 @roar | 2.6 hip hip @grin',
    knuckles: '0 ct.c.fist ct.c.flat n10 p8 @glare | .3 ct.c.fist ct.c.flat +pushM.05x2.4 @grit | 1.3 fr.c.fist bf.i.fist /.09 p12 w16 @kiai | 2.1 bf.i.fist bf.i.fist w0 p-3 @burn',
    eight: '0 fc.u.fist fc.u.fist @bold | .5 fc.u.five fc.u.three /.14 p6 @yah | 1.2 fc.u.five fc.u.three +pumpB.03x2.6 | 2.0 wd.T.five wd.T.three p-6 n-6 ^.12 @roar',
    morning: '0 ck.c.fist ck.c.fist n14 p10 d.08 @calm | .7 wd.w.fist wd.w.fist /.4 n-10 p-8 d0 @relief | 1.6 sd.x.five sd.x.five /.25 @open | 2.3 ch.u.fist ch.u.fist n0 p0 +pumpB.03x2.4 @warm',
    tide: '0 fl.d.flat fl.d.flat d.16 n6 @calm | .6 fh.D.five fh.D.five /.8 d0 n-10 p-5 +flutB10x4 @burn | 1.6 fl.d.fist fl.d.fist /.1 d.12 p12 @kiai | 2.4 up.u.fist hip d0 p-4 @roar',
    neigh: '0 hi.a.claw hi.a.claw @grit | .3 hi.a.claw hi.a.claw +turnM.07x2.2 n-8 p-6 @roar | 1.5 nape hip t9 p0 n0 +twist8x1.6 @haha | 2.5 hip hip /.36 t0 @grin',
    chop: '0 up.f.flat hip n-4 @focus | .4 fl.f.flat hip /.1 p12 n6 d.08 @kiai | .9 up.f.flat up.f.flat /.2 p-4 n-6 d0 | 1.35 fl.f.flat fl.f.flat /.1 p14 d.1 @roar | 2.2 ch.i.fist ch.i.fist d0 p0 @bold',
  },
  i_wall: { keep: ['pound', 'crest'], // three rocks in her name
    stones: '0 fl.a.fist ct.c.fist n10 @calm | .4 ct.a.fist ct.c.fist /.16 | .8 cu.a.fist ct.c.fist /.16 n4 | 1.2 hi.a.fist cu.c.fist /.2 n-6 @proud | 2.0 yes yes /.12 p8 @burn',
    shutter: '0 up.a.flat up.a.flat n-8 @cool | .5 lo.a.flat lo.a.flat /.35 n10 d.08 @glare | 1.2 lo.a.flat lo.a.flat n-2 @smug | 2.0 fr.a.fist hip /.12 d0 p5 @glare',
    anvil: '0 up.f.grip fl.D.fist @grit | .35 fl.d.grip fl.D.fist /.09 p10 @kiai | .7 up.f.grip fl.D.fist /.2 p-3 | 1.1 fl.d.grip fl.D.fist /.09 p12 @kiai | 1.8 tp.a.flat hip p0 n-4 @phew | 2.6 hip hip @cool',
    shield: '0 lo.i.fist lo.i.fist @calm | .4 cu.i.fist:10 cu.i.fist:10 /.1 d.1 p6 @glare | 1.0 cu.i.fist:10 cu.i.fist:10 @grit | 1.7 sd.x.fist sd.x.fist /.1 d0 p-6 @roar | 2.6 hip hip n4 @cool',
    five: '0 fh.u.five hip /.12 p6 @glare | .8 ch.u.five hip | 1.2 ch.u.five fr.u.fist /.12 @bold | 2.0 up.u.five up.u.fist n-6 p-4 @roar',
    beckon: '0 fr.D.four hip p4 @glare | .35 fr.D.four hip +nodh26x1.7 @smirk | 1.6 ch.i.fist hip /.14 p6 @cool | 2.6 hip hip p0 n-5 @smug',
    crack: '0 ct.a.fist ct.A.flat n12 @cool | .4 ct.a.fist ct.A.flat +shakeM.012x6 @smirk | 1.1 ct.A.flat ct.a.fist /.2 t8 | 1.5 ct.A.flat ct.a.fist +shakeM.012x6 t-8 | 2.3 hip hip t0 n-4 @glare',
    ear: '0 er.i.one er.i.one n6 @bored | .8 er.i.one er.i.one +twist6x1.4 @tongue | 1.7 sd.Y.flat sd.Y.flat l.08 n-3 @smug | 2.6 hip hip l0 @cool',
  },
  i_violet: { keep: ['sweat', 'thanks'], // 沐: water
    rain: '0 up.m.five up.m.five n-12 @calm | .4 fl.m.five fl.m.five /1.0 +flutB18x6 n8 @smile | 1.5 bf.D.flat bf.D.flat /.2 n-14 @relief | 2.5 hh.c.flat hh.c.flat n6 @warm',
    wash: '0 ct.c.soft ct.c.soft n12 @focus | .2 ct.c.soft ct.c.soft +pushM.035x2.6 @smile | 1.2 fl.n.five fl.n.five /.12 +flutB16x7 n4 @open | 2.1 bf.U.five bf.U.five t6 n-3 @star',
    umbrella: '0 cu.i.grip hip @oh | .5 up.t.grip hip /.25 n-6 @smile | 1.1 up.t.grip hip +wag12x1.2 +sway5x.6 @warm | 2.2 up.t.grip fr.D.flat t6 @smile',
    drop: '0 fh.n.pinch fl.D.cup n6 @focus | .6 fh.n.five fl.D.cup /.08 | .8 fh.n.pinch fl.D.cup n10 | 1.3 mo.j.cup mo.j.cup /.25 n-8 @calm | 2.2 ck.c.soft hip n0 t5 @star',
    towel: '0 cu.U.grip cu.U.grip n-4 @phew | .4 cu.U.grip cu.U.grip +pumpM.045x1.8 +twist7x1.8 @relief | 1.4 ck.c.flat hip n10 | 1.9 fr.d.flat hip /.14 n-2 @smile | 2.6 hip hip t5 @warm',
    fifteen: '0 bf.u.one fc.u.fist @calm | .6 bf.u.one fc.u.five /.14 @smile | 1.3 up.u.one up.u.five /.2 ^.08 +wagB9x1.4 @cheer | 2.3 fc.u.one fc.u.five p4 @grin',
    bath: '0 sh.a.soft hip d.08 n4 @relief | .5 sh.a.soft hip +push.03x2 t8 | 1.2 hip sh.c.flat /.2 t-8 | 1.7 hip sh.c.flat +pushB.03x2 @smile | 2.4 bf.D.five bf.D.five d0 t0 n-8 @haha',
    lotus: '0 ct.h.arch ct.h.arch n10 @calm | .5 cu.t.arch cu.t.arch /.3 n0 | .9 jw.H.five jw.H.five /.4 n-4 +flutB5x2 @warm | 2.0 jw.H.five jw.H.five t7 @star',
  },
  i_wave: { keep: ['bigheart'], // 穗: an ear of rice
    give: '0 hr.l.small hr.l.small n8 p4 @warm | .8 hr.l.small hr.l.small /.3 +pushB.030x1.4 n0 p0 @star | 2.4 ck.v.flat ck.v.flat /.2 t7 @warm',
    harvest: '0 sd.a.grip fl.f.grip u-14 n8 @focus | .4 rb.a.grip fl.f.grip /.18 u8 | .8 sd.a.grip fl.f.grip /.25 u-14 | 1.2 rb.a.grip ct.f.grip /.18 u8 @burn | 1.9 up.i.grip ct.f.grip u0 n-8 @cheer',
    sow: '0 bl.n.pinch ct.A.cup n8 @smile | .4 sd.X.five ct.A.cup /.3 u16 +flut12x5 @warm | 1.0 bl.n.pinch ct.A.cup /.25 u0 | 1.4 fr.d.five ct.A.cup /.3 +flut12x5 | 2.2 fo.s.flat hip +shake.04x1.6 n4 @phew',
    bowl: '0 mo.e.duo ct.A.cup n12 @smile | .3 mo.e.duo ct.A.cup +push.03x3.2 @tongue | 1.5 bl.c.flat ct.A.cup /.2 n-6 p-4 @relief | 2.1 bl.c.flat hip +circ.03x1.2 @haha',
    sprout: '0 ov.i.flat ov.i.flat d.24 n10 p8 @shy | .7 ov.i.flat ov.i.flat /.6 d0 n-4 p0 | 1.4 ov.T.five ov.T.five /.16 n-8 @star | 2.1 ov.T.five ov.T.five +sway6x.8 @laugh',
    gold: '0 fl.D.cup ct.D.cup n12 @oh | .7 fl.D.cup ct.D.cup +pumpB.03x2 @star | 1.4 up.w.five up.w.five /.14 n-12 ^.1 +flutB12x5 @cheer | 2.4 ck.v.flat ck.v.flat t7 n0 @warm',
    crane17: '0 fl.f.beak bl.c.flat @smile | .5 up.a.beak dn.x.five /.45 n-6 @open | 1.1 up.a.beak dn.x.five +nodh18x1.6 @haha | 2.2 fr.d.beak dn.x.five /.2 p6 n0 @laugh',
    breeze: '0 sd.a.flat fr.a.flat u10 r4 @calm | .5 fr.a.flat sd.a.flat /.6 u-10 r-4 @warm | 1.2 sd.a.flat fr.a.flat /.6 u10 r4 +flutB6x2 | 2.0 ch.c.soft:60,0,40 ch.c.soft:60,0,40 u0 r0 n6 @smile',
    basket: '0 rb.c.soft hip u12 @smile | .5 fr.D.cup hip /.25 p8 u0 @warm | 1.2 fr.D.cup fr.D.cup /.15 +pumpB.02x2 @open | 2.2 tp.i.flat hip p0 +wag10x1.6 @laugh',
  },
  i_giant: { keep: ['hipslaugh', 'rally'], // 玥: a pearl between big fingers
    pearl: '0 fl.D.fist hip n12 @smile | .5 fl.D.five hip /.2 @oh | .9 fh.i.pinch hip /.25 n-6 @star | 1.6 fh.i.pinch hip +wag16x1.2 t6 @warm | 2.5 er.a.pinch hip /.25 n0 t9 @smile',
    polish: '0 rb.c.fist ch.w.claw n8 @focus | .2 rb.c.fist ch.w.claw +shake.03x3.4 | 1.2 mo.i.fist hip n4 @huff | 1.7 hi.w.fist hip /.2 n-8 @proud | 2.6 hip hip @grin',
    clam: '0 cu.a.flat rb.A.flat n8 @calm | .5 up.a.flat lo.A.flat /.25 n-4 @oh | 1.0 cu.a.flat rb.A.flat /.1 @tongue | 1.4 up.a.flat lo.A.flat /.25 @star | 2.2 cn.i.fist cn.i.fist t8 n0 @haha',
    tallclap: '0 up.i.five up.i.five n-6 @open | .3 ov.i.five ov.i.five /.12 +shakeB.035x2.4 @laugh | 1.5 sd.T.five sd.T.five /.2 p-6 @cheer | 2.4 hip hip p4 n4 @warm',
    thirteen: '0 ch.U.one ch.U.three @grin | .7 up.u.one up.u.three /.2 @cheer | 1.4 fc.u.one fc.u.three /.25 p6 @bold | 2.2 fc.u.one fc.u.three +sway5x1 @laugh',
    lift: '0 lo.D.grip lo.D.grip d.16 p10 @strain | .7 ch.U.grip ch.U.grip /.45 d.03 p-3 | 1.2 lo.D.grip lo.D.grip /.4 | 1.7 ch.U.grip ch.U.grip /.35 @grit | 2.5 bf.u.fist bf.u.fist p-5 d0 @roar',
    whale: '0 rb.a.flat rb.a.flat n8 @calm | .5 ov.u.flat ov.u.flat /.3 n-10 | .9 wd.w.five wd.w.five /.3 +flutB10x4 @cheer | 1.9 hip hip n0 +nods8x2 @laugh',
    giantwink: '0 gl.T.ok hip t8 @wink | .8 gl.T.ok gl.T.ok t0 n4 @oh | 1.5 gl.T.ok gl.T.ok u14 +look16x.8 @haha | 2.5 gl.T.ok hip /.34 u0 t-6 @grin',
  },
  i_libero: { keep: ['bouncy'], // 游: swimming
    crawl: '0 up.p.flat lo.d.flat p10 u10 @focus | .2 up.p.flat lo.d.flat +turnM.16x1.2 +twist14x1.2 @open | 1.7 up.t.flat up.t.flat /.2 p-3 n-6 @phew | 2.4 hip hip @grin',
    breast: '0 ct.f.flat ct.f.flat n4 @huff | .4 fr.d.flat fr.d.flat /.25 p8 | .75 sd.X.flat sd.X.flat /.3 p0 @oh | 1.15 ct.f.flat ct.f.flat /.25 @huff | 1.5 fr.d.flat fr.d.flat /.25 p8 | 1.9 sd.X.flat sd.X.flat /.3 p-3 @cheer | 2.6 hip hip @haha',
    bubbles: '0 ck.c.flat ck.c.flat n2 @huff | .8 fc.w.five fc.w.five /.14 +flutB14x6 @oh | 1.6 hi.U.five hi.U.five /.8 +flutB14x6 n-10 @star | 2.5 hip hip t6 @laugh',
    fish: '0 fc.f.flat hip @smile | .2 fc.f.flat hip +wag24x2.2 +shake.10x.8 u8 @tongue | 1.4 ck.o.flat ck.o.flat /.16 +flutB16x3 t7 @oh | 2.4 ck.o.flat ck.o.flat t-6 @wink',
    periscope: '0 cu.i.four rb.a.flat d.2 n4 @focus | .5 cu.i.four rb.a.flat d.06 /.4 +look26x.7 @think | 1.7 wd.u.five wd.u.five /.13 d0 n-6 ^.22 @haha | 2.6 bf.o.five hip +wag16x2 @open',
    poolside: '0 tt.a.claw tt.a.claw n4 @phew | .3 tt.a.claw tt.a.claw +twist14x2.6 @tongue | 1.2 fr.d.five fr.d.five /.12 +flutB16x7 @haha | 2.1 er.c.flat hip t12 n6 +nods8x2.4 @relief',
    backstroke: '0 up.o.flat lo.o.flat p-8 n-8 @relief | .2 up.o.flat lo.o.flat +turnM.18x.9 @calm | 1.7 nape wing /.25 @relief | 2.5 nape nape p-5 n-8 @grin',
    strap: '0 ck.f.pinch ck.f.pinch n6 @focus | .5 er.w.pinch er.w.pinch /.25 @grit | 1.0 bf.o.flat bf.o.flat /.1 n-5 @oh | 1.7 up.t.flat up.t.flat d.12 p10 n10 @focus | 2.5 hip hip /.40 d0 p0 n0 @grin',
  },
  // ---------------- 閃電宅配 ----------------
  b_shadow: { keep: ['dust', 'shrug'], // snow, and shadows on a wall
    fox: '0 fc.o.fox hip @cool | .5 fc.o.fox hip +wag12x2 t6 @smirk | 1.3 bf.o.fox bf.o.fox /.2 t-6 @wink | 2.2 fr.f.fox hip /.1 p6 t0 @tongue',
    snow: '0 up.m.five hip n-12 @calm | .5 fl.m.five hip /1.4 +flut15x3.4 n4 | 2.0 fc.D.five hip /.2 n10 @oh | 2.6 cl.c.soft hip /.2 n4 @shy',
    shiver: '0 ch.c.flat:45,0,80 ch.c.flat:45,0,80 n6 @teary | .5 ch.c.flat:45,0,80 ch.c.flat:45,0,80 +shakeM.010x9 @shy | 1.2 mo.h.cup:24,0,25 mo.h.cup:24,0,25 n8 @huff | 2.0 hip hip n-4 t5 @cool',
    crow: '0 cu.v.five:30 cu.v.five:30 n6 @cool | .3 cu.v.five:30 cu.v.five:30 +flutB24x3 @smirk | 1.4 hi.v.five hi.v.five /.6 +flutB24x3.4 n-8 @calm | 2.4 hip hip n5 @cool',
    vanish: '0 mo.c.five mo.c.five n4 @calm | .5 ey.v.five ey.v.five /.2 n12 @focus | 1.2 sd.Y.five sd.Y.five /.1 n-3 @cool | 2.1 hip hip t5 @smirk',
    snowball: '0 ct.D.cup cu.d.cup n10 @calm | .3 ct.D.cup cu.d.cup +circB.02x2.6 | 1.1 hi.o.grip hip /.25 r-4 u-8 n0 @smirk | 1.5 fr.d.five hip /.14 p8 u8 r0 @yah | 2.3 hip hip p0 u0 n4 @cool',
    globe: '0 ct.D.cup cu.a.cup n12 @calm | .4 ct.D.cup cu.a.cup +shakeB.02x5 @smile | 1.4 ct.D.cup up.m.five /.3 n4 +flutB12x4 @star | 2.4 ct.D.cup hip t7 @warm',
    two2: '0 pm.n.two fl.A.flat n12 @bored | .4 pm.n.two fl.A.flat +shake.045x1.1 +flut24x4 @smirk | 1.7 pm.n.two fl.A.flat +pump.05x2.6 | 2.4 hip hip n-3 @cool',
  },
  b_wave: { keep: ['sun'], // the wind, and a cup of tea
    tea: '0 ct.f.grip:9 ct.A.flat n6 @calm | .6 mo.e.grip cn.A.flat /.35 n-5 @relief | 1.4 ct.f.grip:9 ct.A.flat /.3 n3 @warm | 2.1 fr.f.grip ct.A.flat /.25 p7 @smile',
    folding: '0 ch.i.four hip @calm | .4 ch.w.five hip /.1 @cool | .8 bf.v.five hip /.25 +wag10x1.8 @smile | 1.8 mo.c.five hip /.25 u12 t6 @wink | 2.7 ch.i.four hip /.1 u0 t0 n5 @warm',
    kite: '0 ch.t.pinch fl.f.fist n-14 @smile | .3 hi.t.pinch fl.f.fist +pump.05x1.4 n-16 +look10x.5 @oh | 1.6 up.t.pinch cu.f.fist /.4 r6 @cheer | 2.5 hh.i.soft hip r0 n0 @warm',
    breeze14: '0 sd.a.soft dn.a.soft r7 @calm | .5 hi.a.soft sd.a.soft /.5 r-6 @warm | 1.0 sd.a.soft hi.a.soft /.5 r6 | 1.6 fc.D.soft fc.D.soft /.35 r0 n6 @smile | 2.5 hip hip n-3 @warm',
    jade: '0 fh.v.pinch hip n-6 @calm | .8 fh.v.pinch hip +wag18x.8 t6 @star | 1.7 ch.c.flat ch.c.flat /.25 t0 n10 @warm | 2.6 ch.c.flat ch.c.flat n0 @smile',
    bowknot: '0 ct.h.pinch ct.h.pinch n10 @focus | .4 ct.h.pinch ct.h.pinch +circB.02x2.2 | 1.0 sd.x.pinch sd.x.pinch /.25 n0 @smile | 1.7 nape hip t8 @warm | 2.6 hip hip t-4 @wink',
    leaves: '0 er.i.flat hip u-24 t6 @calm | .8 er.i.flat hip u-24 n-4 @smile | 1.4 dn.Y.soft dn.Y.soft /.4 u0 t0 n-8 p-4 @relief | 2.4 hh.c.flat hip n6 p0 @warm',
    fourteen: '0 ck.i.one ck.i.four t5 @smile | .7 ck.i.one ck.i.four t-5 | 1.4 fh.u.one fh.u.four /.25 t0 n-3 @open | 2.2 fh.u.one fh.u.four +swayB5x.8 @warm',
    sails: '0 dn.x.flat up.t.flat r8 @calm | .6 sd.x.flat ov.t.flat /.5 r-4 @cool | 1.2 up.t.flat dn.x.flat /.5 r-8 | 2.0 hip hip r0 n-4 @proud',
  },
  b_spark: { keep: ['groove'], // thunder and rock
    rockout: '0 rb.c.fist hip d.1 @focus | .42 up.u.fist hip ^.14 d0 @roar | .94 hi.u.fist hip +pump.04x2 @cheer | 2.2 sd.Y.five hip @grin',
    horns: '0 ch.u.rock ch.u.rock p8 n8 @burn | .45 up.u.rock up.u.rock /.1 p-6 n-8 ^.16 @roar | 1.0 up.u.rock up.u.rock +pumpB.05x2.6 +nods16x2.6 @tongue | 2.4 fc.u.rock hip t8 @wink',
    guitar: '0 bl.c.pinch sd.w.claw r-7 p-4 @bold | .25 bl.c.pinch sd.w.claw +pump.07x3 +flutB16x4 @roar | 1.5 up.t.pinch sd.w.claw /.1 n-10 p-8 @yah | 1.95 bl.c.pinch sd.w.claw /.1 p8 n8 @tongue | 2.7 fc.u.rock hip r0 p0 @grin',
    bolt: '0 up.u.rock hip n-10 @focus | .5 fl.p.rock hip /.12 p12 d.1 @kiai | .85 sh.p.rock hip /.12 | 1.15 dn.p.rock hip /.12 @roar | 1.8 up.u.fist dn.X.five /.16 d0 p-5 ^.14 @yah',
    dj: '0 fl.d.five er.i.cup t-8 n6 @cool | .3 fl.d.five er.i.cup +shake.05x3 +nods8x2.6 @grin | 1.6 up.u.five er.i.cup /.12 +pump.05x2.6 @cheer | 2.7 fc.u.love hip t0 @tongue',
    plug: '0 rb.f.two hip @focus | .5 fr.f.two hip /.1 p6 @oh | .75 fr.f.five up.u.five /.06 +flutB24x9 +twist5x9 @yah | 1.6 wd.T.claw wd.T.claw +flutB24x9 @haha | 2.5 fc.o.rock hip @grin',
    ten: '0 fl.c.fist fl.c.fist n8 @bold | .5 fh.u.five fh.u.five /.09 p6 @yah | 1.0 cu.c.rock cu.c.rock /.1 | 1.35 fh.u.five fh.u.five /.09 @roar | 2.0 up.u.love up.u.love ^.14 p-4 @cheer',
    engine: '0 fr.d.grip fr.d.grip d.1 p9 @burn | .3 fr.d.grip fr.d.grip +nodhB22x3 +shakeB.006x9 @grit | 1.3 fr.d.grip fr.d.grip r-12 u10 | 1.8 fr.d.grip fr.d.grip r12 u-10 @haha | 2.4 up.i.grip hip r0 u0 d0 p0 +pump.07x3 @roar',
    crowdmic: '0 mo.e.grip hip n-6 @roar | .9 fr.f.grip er.i.cup /.16 p8 t8 @haha | 1.8 fr.f.grip er.i.cup +push.02x2 | 2.4 mo.e.grip up.u.love t0 p0 @yah',
  },
  b_violet: { keep: ['archer', 'listen'], // one purple flash
    quickdraw: '0 lo.n.gun:111,0,69 hip u-8 @cool | .55 fr.f.gun hip /.07 u0 @glare | .85 fh.p.gun hip /.07 @smirk | 1.4 cn.i.gun hip /.25 n4 @huff | 2.16 fl.f.gun:65,0,0 hip /.29 n0 | 2.61 dn.n.soft hip /.36 n-4 @cool',
    snap: '0 bf.t.snap hip @cool | .4 bf.t.gun hip /.05 @smirk | .9 bf.t.snap hip /.2 | 1.3 bf.t.gun hip /.05 u8 | 1.9 fr.p.gun hip /.14 u0 p5 @bold | 2.7 hip hip @smug',
    static: '0 ct.P.claw:15 ct.P.claw:15 n6 @focus | .4 ct.P.claw:15 ct.P.claw:15 +shakeB.022x5 +flutB14x9 @glare | 1.2 sd.P.claw sd.P.claw /.4 +flutB14x9 @cool | 2.2 hip hip n-3 @smirk',
    choke: '0 fr.D.five hip n-3 @cool | .7 fr.D.fist hip /.35 @glare | 1.4 fr.D.fist hip +shake.008x9 @grit | 2.0 dn.Y.five hip /.1 n4 @bored',
    iceglass: '0 fr.u.soft hip @calm | .3 fr.u.soft hip +circ.07x1 @cool | 1.5 fr.t.fist hip /.16 +push.03x3 @smirk | 2.4 gl.T.cup hip t6 @wink',
    slashnail: '0 fc.c.soft hip n10 @bored | .9 fc.C.claw hip /.2 n4 +flut6x2 @cool | 1.6 mo.c.claw hip n4 @huff | 2.3 hip hip n-3 @smirk',
    six: '0 bf.u.shaka hip t5 @cool | .7 fc.w.shaka hip /.18 +wag16x2 @smirk | 1.5 er.i.shaka hip t-10 @wink | 2.4 fr.f.shaka hip /.14 t0 p5 @bold',
    whipcrack: '0 up.a.grip hip u-10 @focus | .45 fr.d.grip hip /.08 u8 p8 @kiai | .9 sd.x.grip hip /.12 u14 | 1.2 fr.d.grip hip /.08 u-4 | 1.9 ch.a.grip rb.a.flat /.2 p0 u0 @smug',
  },
  b_cannon: { keep: ['homer', 'pull'], // sweet, and loaded
    fingerheart: '0 fc.t.fheart hip t7 @warm | .7 fr.t.fheart hip /.14 p6 @wink | 1.3 fc.t.fheart fc.t.fheart /.16 t-7 p0 @star | 2.1 hi.t.fheart hi.t.fheart +pumpM.04x2.4 @laugh',
    bazooka: '0 cu.f.grip fr.f.cup d.12 p5 @focus | .6 cu.f.grip fr.f.cup +shakeB.004x9 @grit | .95 cu.f.grip fr.f.cup /.06 p-9 f-.05 @kiai | 1.5 cu.f.grip fr.f.cup /.2 p2 @smirk | 2.1 pump hip d0 p0 @cheer',
    twintail: '0 er.a.grip er.a.grip t8 @smile | .4 er.a.grip er.a.grip +pumpB.04x2.2 t-8 @haha | 1.4 sd.x.soft sd.x.soft /.16 n-4 @bold | 2.3 ck.v.fheart hip t8 @wink',
    poke: '0 ck.c.one ck.c.one t7 @huff | .7 ck.c.one ck.c.one +pushB.012x2.4 t-7 | 1.5 hi.o.five hi.o.five /.12 t0 ^.12 @yah | 2.4 ck.c.one ck.c.one t8 @tongue',
    nine9: '0 fc.u.fist fc.u.fist @smile | .4 bf.u.five bf.u.four /.2 @open | 1.0 hi.u.five hi.u.four /.24 ^.1 +wagB10x1.8 @laugh | 2.0 bf.u.five bf.u.four n3 t7 @grin',
    blush: '0 ck.i.cup ck.i.cup n10 @shy | .6 ck.i.cup ck.i.cup +twist9x1.6 @shy | 1.5 mo.c.flat:6 mo.c.flat:6 n4 @oh | 2.2 bf.u.flat bf.u.flat /.14 n-4 t6 @haha',
    load: '0 ct.d.grip rb.f.grip n8 @focus | .35 rb.d.grip rb.f.grip /.1 @grit | .7 ct.d.grip rb.f.grip /.1 | 1.1 fr.f.fist rb.f.grip /.08 p8 @kiai | 1.8 mo.j.fist hip p0 @huff | 2.5 hip hip t6 @grin',
    candy: '0 mo.q.pinch hip t7 @tongue | .5 mo.q.pinch hip +wag10x1.4 t-7 @smile | 1.4 ck.v.pinch hip t6 @star | 2.1 fr.i.pinch hip /.16 p5 t0 @wink',
  },
  b_wall: { keep: ['hero', 'kneel'], // 嵐: mist on a mountain
    mountain: '0 lo.D.flat lo.D.flat @calm | .5 ov.t.flat ov.t.flat /.4 n-6 @proud | 1.3 ov.t.flat ov.t.flat d.05 +sway3x.6 | 2.1 lo.X.flat lo.X.flat /.5 d0 n3 @cool',
    push: '0 ch.u.five:15 ch.u.five:15 d.1 p4 @strain | .5 fr.T.flat:15 fr.T.flat:15 /.8 d.05 p12 @grit | 1.5 wd.x.flat wd.x.flat /.1 d0 p-4 @roar | 2.4 hip hip @bold',
    traffic: '0 fr.u.flat sd.x.flat u-14 @glare | .7 fr.u.flat sd.x.flat +nodh10x2 | 1.3 sd.x.flat fr.u.flat /.12 u14 @cool | 1.9 cu.a.flat sd.x.flat /.12 u-14 | 2.6 hip hip u0 @bold',
    echo: '0 bf.f.cup bf.f.cup n-8 p-3 @roar | .9 er.i.cup hip u-14 t8 @think | 1.8 er.i.cup hip t8 n5 @smile | 2.5 hip hip u0 t0 @grin',
    fog: '0 fl.a.five fl.a.five n6 @calm | .4 fl.a.five fl.a.five +shakeM.08x.9 @cool | 1.5 dn.X.five dn.X.five /.3 n-4 @bold | 2.3 fc.d.fist fc.d.fist /.12 p6 @burn',
    noon: '0 sd.x.flat sd.x.flat n2 @cool | .6 up.i.flat sd.x.flat /.35 @calm | 1.2 up.i.flat up.i.flat /.35 n-8 @bold | 1.8 up.i.flat up.i.flat +nodhB9x2 | 2.4 yes yes /.2 n8 p5 @proud',
    flag: '0 ct.f.fist rb.f.fist d.08 @grit | .5 up.f.fist ct.f.fist /.3 d0 n-10 @proud | 1.3 up.f.fist ct.f.fist +wag8x1 @bold | 2.2 up.f.fist hip n0 @roar',
    pat2: '0 rb.i.flat rb.i.flat n8 @relief | .3 rb.i.flat rb.i.flat +pushB.03x3 @grin | 1.3 yes hip /.14 p6 @grit | 1.9 bf.U.fist bf.U.fist p-5 n-5 @bold',
  },
  b_libero: { keep: ['paws', 'peekaboo'], // 小鹿: a little deer with a parcel
    antlers: '0 an.T.five an.T.five n6 @smile | .5 an.T.five an.T.five +sway7x1.2 @open | 1.4 an.T.five an.T.five +flutB9x3 n-4 @star | 2.4 an.T.five an.T.five t9 @wink',
    parcel: '0 fl.f.cup fl.f.cup d.1 n10 @focus | .5 fr.f.flat fr.f.flat /.25 d0 p8 n0 @open | 1.3 fl.D.flat fc.d.pinch n10 +shakeB.02x3 @smile | 2.1 tp.s.flat hip p0 n0 @bold',
    doorbell: '0 fr.p.one hip @smile | .3 fr.p.one hip +push.03x2.6 @tongue | 1.3 er.o.flat hip t9 u12 @think | 2.0 up.T.flat up.T.flat /.12 t0 u0 ^.18 @yah',
    prance: '0 ct.n.fist ct.n.fist n4 ^.12 @smile | .45 ct.n.fist ct.n.fist t8 ^.12 | .9 ct.n.fist ct.n.fist t-8 ^.12 @haha | 1.5 an.T.five an.T.five t0 ^.14 @open | 2.4 an.T.five hip t8 @wink',
    nibble: '0 nb.a.pinch nb.a.pinch n8 @smile | .2 nb.a.pinch nb.a.pinch +pushB.012x5 @tongue | 1.2 ck.w.flat ck.w.flat t8 @relief | 2.0 fc.D.cup fc.D.cup n-2 t0 @star',
    scooter: '0 fl.d.grip fl.d.grip d.08 @open | .3 fl.d.grip fl.d.grip r10 u-10 +shakeB.006x8 @haha | 1.0 fl.d.grip fl.d.grip r-10 u10 | 1.7 fl.d.grip up.u.flat /.12 r0 u0 @cheer | 2.6 hip hip d0 @wink',
    fivehigh: '0 up.T.five hip d.0 ^.2 @yah | .7 up.T.five hip ^.24 | 1.4 fc.u.five hip /.16 t7 @grin | 2.1 fc.u.five hip +wag18x2.4 @laugh',
    hug: '0 wd.Y.soft wd.Y.soft n-4 @open | .6 ch.c.five:48,0,75 ch.c.five:48,0,75 /.2 n8 d.05 @warm | 1.2 ch.c.five:48,0,75 ch.c.five:48,0,75 +sway7x1 @shy | 2.3 wd.Y.soft wd.Y.soft /.15 d0 @laugh',
  },
  // ---------------- 王座電機 ----------------
  c_shadow: { keep: ['hattip'], // ink, and a trick you do not see
    brush: '0 ch.n.pinch:20,0,45 hip u-8 @focus | .4 sd.n.pinch:0,0,50 hip /.38 u8 @calm | .9 fh.n.pinch hip /.16 | 1.2 fl.n.pinch hip /.4 n6 | 1.8 dn.n.pinch hip /.12 n8 @cool | 2.4 hip hip n0 @smug',
    trick: '0 ct.c.fist ct.a.flat n10 @cool | .5 ct.c.fist ct.a.flat +circB.025x1.8 @smirk | 1.2 fr.D.five ct.a.flat /.12 n0 @bold | 1.9 fr.D.five fr.D.five /.14 t5 @smug',
    card: '0 bf.i.pinch hip u12 @bored | .5 fr.t.pinch hip /.12 u0 @smirk | 1.1 fr.w.pinch hip /.12 | 1.6 tp.i.pinch hip /.2 t6 @wink | 2.4 fr.t.pinch hip /.12 t0 @cool',
    inkdrop: '0 up.n.pinch fl.D.flat n-6 @calm | .8 up.n.five fl.D.flat /.08 n8 | 1.1 fl.d.five fl.D.flat /.25 +flut10x3 @cool | 2.0 sd.d.flat sd.d.flat /.3 n-3 @proud',
    cut: '0 sh.d.two hip @cool | .5 sh.d.two hip +flut30x3.4 @smirk | 1.2 sd.d.two hip /.6 +flut30x3.4 | 2.1 cl.c.flat hip /.18 n4 @smug',
    curtain: '0 ct.C.flat ct.C.flat n12 @calm | .7 sd.c.flat sd.c.flat /.45 n-3 @bold | 1.6 hh.c.flat dn.Y.flat /.3 p10 n8 @proud | 2.6 hip hip p0 n0 @cool',
    grind: '0 ct.d.grip fl.A.flat n12 @calm | .3 ct.d.grip fl.A.flat +circ.035x1.3 @focus | 1.6 ct.d.grip fl.A.flat +circ.035x2.3 @smirk | 2.5 hip hip n-3 @cool',
    chess: '0 fh.n.pinch hip n4 @think | .7 fl.n.pinch hip /.16 n12 | 1.0 fl.n.pinch hip +push.02x2 @cool | 1.8 cn.v.pinch hip t6 n0 +push.01x2 @smirk | 2.6 hip hip t0 @smug',
    mist: '0 mo.j.cup fc.D.cup n8 @calm | .5 fr.D.five fr.D.five /.4 +flutB8x3 n-2 @huff | 1.4 fr.a.five sd.a.five /.4 u10 | 2.1 hip hip u0 n4 @cool',
  },
  c_queen: { keep: ['royal', 'verdict', 'hairflip'], // the queen, and the phoenix in her name
    coronation: '0 ct.D.cup ct.D.cup n12 @calm | .6 ov.i.cup ov.i.cup /.5 n0 @proud | 1.3 tp.T.two tp.T.two /.25 n-3 @smug | 2.0 hip dn.Y.flat n-6 t5 @cocky',
    phoenix: '0 cl.c.fist cl.c.fist n14 d.08 @focus | .5 wd.x.five wd.x.five /.35 n-10 p-7 d0 @bold | 1.1 wd.x.five wd.x.five +pumpB.09x1.3 +flutB10x2.6 @roar | 2.4 hip hip n-5 p-2 @smug',
    rise: '0 fl.D.flat hip n4 @cool | .6 fh.D.flat hip /.7 n-6 @glare | 1.5 fh.D.fist hip /.12 @bold | 2.1 fl.d.flat hip /.12 n6 @smug',
    dismiss: '0 bf.n.soft hip u-14 n-4 @bored | .4 bf.n.soft hip +nodh28x1.8 @bored | 1.4 bf.n.soft hip u12 | 1.9 er.i.soft hip u0 t6 @smirk | 2.7 hip hip @cocky',
    ring: '0 fc.C.soft hip @smug | .7 mo.c.soft hip n-4 t5 @proud | 1.4 fr.C.soft hip /.25 +flut7x2 @smirk | 2.3 fr.n.soft hip p3 n-5 @cocky',
    countdown: '0 fh.w.five hip n-4 @bored | .55 fh.w.four hip @smug | 1.0 fh.w.three hip p3 | 1.45 fh.w.two hip p5 @glare | 1.9 fh.w.fist hip /.12 p8 @bold | 2.5 hip hip p0 n-6 @cocky',
    fanpalm: '0 fh.u.flat hip n-3 @glare | .6 fr.n.flat hip /.16 @cool | 1.2 fr.D.flat hip /.16 | 1.8 fh.D.grip hip /.1 p5 @burn | 2.5 hip hip p0 n-6 @smug',
    embers: '0 fl.D.cup hip n8 @cool | .5 fc.D.cup hip /.4 +flut9x4 n4 @calm | 1.3 mo.j.flat hip n3 @huff | 1.9 up.a.five hip /.18 +flut14x6 n-8 @bold | 2.7 hip hip @cocky',
    scepter: '0 rb.f.grip hip n-3 @proud | .6 up.f.grip hip /.35 n-7 @bold | 1.3 fh.d.grip hip /.12 p5 n0 @glare | 2.2 cu.f.grip hip p0 t5 @smug',
    // The captain acknowledges the stand with a single open palm.
    // The other arm stays loose as her weight shifts through the nod.
    salute: '0 hang.soft hang.soft n6 w-7 @calm | .35 fl.p.soft:95,15,-95 lo.N.soft:28,28,-72 /.38 n2 w-4 @focus | .82 hi.u.read:18,-144,76 hang.soft /.48 n-4 w4 t-3 @proud | 1.36 hi.T.open:60,-123,78 hang.soft /.43 n2 t2 w8 @smile | 2.03 hi.u.read:50,-153,102 hang.soft /.32 n-3 t-1 w4 @smirk | 2.39 fl.p.soft:98,-6,-96 lo.N.soft:18,8,-66 /.5 n2 t0 w0 | 2.94 hang.soft hang.soft /.38 n0 @calm',
  },
  c_giant: { keep: ['overclap'], // 雲朵: a cloud, far up and half asleep
    cloud: '0 fl.f.soft fl.f.soft n6 @calm | .4 fl.f.soft fl.f.soft +circB.034x1.1 @smile | 1.5 hi.a.soft hi.a.soft /.5 n-8 @warm | 2.4 hi.a.soft hi.a.soft +sway4x.6 @star',
    nap: '0 ck.i.flat ck.a.flat t16 n6 @calm | .8 ck.i.flat ck.a.flat +sway3x.4 @relief | 1.9 er.u.flat hip /.25 t-4 n-3 @oh | 2.6 bf.u.soft hip t5 @smile',
    pick: '0 up.t.five hip n-16 @oh | .6 up.t.pinch hip /.16 @star | 1.1 ct.D.pinch ct.A.cup /.4 n10 @smile | 1.9 ct.D.five ct.A.cup /.12 +flut10x4 | 2.5 fr.D.soft fr.D.soft /.25 p5 n0 @warm',
    pillow: '0 rb.c.soft rb.c.soft n8 @calm | .3 rb.c.soft rb.c.soft +pushB.03x2.4 @smile | 1.2 ov.C.soft ov.C.soft /.35 p-4 n-4 @relief | 2.2 ov.C.soft ov.C.soft t9 @calm',
    drizzle: '0 hi.a.soft hi.a.soft @smile | .3 fc.m.five fc.m.five /.9 +flutB16x4 n8 @warm | 1.4 up.t.arch up.t.arch /.4 n-8 | 2.2 sd.w.five sd.w.five /.4 n-3 @star',
    twenty: '0 cu.u.fist cu.u.fist @calm | .5 bf.u.two bf.i.ok /.2 p4 @smile | 1.1 cu.u.fist cu.u.fist /.2 p0 | 1.6 fh.u.two fh.i.ok /.2 p4 @star | 2.4 bf.u.two bf.i.ok t8 p0 @laugh',
    weather: '0 fo.q.flat hip n-14 @think | .8 up.D.flat hip /.3 n-12 @oh | 1.5 sd.Y.soft sd.Y.soft l.07 t7 n-3 @smile | 2.4 hi.U.flat hip l0 t0 @laugh',
    bulb: '0 up.u.claw hip n-14 @focus | .4 up.u.claw hip +wag26x1.7 @think | 1.6 hi.T.five hip /.14 n-4 +flut12x6 @star | 2.5 hip hip t6 n0 @haha',
    float: '0 dn.d.soft dn.d.soft @calm | .5 sd.d.soft sd.d.soft /.7 n-6 +flutB5x1.4 @warm | 1.3 dn.d.soft dn.d.soft /.5 n3 | 1.9 sd.d.soft sd.d.soft /.5 n-8 ^.12 @star',
  },
  c_goggle: { keep: ['thinker'], // 知秋: books in autumn
    book: '0 ct.D.flat ct.D.flat n14 @calm | .7 ct.D.flat ct.D.flat +look8x.9 @focus | 1.4 ct.i.flat ct.i.flat /.1 n4 @smug | 2.1 rb.c.flat ey.v.pinch /.25 n0 @cool',
    page: '0 fc.a.pinch ct.D.flat n12 @focus | .4 sh.a.pinch ct.D.flat /.2 | .8 fc.a.pinch ct.D.flat /.2 | 1.2 sh.a.pinch ct.D.flat /.2 @think | 1.9 fc.D.flat ct.D.flat n-3 @star | 2.6 fc.D.flat ct.D.flat t6 @smirk',
    pen: '0 fl.d.pinch fl.A.flat n14 @focus | .2 fl.d.pinch fl.A.flat +shake.05x2.6 | 1.2 fl.n.pinch fl.A.flat /.1 n10 | 1.6 er.b.pinch hip /.25 n0 @smug | 2.4 er.b.pinch hip t6 @cool',
    autumn: '0 hi.t.pinch hip n-8 @calm | .6 hi.t.pinch hip +wag18x1.6 @smile | 1.4 ct.n.pinch ct.D.flat /.3 n12 | 2.0 ct.i.flat ct.i.flat /.14 n4 @warm | 2.6 ct.i.flat ct.i.flat n0 @smile',
    lens: '0 mo.j.pinch hip n6 @huff | .5 ct.c.pinch:15 ct.c.flat n10 +circ.02x2.4 @calm | 1.4 fh.U.pinch hip n-7 @think | 2.0 ey.v.pinch hip /.2 n-2 @smug',
    seven7: '0 fc.U.fist fc.U.fist n6 @focus | .6 bf.u.five bf.u.two /.24 n0 @cool | 1.3 fh.u.five fh.u.two /.2 p5 +nodhB9x2 @smile | 2.2 bf.u.five bf.u.two p0 t5 @smirk',
    quote: '0 bf.T.two bf.T.two @cool | .3 bf.T.claw bf.T.claw /.12 | .55 bf.T.two bf.T.two /.12 t5 | .8 bf.T.claw bf.T.claw /.12 @smirk | 1.4 dn.Y.flat dn.Y.flat l.06 t-5 @smug | 2.4 hip hip l0 t0 @cool',
    stamp7: '0 up.f.grip fl.A.flat n6 @focus | .5 fl.d.grip fl.A.flat /.1 p6 @bold | 1.2 fr.U.flat hip /.25 p0 n4 @proud | 2.2 fr.U.flat hip n-3 t5 @smug',
    hourglass: '0 ct.a.cup cu.D.cup n8 @calm | .7 cu.D.cup ct.a.cup /.4 | 1.4 cu.D.cup ct.a.cup +flutB5x3 @cool | 2.1 ch.a.fist hip n12 @bored | 2.7 hip hip n-4 @smug',
  },
  c_violet: { keep: ['blade'], // 封玄: seals and a sword
    seals: '0 ct.i.duo ct.i.fist n6 @focus | .4 ct.h.five:15 ct.h.five:15 /.1 | .75 ct.i.grip:15 ct.i.grip:15 /.1 @glare | 1.1 ct.h.duo ct.h.duo /.1 | 1.45 fr.u.flat bf.i.duo /.09 p6 @kiai | 2.3 mo.i.duo hip p0 n5 @cool',
    stampseal: '0 up.n.fist fl.A.flat @focus | .5 fl.n.fist fl.A.flat /.08 p10 d.06 @kiai | 1.2 fl.n.fist fl.A.flat +pump.008x8 @glare | 1.8 cu.u.flat hip /.2 p0 d0 @cool',
    onehand: '0 ch.i.flat back n8 @calm | .9 ch.i.flat back n0 @cool | 1.4 fr.p.flat back /.1 p6 @glare | 2.1 ch.i.flat back /.25 p0 n10 @proud',
    talisman: '0 mo.i.duo rb.c.flat n4 @focus | .5 fr.p.duo rb.c.flat /.08 p6 @kiai | 1.0 fr.p.duo rb.c.flat +flut6x9 | 1.6 cu.i.duo cu.U.flat /.2 p0 @glare | 2.5 cu.i.duo hip n6 @cool',
    fistpalm: '0 rb.c.fist rb.c.flat @calm | .5 ct.c.fist ct.C.flat /.14 n4 @bold | 1.1 ct.c.fist ct.C.flat p14 n10 /.3 @proud | 2.1 ct.c.fist ct.C.flat p0 n-2 @cool',
    palmwave: '0 rb.D.flat rb.D.flat d.12 @focus | .5 rb.f.fist rb.f.fist /.3 n4 | .9 fr.u.five rb.f.fist /.1 w14 p6 @kiai | 1.4 rb.f.fist fr.u.five /.1 w-14 | 2.0 ch.n.flat:7 ch.n.flat:7 /.3 w0 p0 d0 @calm',
    drawbow: '0 fr.p.duo ck.c.grip u-6 @focus | .6 fr.p.duo er.c.grip /.4 | 1.1 fr.p.duo sd.x.five /.06 @glare | 1.9 cu.i.duo hip u0 @cool',
    twinblades: '0 ch.i.duo ch.i.duo n8 @calm | .5 hi.i.duo hi.i.duo /.16 n-3 @bold | 1.1 ct.v.duo ct.v.duo /.14 @glare | 1.8 wd.x.duo wd.x.duo /.14 p-3 @proud',
    sheathe: '0 up.t.grip rb.c.grip n-4 @cool | .5 sd.d.grip rb.c.grip /.14 @glare | 1.1 rb.a.grip rb.c.grip /.6 n10 @calm | 1.9 rb.a.grip rb.c.grip n4 | 2.4 lo.d.flat rb.c.grip n-4 @smirk',
    burnpaper: '0 cu.p.pinch hip n-3 @cool | .6 mo.i.duo fh.t.pinch /.25 @focus | 1.1 mo.i.duo fh.t.five /.1 +flutB12x7 @glare | 1.9 ch.i.flat dn.X.flat /.3 n6 @calm',
  },
  c_spark: { keep: ['itsme', 'lasso', 'heels'], // cards, coins and two finger guns
    twoguns: '0 lo.n.gun lo.n.gun @cocky | .4 fr.f.gun fr.f.gun /.07 @bold | .8 fh.p.gun fh.p.gun /.07 @yah | 1.3 fr.f.gun fr.f.gun /.1 +pushM.05x2.6 @haha | 2.3 lo.n.gun lo.n.gun /.2 t6 @wink',
    coin: '0 fc.f.thumb hip n8 @cool | .4 fh.f.thumb hip /.09 n-16 @oh | 1.0 ct.a.flat ct.D.fist /.16 n12 @smirk | 1.7 fl.A.flat ct.D.fist /.2 | 2.3 hip hip n-4 @haha',
    shades: '0 er.f.pinch er.f.pinch n4 @cool | .6 ey.f.pinch:22 ey.f.pinch:22 /.25 n0 @smirk | 1.2 hip hip n-5 t5 @cool | 2.2 fc.d.gun fc.d.gun t-4 n0 @wink',
    deal: '0 ct.a.pinch ct.D.flat n10 @cool | .3 fr.a.flat ct.D.flat /.09 | .55 ct.a.pinch ct.D.flat /.12 | .8 sd.a.flat ct.D.flat /.09 u12 | 1.05 ct.a.pinch ct.D.flat /.12 | 1.3 fr.a.flat ct.D.flat /.09 u-8 @smirk | 2.0 bf.w.five hip u0 n0 @cocky',
    dice: '0 bf.i.grip hip t8 @cocky | .2 bf.i.grip hip +shake.03x6 @grin | 1.0 mo.a.grip hip n4 t0 @huff | 1.5 fr.a.five hip /.14 p8 n8 @yah | 2.0 fr.a.five hip n12 @oh | 2.6 yes yes /.17 p0 n-4 @roar',
    champagne: '0 rb.i.grip rb.i.fist @grin | .2 rb.i.grip rb.i.fist +pumpB.06x4.5 @haha | 1.1 up.i.grip fh.i.fist /.08 p-6 n-8 @yah | 1.5 up.i.grip fh.i.fist +shakeB.04x4 @roar | 2.6 fr.f.grip hip p0 n0 @cocky',
    surf: '0 dn.X.flat sd.X.flat d.18 r8 @cocky | .5 sd.X.flat dn.X.flat /.35 r-8 @haha | 1.1 dn.X.flat sd.X.flat /.35 r8 | 1.7 sd.X.flat dn.X.flat /.35 r-8 @grin | 2.4 lo.n.gun lo.n.gun d0 r0 t5 @wink',
    bowtie: '0 cu.c.pinch cu.c.pinch n-5 @smug | .5 cu.c.pinch cu.c.pinch +twist7x2 @cocky | 1.4 dn.Y.five dn.Y.five /.18 p-3 @grin | 2.3 lo.n.gun lo.n.gun p0 t-5 @wink',
  },
  c_libero: { keep: ['bowdeep', 'strike', 'louder'], // 一諾: a promise is a promise
    pinkyswear: '0 bf.w.pinky hip:18,0,0 t6 @smile | .6 fr.t.pinky hip:18,0,0 /.2 p5 @warm | 1.2 fr.t.pinky hip:18,0,0 +pump.03x2 t-6 @laugh | 2.2 cu.c.pinky hip:18,0,0 p0 t0 n6 @proud',
    oath: '0 bf.u.three hh.c.flat @calm | .8 bf.u.three hh.c.flat n5 @proud | 1.6 up.u.three hh.c.flat /.25 n-4 @bold | 2.4 fc.u.three hip t6 @wink',
    ribbon: '0 ct.c.pinch ct.c.pinch n12 @focus | .3 ct.c.pinch ct.c.pinch +circM.035x1.8 | 1.1 sd.a.pinch sd.a.pinch /.2 n0 @smile | 1.8 ck.w.five ck.w.five /.2 t7 @star | 2.6 ck.w.five ck.w.five t-7 @laugh',
    letter: '0 fl.D.flat fl.d.pinch n12 @focus | .3 fl.D.flat fl.d.pinch +shakeB.03x2.4 | 1.1 mo.a.flat hip n0 @warm | 1.6 fh.A.flat hip /.2 p6 n-4 @huff | 2.4 hi.o.flat hip p0 +wag14x1.8 @laugh',
    candle: '0 cu.i.one hip n6 @calm | .8 cu.i.one hip n8 p3 @huff | 1.3 cu.i.fist hip /.1 n0 @oh | 1.8 ct.h.flat ct.h.flat /.2 n10 @calm | 2.6 bf.u.pinky hip n0 t6 @wink',
    three3: '0 ck.v.three hip t8 @smile | .7 fc.u.three hip /.16 t0 | 1.2 bf.u.three dn.f.fist /.2 +wag12x1.6 @open | 2.1 up.u.three bf.u.fist ^.14 @cheer',
    knot: '0 rb.c.grip rb.c.grip n12 @focus | .3 rb.c.grip rb.c.grip +shakeB.02x3 | .9 dn.c.grip dn.c.grip /.12 n-2 @bold | 1.6 yes yes /.12 p6 @grit | 2.3 fc.u.pinky hip p0 t6 @smile',
    key: '0 ct.f.pinch hang n8 @focus | .4 ct.f.pinch hang +wag40x1.3 | 1.2 fr.A.five:25 hang /.2 n-2 @open | 1.8 hh.c.grip hip /.25 n6 @warm | 2.6 hh.c.grip hip t6 n0 @wink',
  },
};
// Two more for everybody, told by the fingers alone (~: what the fingers do by themselves, see FX in signs.js).
const FINGERS = {
  ace: { launch: '0 bf.u.five hip p4 ~down1x2.87 @bold | 1.75 up.T.five hip /.09 ^.17 p-6 n-9 ~star1x4 @roar | 2.7 ch.v.thumb hip p0 n0 @bold',
    knuckleroll: '0 fc.U.five hip n8 ~roll1x1.5 @cocky | 1.4 fc.U.fist hip /.1 p8 d.06 @burn | 1.9 fr.c.fist hip /.08 p12 w14 @kiai | 2.6 ch.v.thumb hip p-3 w0 d0 @grin' },
  setter: { piano: '0 fl.d.five fl.d.five n13 ~rollM1x2.2 @smile | 1.2 fl.d.five fl.d.five ~rollM1x3 +sway5x1.1 n8 @star | 2.3 up.t.pinch up.t.pinch /.16 n-10 @open | 2.75 up.T.five up.T.five /.1 ~starB1x3 @laugh',
    sunbud: '0 cu.h.five:8 cu.h.five:8 n10 d.05 ~petalB1x.9 @calm | 1.2 ov.t.five:15 ov.t.five:15 /.45 n-8 d0 ~starB1x2.4 @smile | 2.4 bf.u.two hip t7 n0 ~ears1x2 @wink' },
  quick: { bunny: '0 an.u.two an.u.two n4 ~bunM1x2.4 @smile | 1.2 an.u.two an.u.two t9 ~earsB1x3 @tongue | 2.2 an.u.two an.u.two t-9 ^.10 ~earsB1x4 @haha',
    scurry: '0 fc.n.two hip n12 ~walk1x2.6 +shake.07x.55 @focus | 1.5 fc.n.two hip ~walk1x4.4 +shake.09x.9 @hurry | 2.3 up.T.two hip /.1 ^.16 n-6 ~sci1x4 @yah' },
  lefty: { fern: '0 fh.u.five hip n6 u6 ~petal1x.9 @calm | 1.4 fh.u.five hip ~wave1x1.2 +sway4x.6 n-2 @warm | 2.5 ck.c.five hip t8 ~drum1x2.4 @wink',
    hooky: '0 fc.t.pinky hip @smile | .4 fc.t.pinky hip ~hook1x1.4 t6 | 1.4 fr.p.pinky hip /.2 p7 ~hook1x2 @open | 2.4 bf.u.five hip p0 t-5 ~wave1x2 @laugh' },
  elegant: { harp: '0 fh.v.five fl.v.five u-12 ~waveM.9x1.1 @calm | 1.3 hi.v.five fl.v.five /.5 ~waveM.9x1.4 n-5 @warm | 2.5 fh.v.five hip n0 t6 ~roll.5x1 @smug',
    foldfan: '0 bf.i.five hip u14 @cool | .4 bf.i.five hip ~close1x.9 n-3 | 1.5 bf.i.five hip ~petal1x.9 u-10 t5 @smile | 2.6 sd.X.soft hip /.3 u0 t0 n5 @proud' },
  tower: { bored5: '0 ck.c.five:0,21,5 hip t8 n6 ~drum1x1.9 @bored | 1.5 ck.c.five:0,21,5 hip t6 ~drum1x2.8 @cool | 2.2 fr.u.one hip /.13 p4 t0 n0 +wag14x1.5 @smirk',
    janken: '0 fl.c.fist hip @cool | .2 fl.c.fist hip +pump.05x2.4 | 1.1 fr.p.two hip /.09 p6 ~sci1x3 @smug | 2.0 fl.c.fist hip p0 /.16 | 2.15 fl.c.fist hip +pump.05x2.4 | 2.7 fr.d.five hip /.09 p6 ~star1x2 @grin' },
  libero: { byebye: '0 bf.u.four hip t8 ~bye1x2.8 @smile | 1.1 bf.u.four bf.u.four t-6 ~byeM1x2.8 @haha | 2.2 ck.c.five:0,20,5 ck.c.five:0,20,5 t7 ~drumB1x2.6 @shy',
    kitty: '0 bf.p.five bf.p.five t6 ~clawM1x2.2 @tongue | 1.2 fr.p.five bf.p.five /.1 p8 t0 ~clawB1x2.6 @yah | 1.8 bf.p.five fr.p.five /.1 ~clawB1x2.6 | 2.5 ck.i.fist ck.i.fist p0 t9 @star' },
  xia: { starfish: '0 fc.U.five hip ~star1x1.4 @smile | 1.0 fc.U.five hip +wag16x1 ~star1x2 t6 | 1.9 ck.c.five hip t9 @laugh | 2.6 hi.u.five hip t0 ~bye1x2 @smile',
    tide: '0 fl.d.five hip n12 ~drum1x2.4 @calm | 1.1 fl.d.five fl.d.five ~rollB.8x1.6 n6 @oh | 2.2 bf.t.five bf.t.five n-6 ~petalB1x1.4 @star' },
  han: { counter: '0 fl.a.five hip n6 ~drum1x2.4 @bored | 1.0 fl.a.five hip ~close1x1.2 @cool | 2.0 fr.c.fist hip /.12 p6 @glare | 2.7 hip hip p0 @cool',
    pebble: '0 fl.D.fist hip n10 @cool | .4 fl.D.five hip ~petal1x1 | 1.4 fh.i.pinch hip /.25 ~rub1x2 n0 @calm | 2.2 fl.d.five hip /.18 n12 ~star1x1 @smirk' },
  tang: { pocket: '0 fl.n.five hip n9 ~wig1x2.4 @tongue | 1.1 fl.n.fist hip /.1 @grin | 1.7 bf.u.five hip /.2 ~petal1x1.4 n0 @haha',
    tickle: '0 bf.p.five bf.p.five ~wigB1x3 @grin | 1.0 fr.p.five fr.p.five /.2 p6 ~wigB1x5 @haha | 2.2 ck.i.fist ck.i.fist p0 t8 @tongue' },
  i_goggle: { calc: '0 fl.n.five ct.A.flat n14 ~roll1x3.2 @focus | 1.2 fl.n.five ct.A.flat ~drum1x4 n12 @think | 2.0 fl.n.one ct.A.flat /.1 ~nod1x2 | 2.6 hh.i.flat hip n-4 @proud',
    binary: '0 bf.u.five hip ~count1x2 n4 @think | 2.3 bf.u.ok hip t5 @smirk' },
  i_cannon: { gallop: '0 fl.d.five fl.d.five d.08 n10 ~drumM1x3.4 @burn | 1.3 fl.d.five fl.d.five ~drumB1x5 p6 @grit | 2.1 up.T.five up.T.five /.1 d0 p-5 n-8 ^.14 ~clawB1x3 @roar',
    breaker: '0 fc.a.five hip ~wave1x1.6 @bold | 1.2 sd.x.five hip /.3 r-6 ~wave1x2.2 @open | 2.2 bf.u.five bf.u.three /.22 r0 +wagB10x2 @grin' },
  i_wall: { come5: '0 fr.D.five hip p4 @glare | .4 fr.D.five hip ~beck1x1.1 | 1.5 fr.D.four hip ~beck1x1.8 @smirk | 2.5 ch.i.fist hip /.1 p6 @cool',
    crush: '0 fh.u.five hip n3 ~close1x1 p4 @glare | 1.2 fh.u.fist hip +shake.008x8 @grit | 2.0 fr.c.fist hip /.08 p10 @kiai | 2.7 hip hip p0 @cool' },
  i_violet: { ripple: '0 fl.d.five hip n10 ~wave1x1.2 @calm | 1.1 fl.d.five fl.d.five ~waveB1x1.5 n6 @smile | 2.2 bf.D.five bf.D.five n-8 ~starB1x2.4 @laugh',
    droplet: '0 bf.t.snap hip @smile | .3 bf.t.snap hip ~snap1x1.6 @tongue | 1.7 fc.m.five hip /.5 ~wig1x2.4 n8 @oh | 2.6 ck.c.five hip t7 n0 @star' },
  i_wave: { sprout5: '0 fl.U.five ct.A.cup n10 ~petal1x.8 @oh | 1.5 fh.U.five ct.A.cup /.3 ~wave1x1.1 n2 @star | 2.5 ck.v.flat ck.v.flat t7 @warm',
    grain: '0 mo.e.pinch ct.A.cup n8 ~pin1x2.4 @tongue | 1.4 ck.c.five:0,22,18 hip t8 ~drum1x2.6 @relief | 2.4 bf.u.two hip ~ears1x2 @laugh' },
  i_giant: { nails: '0 fc.U.five hip n6 ~star1x1 @smile | 1.1 fc.U.five hip ~roll1x1.3 @proud | 2.2 bf.u.four hip /.16 t6 ~bye1x2 @warm',
    pearl5: '0 fl.D.fist hip n10 @smile | .4 fl.D.five hip ~petal1x.9 @oh | 1.6 fh.i.pinch hip /.2 ~rub1x2 n-2 @star | 2.6 er.a.pinch hip t8 @smile' },
  i_libero: { jelly: '0 fc.p.five hip @smile | .3 fc.p.five hip ~beck1x1.2 +pump.06x1.2 | 1.6 hi.p.five hip /.6 ~beck1x1.2 +pump.05x1.2 n-8 @oh | 2.6 hip hip t7 @laugh',
    crab: '0 bf.i.pinch bf.i.pinch ~pinM1x2.4 @tongue | 1.1 bf.i.pinch bf.i.pinch r8 ~pinB1x3 s.06 @haha | 1.9 bf.i.pinch bf.i.pinch r-8 ~pinB1x3 | 2.7 hip hip r0 s0 @grin' },
  b_shadow: { doggy: '0 fc.f.beak hip ~talk1x2.4 @cool | 1.2 fc.f.beak bf.f.fox ~talk1x2.8 t6 @smirk | 2.3 fr.f.beak hip /.12 p6 ~talk1x4 @tongue',
    spider: '0 up.n.five hip n-10 ~wig1x2.6 @calm | .8 fc.n.five hip /1.0 ~wig1x3.4 n4 @oh | 2.2 cl.c.soft hip /.14 n8 @shy' },
  b_wave: { zither: '0 fl.d.five fl.d.five n12 ~rollM.9x1.3 @calm | 1.3 fl.d.five fl.d.five ~rollB.9x1.8 u-8 @warm | 2.4 hh.c.soft hip n3 u0 @smile',
    blossom: '0 fh.v.five hip n-4 ~petal1x.7 @calm | 1.6 fh.D.five hip /.3 ~wave.8x1 n-8 @warm | 2.5 hip hip n0 @warm' },
  b_spark: { tapping: '0 bl.c.pinch sd.w.five r-7 ~rollB1x5 @bold | 1.2 bl.c.pinch sd.w.five n8 ~rollB1x7 p6 @tongue | 2.2 up.u.rock hip /.1 r0 p-5 n-8 ^.12 +wag16x3 @roar',
    zap: '0 sd.T.five sd.T.five ~wigB1x6 @grin | 1.0 fc.P.five fc.P.five ~clawB1x6 +shakeB.02x7 @haha | 2.0 fr.f.five up.u.rock /.07 p8 @yah' },
  b_violet: { hammer: '0 bf.i.gun hip @cool | .3 bf.i.gun hip ~bang1x2.4 | 1.2 fr.f.gun hip /.07 ~bang1x2.4 @glare | 2.0 cn.i.gun hip /.25 n4 @huff | 2.8 hip hip @smug',
    polishnail: '0 fc.c.five hip n8 ~wave.7x1 @bored | 1.2 fc.C.five hip /.2 ~star1x1 n4 @cool | 2.2 ck.c.five:0,23,5 hip t5 ~drum1x2.2 @smirk' },
  b_cannon: { heartbeat: '0 fc.t.fheart hip t7 ~heart1x2.4 @warm | 1.0 fc.t.fheart fc.t.fheart t-7 ~heartB1x2.4 @star | 2.0 hi.t.fheart hi.t.fheart /.14 ^.08 ~heartB1x4.8 @laugh',
    dimple: '0 bf.u.five hip ~count1x2.87 @open | 1.8 ck.c.one ck.c.one t8 ~nodB.6x2 @tongue | 2.6 bf.u.two bf.u.two ~earsB1x3 @haha' },
  b_wall: { grip5: '0 fr.T.five hip p4 ~close1x.9 @grit | 1.3 fr.T.fist hip +shake.007x8 @burn | 2.0 yes yes /.1 p8 @kiai | 2.8 hip hip p0 @bold',
    fivetoone: '0 bf.u.five hip ~down1x1.9 @cool | 2.4 ch.u.fist ch.u.fist /.1 p6 @bold' },
  b_libero: { antler5: '0 an.T.five an.T.five n5 ~waveM1x1.8 @open | 1.2 an.T.five an.T.five t9 ~starB1x2.4 @smile | 2.2 an.T.five an.T.five t-9 ^.1 ~wigB1x3 @laugh',
    knock: '0 fr.c.fist hip @smile | .2 fr.c.fist hip +push.03x3 @tongue | 1.0 er.o.flat hip t9 u12 @think | 1.8 bf.u.four bf.u.four /.12 ~byeM1x3 t0 u0 @yah' },
  c_shadow: { coinroll: '0 fc.d.fist hip n8 @cool | .15 fc.d.grip hip ~roll.35x1.8 | 1.3 fr.D.five hip /.14 ~petal1x2 @smirk | 2.1 bf.i.snap hip /.16 ~snap1x1.8 @cool | 2.9 hip hip @smug',
    nothing: '0 fh.C.five hip ~close1x1.1 @cool | 1.1 fh.C.fist hip +shake.01x5 | 1.6 fh.C.five hip /.06 ~star1x3 n-4 @smug | 2.5 hip hip @smug' },
  c_queen: { waiting: '0 fl.a.five hip n-4 ~drum1x1.8 @bored | 1.4 fl.a.five hip ~drum1x3 t5 @glare | 2.2 bf.n.five hip /.2 ~beck1x2 n-6 t0 @cocky',
    feathers: '0 bf.i.five hip u-10 ~close1x1 @smug | 1.2 bf.i.five hip ~petal1x1 u10 | 2.4 fc.C.five hip u0 n-4 ~wave.7x1.4 @cocky' },
  c_giant: { sheep: '0 bf.u.five hip n4 ~count1x1.3 @calm | 1.9 bf.u.five hip t10 n8 ~close1x.9 @relief | 2.9 hip hip t0 n-3 @oh',
    poke: '0 fh.a.one hip @oh | .3 fh.a.one hip ~nod1x1.8 +push.02x1.8 @smile | 1.5 fh.a.five hip /.1 ~wig1x2.4 @star | 2.5 ck.c.five:0,12,5 hip t8 ~drum.8x2 @warm' },
  c_goggle: { typing: '0 fl.d.five fl.d.five n14 ~drumM1x4.2 @focus | 1.3 fl.d.five fl.d.five ~rollB.6x4.4 @think | 2.1 fc.d.one hip /.1 ~nod1x2 n6 | 2.7 bf.u.ok hip n0 @smug',
    penspin: '0 bf.i.duo hip ~bun.6x3 @bored | 1.2 bf.i.duo hip ~bun.8x4.4 t5 @cool | 2.2 ch.i.pinch hip n8 ~rub1x2 @smirk' },
  c_violet: { mudra: '0 ch.i.five ch.i.fist n6 ~close1x1.2 @focus | 1.0 ch.i.duo ch.i.fist /.12 @glare | 1.5 fr.p.five hip /.09 p6 ~star1x3 @kiai | 2.4 ch.i.duo hip p0 n6 @cool',
    incense: '0 cu.i.pinch hip n6 ~rub1x1.6 @calm | 1.2 cu.i.five hip /.4 ~wave.8x1 n0 | 2.3 ch.i.flat dn.X.flat /.3 n8 @calm' },
  c_spark: { fingersnap: '0 bf.i.snap bf.i.snap ~snapM1x2.4 @cocky | 1.3 bf.i.snap bf.i.snap ~snapB1x2.4 +sway6x1.2 @grin | 2.3 fr.f.gun fr.f.gun /.08 ~bangB1x2.4 t5 @wink',
    chips: '0 fl.a.five hip n8 ~drum1x3.4 @cool | 1.2 fl.a.grip hip /.12 @smirk | 1.6 fr.d.five hip /.12 p7 ~star1x3 @cocky | 2.5 lo.n.gun lo.n.gun /.2 p0 n-4 @wink' },
  c_libero: { promise5: '0 bf.w.pinky hip t6 ~hook1x1.6 @smile | 1.2 fr.t.pinky fr.t.pinky /.2 p5 ~hookB1x2 @warm | 2.3 hh.c.flat hip p0 t0 n6 @proud',
    origami: '0 ct.h.pinch:12 ct.h.pinch:12 n13 ~pinM1x2.2 @focus | 1.4 cu.t.five cu.t.five /.2 ~petalB1x1.4 @oh | 2.3 fh.t.five fh.t.five /.2 n-2 ~waveM1x2.4 @laugh' },
};
for (const w in FINGERS) Object.assign(W[w], FINGERS[w]);
// What somebody does with herself while she waits for the whistle. Little things: hair behind the ear, a fringe that is in the way, cold fingers, a wave to somebody in the stands.
const WAIT = {
  tuck: '0 er.i.soft hang n6 t4 @calm | .35 er.c.soft hang /.25 t8 @smile | 1.2 ch.c.soft hang /.3 t0 n0 @smile | 1.7 hang hang =2.2',
  twintails: '0 er.i.soft er.i.soft n5 @calm | .4 er.a.grip er.a.grip /.26 t5 +pumpM.018x1.6 @smile | 1.3 er.i.soft er.i.soft t-4 | 1.8 hang hang /.35 t0 n-2 @focus =2.5',
  ponytail: '0 nape nape n8 @focus | .5 nape nape +pumpM.02x2.6 n4 | 1.6 nape nape t6 | 2.0 yes yes /.2 t0 n-3 @bold =2.8',
  fringe: '0 hip hip n-6 @pout | .4 hip hip n-11 @huff | .9 fo.a.five hip ~wave.6x2 n0 @smile | 1.9 hip hip =2.4',
  cheeks: '0 ck.i.flat ck.i.flat n4 @focus | .3 ck.i.flat ck.i.flat +pushB.02x3 @grit | 1.2 yes yes /.16 p4 @burn =2.2',
  stretchfingers: '0 ct.a.five ct.A.flat n8 @calm | .3 ct.a.five ct.A.flat ~wave.8x1.4 | 1.3 ct.A.flat ct.a.five /.2 ~waveB.8x1.4 | 2.4 hip hip @focus =2.8',
  hello: '0 hi.u.four hip u28 @smile | .25 hi.u.four hip u28 ~bye1x2.6 @open | 1.6 hip hip u0 @smile =2.1',
  peace: '0 rb.v.two hip t6 @tongue | .3 rb.v.two hip ~sci1x2.4 | 1.3 hip hip t0 @smile =1.8',
  hum: '0 lo.d.one hip n4 @smile | .2 lo.d.one hip ~nod1x2.87 +sway3x1.43 | 2.3 hip hip @calm =2.7',
  plan: '0 fc.U.five hip n10 ~count1x2.4 @think | 2.2 hip hip n0 @bold =2.7',
  sweat: '0 fo.a.fist hip n6 @phew | .4 fo.a.fist hip +shake.05x1.2 | 1.5 hip hip n-3 @relief =2.0',
  think: '0 mo.i.one hip n4 u8 @think | .5 mo.i.one hip ~nod.6x1.6 | 1.7 fc.u.one hip /.16 n-2 u0 @star =2.4',
  shy: '0 ct.i.one ct.i.one n10 @shy | .3 ct.i.one ct.i.one ~nodM.6x1.8 t5 | 1.6 back hip n0 t0 @smile =2.2',
  reachup: '0 ov.a.flat ov.a.flat /.5 n-8 @relief | 1.1 ov.a.flat ov.a.flat r7 | 1.8 ov.a.flat ov.a.flat r-7 | 2.5 hip hip r0 n0 @smile =3.0',
  dust: '0 ct.a.flat ct.A.flat n6 @calm | .2 ct.a.flat ct.A.flat +pushM.03x3 | 1.1 hip hip n-3 @bold =1.6',
  drum: '0 ck.c.five rb.c.flat n5 t6 ~drum1x2 @bored | 1.5 hip hip n0 t0 @focus =2.0',
  knuckle: '0 ct.c.fist ct.c.flat n8 @cool | .4 ct.c.fist ct.c.flat | 1.1 ct.c.flat ct.c.fist /.2 | 1.8 hip hip n-3 @glare =2.3',
  neck: '0 nape hip t9 @bored | .7 nape hip t-6 +twist5x1.2 | 1.6 hip hip t0 n-3 @focus =2.1',
  snaps: '0 bf.i.snap hip t4 ~snap1x2.87 +sway3x1.43 @cocky | 1.6 hip hip t0 @grin =2.1',
  okay: '0 hi.u.ok hip u26 @smile | .8 hi.u.ok hip u26 ~pin.5x2 @wink | 1.5 hip hip u0 =2.0',
};
export const WAITING = {}; for (const k in WAIT) WAITING[k] = sign(WAIT[k]);
export const HABIT = {
  ace: ['knuckle', 'cheeks', 'sweat', 'fringe'], setter: ['hum', 'hello', 'think', 'tuck', 'plan', 'okay'], quick: ['peace', 'stretchfingers', 'hello', 'reachup', 'hum'], lefty: ['stretchfingers', 'tuck', 'hum', 'reachup', 'snaps'], elegant: ['tuck', 'ponytail', 'drum', 'stretchfingers', 'fringe'], tower: ['neck', 'drum', 'knuckle', 'dust', 'sweat'], libero: ['peace', 'hello', 'shy', 'cheeks', 'hum', 'okay'], xia: ['hello', 'tuck', 'stretchfingers', 'hum', 'reachup'], han: ['neck', 'knuckle', 'dust', 'reachup'], tang: ['peace', 'snaps', 'shy', 'fringe', 'okay'],
  i_goggle: ['think', 'plan', 'dust', 'tuck'], i_cannon: ['knuckle', 'cheeks', 'neck'], i_wall: ['knuckle', 'neck', 'dust', 'drum'], i_violet: ['sweat', 'stretchfingers', 'fringe', 'tuck'], i_wave: ['tuck', 'hello', 'dust', 'reachup'], i_giant: ['reachup', 'neck', 'okay', 'sweat'], i_libero: ['reachup', 'cheeks', 'peace'],
  b_shadow: ['fringe', 'shy', 'drum', 'stretchfingers'], b_wave: ['tuck', 'stretchfingers', 'hum', 'fringe'], b_spark: ['snaps', 'peace', 'hum'], b_violet: ['ponytail', 'drum', 'snaps', 'neck'], b_cannon: ['twintails', 'cheeks', 'peace', 'shy', 'okay'], b_wall: ['knuckle', 'reachup', 'cheeks', 'dust'], b_libero: ['shy', 'hello', 'cheeks', 'peace', 'hum'],
  c_shadow: ['fringe', 'drum', 'snaps', 'dust'], c_queen: ['fringe', 'drum', 'tuck', 'neck'], c_giant: ['reachup', 'neck', 'hum', 'shy'], c_goggle: ['think', 'plan', 'tuck', 'drum'], c_violet: ['stretchfingers', 'dust', 'ponytail', 'neck'], c_spark: ['snaps', 'hello', 'okay', 'peace'], c_libero: ['cheeks', 'tuck', 'plan', 'shy'],
};
// the hand that has nothing to say is part of her style too
const REST = { ace: 'hip', setter: 'back', quick: 'yes', lefty: 'hang', elegant: 'tail', tower: 'rb.c.fist', libero: 'pump', xia: 'hang', han: 'back', tang: 'hip', i_goggle: 'rb.c.flat', i_cannon: 'yes', i_wall: 'hip', i_violet: 'hang', i_wave: 'bl.c.flat', i_giant: 'back', i_libero: 'wing',
  b_shadow: 'back', b_wave: 'rb.c.soft', b_spark: 'lo.n.rock', b_violet: 'hip', b_cannon: 'tail', b_wall: 'yes', b_libero: 'pump', c_shadow: 'back', c_queen: 'hip', c_giant: 'hang', c_goggle: 'rb.c.flat', c_violet: 'rb.c.fist', c_spark: 'lo.n.gun', c_libero: 'hh.c.flat' };
// The other side of the net: what somebody does who has just lost a point. The first eight are for the one who let it fall.
const LOST = {
  myfault: '0 hang hang n10 @oh | .5 bf.u.flat hip n12 p7 @sorry | 1.9 hh.c.flat hip n14 p8 @sorry',
  pray: '0 ct.h.flat ct.h.flat n14 p12 @sorry | 1.7 ct.h.flat ct.h.flat n4 p4 @worry | 2.6 hip hip @huff',
  head: '0 tt.a.five tt.a.five n6 @shock | 1.7 nape nape n-10 p-4 @phew',
  squat: '0 knee knee d.30 h32 p16 n12 @teary | 2.1 knee knee d.12 h26 p10 n-6 @huff',
  fistlow: '0 ch.i.fist hip n8 @grit | .45 lo.d.fist hip /.14 p10 n12 @ow | 1.6 lo.d.fist hip n-4 p0 @huff',
  palm: '0 fl.D.flat hip n16 @blank | 1.5 fl.D.fist hip n12 @grit | 2.4 hip hip n-4 @glare',
  mouth: '0 mo.c.flat hip n10 @shock | 1.6 ck.c.flat hip n5 t5 @worry',
  onemore: '0 hip hip n12 @bitter | 1.1 fc.u.one hip n0 p4 @focus | 2.2 yes yes /.16 p6 @burn',
  knees: '0 knee knee h30 p16 n8 @sad | 2.0 knee knee h28 p14 n-8 @huff',
  sky: '0 hip hip n-16 p-5 @huff | 1.7 hip hip n8 t5 @bitter',
  wake: '0 hang hang n14 @sad | .9 ck.i.flat ck.i.flat n4 @grit | 1.2 ck.i.flat ck.i.flat +pushB.012x2.6 | 2.2 yes yes p6 n0 @burn',
  forehead: '0 fo.a.flat hip n8 @phew | .4 fo.a.flat hip +shake.04x1.1 | 1.8 hip hip n-6 @huff',
  chin: '0 cn.a.fist hip n6 @bitter | .4 cn.a.fist hip +shake.03x1.6 | 1.6 hip hip n4 @glare',
  hair: '0 er.i.five er.i.five n10 @sad | 1.2 er.i.five er.i.five n0 @focus | 2.2 yes yes /.18 @burn',
  folded: '0 crA crB n-4 @think | 1.9 crA crB n6 t6 @tch',
  chest: '0 hh.c.flat hip n-8 @pant | .3 hh.c.flat hip +push.02x.9 | 2.2 hh.c.fist hip n0 @focus',
  away: '0 hip hang u30 n8 @bitter | 1.9 hip hang u-18 n0 @huff',
  loose: '0 dn.n.soft dn.n.soft n8 @relief | .3 dn.n.soft dn.n.soft +shakeM.05x4.4 | 1.9 yes yes /.18 p4 n0 @focus',
  shrug: '0 dn.Y.flat dn.Y.flat l.06 t7 @pout | 1.6 hip hip l0 t0 @huff',
  behind: '0 back back n-8 p-4 @blank | 1.9 back back n10 @sad',
  brow: '0 ey.c.pinch hip n12 @tch | 1.7 hip hip n0 @calm',
  thigh: '0 knee hang h24 p14 @ow | .4 knee hang +pump.05x2 | 1.7 hip hip h0 p0 @grit',
  what: '0 hip hip u24 n4 @oh | .9 hip hip u-24 | 1.8 fr.D.flat hip u0 t6 @worry',
  calmly: '0 fl.d.flat fl.d.flat @calm | .4 fl.d.flat fl.d.flat +pumpB.03x1.3 @relief | 2.0 yes hip @focus',
};
export const LOSS = {}, FAULT = new Set(Object.keys(LOST).slice(0, 8)); for (const k in LOST) LOSS[k] = sign(LOST[k]);
export const OWN = {}, MINE = {}, PAIRS = {}, SIGN = {};
for (const w in W) { MINE[w] = [...W[w].keep]; for (const k in W[w]) if (k !== 'keep') { const id = w + ':' + k; try { OWN[id] = sign(W[w][k], REST[w]); } catch (e) { throw Error(id + ' ' + e.message); } MINE[w].push(id); } }
for (const w in MINE) portraits(w).forEach((J, i) => {
  const id = w + ':photo' + i;
  OWN[id] = J;
  MINE[w].push(id);
});
// The original close poses were measured on a thinner jersey. Re-key the
// approach AND the release in local coordinates, without reactive IK offsets.
// The amount of extra space at the wrist varies with the individual gesture.
const refit = {
  'ace:cannon': 29,
  'ace:blast': 49,
  'ace:first': 50,
  'ace:four': 48,
  'ace:knuckleroll': 40,
  'ace:launch': 41,
  'ace:photo1': 55,
  'ace:thumbself': 51,
  'b_cannon:photo3': 26,
  'b_violet:hammer': 60,
  'b_violet:quickdraw': 60,
  'b_wall:photo0': 30,
  'b_wave:jade': 31,
  'b_wave:bowknot': 29,
  'b_wave:leaves': 31,
  'b_wave:zither': 30,
  'c_giant:photo0': 33,
  'c_giant:photo1': 39,
  'c_goggle:hourglass': 26,
  'c_goggle:penspin': 40,
  'c_goggle:photo0': 32,
  'c_libero:candle': 28,
  'c_libero:oath': 28,
  'c_libero:three3': 28,
  'c_libero:key': 32,
  'c_libero:promise5': 32,
  'c_queen:phoenix': 48,
  'c_queen:photo0': 32,
  'c_queen:photo1': 38,
  'c_violet:burnpaper': 32,
  'c_violet:incense': 32,
  'c_violet:mudra': 48,
  'c_violet:onehand': 38,
  'c_violet:photo1': 30,
  'c_violet:palmwave': 28,
  'c_violet:seals': 40,
  'c_violet:twinblades': 31,
  'crest': 66,
  'dust': 32,
  'elegant:arc': 32,
  'elegant:eleven': 31,
  'elegant:fingertip': 42,
  'han:boulder': 35,
  'han:counter': 35,
  'han:fifteen': 36,
  'han:mist': 41,
  'han:pebble': 35,
  'han:plank': 40,
  'han:shove2': 35,
  'han:twofinger': 35,
  'han:watching': 35,
  'i_cannon:chop': 96,
  'i_cannon:knuckles': 50,
  'i_cannon:photo0': 36,
  'i_cannon:photo1': 34,
  'i_cannon:photo2': 39,
  'i_cannon:photo3': 30,
  'i_giant:photo0': 26,
  'i_giant:photo3': 34,
  'i_giant:polish': 36,
  'i_goggle:chalk': 31,
  'i_libero:photo0': 34,
  'i_violet:wash': 32,
  'i_violet:lotus': 45,
  'i_wall:beckon': 69,
  'i_wall:come5': 69,
  'i_wall:photo0': 35,
  'i_wall:photo1': 31,
  'i_wave:give': 33,
  'itsme': 36,
  'lefty:photo3': 31,
  'rollup': 38,
  'setter:baton': 33,
  'spin': 34,
  'tang:cheek': 18,
  'tang:ghosty': 69,
  'tang:wrapper': 35,
  'thinker': 30,
  'xia:breeze': 30,
  'xia:fishing': 68,
};
for (const [id,mm] of Object.entries(refit)) {
  const source = OWN[id] || SOLO[id];
  OWN[id] = { ...source, k: source.k.map(([t,d,pose]) => {
    const p = { ...pose };
    for (const side of ['a','b']) {
      const q = p[side];
      if (!Array.isArray(q)) continue;
      const [part,x,y,z] = q;
      if (part === 'hips' && (id.startsWith('han:') || id === 'i_giant:polish' || id === 'i_cannon:photo1')) {
        p[side] = ARM.hang;
      } else if (part === 'chest' && z > .06 && (z < .33 || id === 'han:fifteen') || part === 'head' && z > .05 && y < 0) {
        p[side] = q.slice();
        p[side][3] += mm / 1000;
        if (id === 'c_violet:mudra') p[side][1] += .048;
        if (id === 'c_libero:candle' && side === 'b') p[side][1] += .078;
        if (id.includes(':photo') && y < -.13) p[side][1] += id === 'i_cannon:photo1' ? .105 : .054;
        if (id === 'i_cannon:photo1' && part === 'head') p[side][1] += .055;
      } else if (part === 'hips' && z < -.12 && id !== 'elegant:fingertip') {
        p[side] = [...q];
        p[side][1] = .19;
        p[side][3] = -.162;
      } else if (part === 'hips' && z >= -.04) {
        p[side] = q.slice();
        p[side][1] += mm * .00068 + (id === 'i_wall:photo1' ? .021 : 0);
      }
    }
    return [t,d,p];
  }) };
}
// Her first portrait is also her introduction and the team photo pose.
for (const key in MINE) {
  const J = OWN[key + ':photo0'];
  // List the new clips in her album in the same order as the original cards.
  MINE[key].push(...ENCORE[key]);
  acknowledgements(key).forEach((J,i)=>{
    const id=key+':ack'+i;
    OWN[id]=J; MINE[key].push(id);
  });
  SIGN[key] = { o: { ...J.k[0][2], ...J.k[1][2] }, e: J.e[1][1] };
}
// Two halves of her gestures make a new one: what she does behind the scorer, and what is left when she has shown all the others in one match.
for (const w in W) { const L = Object.keys(W[w]).filter(k => k !== 'keep'); PAIRS[w] = L.flatMap(a => L.filter(b => b !== a).map(b => w + ':' + a + '~' + b)); }
const mix = id => { const [w, q] = id.split(':'), [a, b] = q.split('~'), cut = 1.5, at = s => s.split('|').map(p => { const m = /^\s*([\d.]+)([\s\S]*)$/.exec(p); return [+m[1], m[2]]; }), A = at(W[w][a]).filter(([t]) => t < cut - .15), B = at(W[w][b]).filter(([t]) => t < 2.3), plain = ' p0 n0 r0 w0 t0 u0 d0 h0 s0 f0 l0 k0'; return [...A.map(([t, s]) => t + s), ...B.map(([t, s], i) => (t + cut).toFixed(2) + (i ? s : s.replace(/^\s*(\S+\s+\S+)/, ' $1' + plain)))].join('|') + ' =4.2'; };
export const cardOf = id => OWN[id] || SOLO[id] || (/:encore(?:[0-9]|[1-9][0-9])$/.test(id) && ENCORE[id.split(':')[0]] ? encore(id) : undefined) || (id.includes('~') ? OWN[id] = sign(mix(id), REST[id.split(':')[0]]) : undefined);
