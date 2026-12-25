// Write the palette and the asset keys for Blender. Run from the game root.
import { PLAYERS, TEAMS } from '../js/config.js';
import { LOOKS } from '../js/looks.js';
const roster = {};
for(const club of Object.values(TEAMS)){
  for(const key of [...club.six,club.libero,...club.bench||[]]){
    const {style, skin} = LOOKS[key], {name,no,h} = PLAYERS[key];
    const {main,acc,dark} = club.col;
    roster[key]={name,no,h,style,team:club.id,skin,main:key===club.libero?acc:main,trim:key===club.libero?main:acc,dark};
  }
}
console.log(JSON.stringify(roster));
