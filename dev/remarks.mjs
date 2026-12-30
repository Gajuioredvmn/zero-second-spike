// node dev/remarks.mjs [--audio]
// The optional pass checks the finished sprites, including the spelling
// and order of every clip (the key used for the second spoken phrase).
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { PLAYERS, TEAMS } from '../js/config.js';
import { CUES, remarksFor } from '../js/remarks.js';
import { ASIDE } from '../js/aside.js';

const expected = 'mine reach saved ask hit block good tip ace rally pressure win out set cover serve remind'.split(' ');
const roster = Object.keys(PLAYERS).sort();
assert.deepEqual(Object.keys(CUES).sort(),roster);
assert.deepEqual(Object.keys(ASIDE).sort(),roster);
const clean = s => s.replace(/[^\p{Script=Han}]/gu,'');
const singles=new Set(), doubles=new Set(), aside=new Set();
const sprites=new URL('../assets/calls/',import.meta.url);
const audio=process.argv.includes('--audio');
// Four original clubs have archival sprites. Runtime uses only the
// original voice cast checked separately by dev/court-voice.mjs.
const archives=new Set(['gale','iron','bolt','crown'].flatMap(key=>{
  const team=TEAMS[key]; return [...team.six,team.libero,...(team.bench||[])];
}));
assert.equal(archives.size,31);
let covered=0;
for (const key of roster) {
  const script=CUES[key], breaks=ASIDE[key];
  const local=new Set(), pairs=new Set();
  assert.deepEqual(Object.keys(script),expected,key);
  for (const event of expected) {
    assert.equal(script[event].length,8,key+' '+event);
    for(const line of script[event]) {
      assert(line.length>0 && line.length<=10 && line===clean(line),key+' '+line);
      assert(!singles.has(line),key+' duplicate take '+line);
      singles.add(line); local.add(line);
    }
  }
  for(const event of expected) {
    const lines=remarksFor(key,event);
    assert.deepEqual(lines.filter(a=>a.length===1).flat(),script[event]);
    for(const [first,second] of lines) {
      assert(script[event].includes(first));
      if(!second)continue;
      assert(local.has(second) && first!==second);
      // Pauses, punctuation and variant typography are not new dialogue.
      const id=clean(first+second);
      assert(!doubles.has(id),key+' duplicate exchange '+id);
      doubles.add(id); pairs.add(id);
    }
  }
  assert(pairs.size>=1000,key+' insufficient two-part calls');
  assert.equal(breaks.length,5,key);
  for (const line of breaks) {
    const text=clean(line);
    assert(text.length>=7 && text.length<=12,key+' '+line);
    assert(!aside.has(text) && !singles.has(text),key+' duplicate aside '+text);
    aside.add(text);
  }
  if(audio && archives.has(key)) {
    const {rows,file}=JSON.parse(await readFile(new URL(key+'.json',sprites),'utf8'));
    assert(file.startsWith(key+'-') && (await stat(new URL(file,sprites))).size>0,key);
    const expectedRows={...script,rest:breaks.slice(0,3),party:breaks.slice(3)};
    for(const [event,lines] of Object.entries(expectedRows)){
      assert.deepEqual(rows[event]?.map(r=>r[0]),lines,key+' stale '+event);
      for (const [,start,duration,lips] of rows[event]){
        assert(start>=0 && duration>0 && Number.isFinite(start+duration));
        assert(Math.abs(lips.length/2-duration/.06)<=1.01,key+' lip length '+event);
      }
    }
    const lookup=new Map(Object.values(rows).flat().map(row=>[row[0],row]));
    for(const line of local)assert(lookup.has(line),key+' missing '+line);
    covered+=pairs.size;
  }
}
console.log(roster.length,'players,',singles.size,'short takes,',doubles.size,'unique two-part calls,',aside.size,'bench and victory lines');
if(audio){
  assert.equal(covered,archives.size*17*64);
  console.log(archives.size,'archival sprites verified,',covered,'pairs. No recording for',roster.length-archives.size,'new players.');
}
