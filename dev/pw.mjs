import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
const require=createRequire(import.meta.url);
const path=require.resolve('playwright',{paths:[process.cwd(),import.meta.dirname,'/opt/npm-tools']});
export const {chromium}=require(path);
const executablePath=process.env.CHROME_PATH||['/usr/bin/google-chrome','/usr/bin/chromium'].find(f=>existsSync(f));
export const launch=()=>chromium.launch({executablePath,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking','--autoplay-policy=no-user-gesture-required']});
