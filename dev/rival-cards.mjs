// With the repo served at http://localhost:8000/ and a Playwright Chromium.
// The dev switch bypasses the pre-rendered poster cache.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { RIVALS } from '../js/config.js';
export async function bakeCards(page,url) {
  await page.addInitScript(()=>{ window.__hold=1; });
  await page.goto(new URL('index.html?dev=1&bakeCards=1',url).href);
  await page.waitForFunction(()=>window.dev?.title?.ready,null,{timeout:120000});
  await page.locator('#bGo').click();
  for (const id of RIVALS) {
    const canvas=page.locator('#lanes [data-id="'+id+'"] canvas');
    await canvas.waitFor({state:'attached',timeout:120000});
    const encoded=await canvas.evaluate(el=>el.toDataURL('image/webp',.92));
    assert(encoded.startsWith('data:image/webp;base64,'));
    const image=Buffer.from(encoded.split(',')[1],'base64');
    assert(image.length>4000,id);
    await writeFile(new URL('../assets/star_'+id+'.webp',import.meta.url),image);
  }
}
if (process.argv[1]===new URL(import.meta.url).pathname){
  const {chromium}=await import('playwright');
  const browser=await chromium.launch();
  try { await bakeCards(await browser.newPage(),process.argv[2]||'http://localhost:8000/'); }
  finally { await browser.close(); }
}
