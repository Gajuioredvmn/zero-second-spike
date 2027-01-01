import {simulate} from './seasonstats.js';
import {TEAMS} from './config.js';

// Isolated match clocks, with no access to the live user save.
self.onmessage=({data:{games,gale}})=>{
  if(gale)TEAMS.gale.ai=gale;
  try{self.postMessage({results:games.map(simulate)});}
  catch(e){self.postMessage({error:String(e)});}
};
