import {headshot} from './sculpt.js';
// Small portraits of everybody for menus: one picture for all (tools/faces.py), cut by CSS.
export const ORDER = 'setter ace quick lefty elegant tower libero xia han tang i_goggle i_cannon i_wall i_violet i_wave i_giant i_libero b_shadow b_wave b_spark b_violet b_cannon b_wall b_libero c_shadow c_queen c_giant c_goggle c_violet c_spark c_libero t_chart t_wake t_reef t_sail t_rill t_bank t_pearl r_tempo r_brass r_sync r_echo r_swing r_bass r_click p_stem p_ridge p_ash p_peak p_leaf p_grove p_moss f_lens f_dawn f_arc f_glint f_prism f_halo f_lux'.split(' ');
const C = 8, R = Math.ceil(ORDER.length / C);
export const facePos = key => { const i = ORDER.indexOf(key), c = i % C, r = Math.floor(i / C); return i < 0 ? '' : `${(c / (C - 1) * 100).toFixed(3)}% ${(r / (R - 1) * 100).toFixed(3)}%`; };
// an element that shows her face; size and frame come from the style sheet
// the people of the town have a picture of their own (assets/faces2.webp, six across, three down)
const TOWN = 's_mei s_yue s_chun s_mai s_ayu s_hua s_lan s_feng s_qing s_ru s_dan s_ke s_die s_shan s_wen s_sha s_hai s_bo'.split(' ');
// the player's own player is drawn on the spot
let mine = ''; export const setMine = u => { mine = u; for (const e of document.querySelectorAll('.fc.me')) e.style.backgroundImage = `url(${u})`; };
function paint(e,key) {
  if(key==='me'){e.style.backgroundImage=mine?'url('+mine+')':'none';return;}
  const t=TOWN.indexOf(key), img=headshot(key);
  e.style.backgroundImage=img?'url("'+img+'")':'';
  e.style.backgroundSize=img?'100% 100%':'';
  e.style.backgroundPosition=img?'center':t<0?facePos(key):`${t % 6 * 20}% ${(t / 6 | 0) * 50}%`;
}
export function refreshFaces(key){
  for(const e of document.querySelectorAll('.fc[data-k]'))if(e.dataset.k===key)paint(e,key);
}
export function face(key, cls = '') {
  const e=document.createElement('i');
  e.className='fc '+(key==='me'?'me ':TOWN.includes(key)?'tf ':'')+cls;
  e.dataset.k=key;
  paint(e,key);
  return e;
}
