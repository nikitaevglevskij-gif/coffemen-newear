import { createRequire } from 'node:module';
import {writeFile,mkdir} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require('../.tools/node_modules/playwright');
const label=process.argv[2]||'current';
const browser=await chromium.launch({headless:true,channel:'chromium'});
await mkdir('test-results',{recursive:true});
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});
await page.route('https://mc.yandex.ru/**',r=>r.abort());
await page.goto(process.env.TEST_URL||'http://127.0.0.1:5173/');
await page.evaluate(()=>document.fonts.ready);
await page.locator('#tips').scrollIntoViewIfNeeded();
await page.evaluate(()=>{
 for(const a of document.getAnimations()) if(!a.effect?.target?.closest('.tips-border-glow')) a.pause();
});
await page.waitForTimeout(600);
await page.screenshot({path:`test-results/glow-${label}.png`});
const client=await page.context().newCDPSession(page);
await client.send('Performance.enable');
await client.send('Emulation.setCPUThrottlingRate',{rate:6});
const chunks=[];
client.on('Tracing.dataCollected',e=>chunks.push(...e.value));
await client.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline',transferMode:'ReportEvents'});
const before=(await client.send('Performance.getMetrics')).metrics;
const frames=await page.evaluate(()=>new Promise(resolve=>{
 const times=[];let last;const end=performance.now()+4000;
 function tick(now){if(last!==undefined)times.push(now-last);last=now;if(now<end)requestAnimationFrame(tick);else resolve(times);}
 requestAnimationFrame(tick);
}));
const after=(await client.send('Performance.getMetrics')).metrics;
const done=new Promise(resolve=>client.once('Tracing.tracingComplete',resolve));
await client.send('Tracing.end');await done;
const events={};
for(const name of ['Layout','UpdateLayoutTree','Paint','PrePaint']){
 const matches=chunks.filter(e=>e.name===name&&e.ph==='X');
 events[name]={count:matches.length,totalMs:+(matches.reduce((s,e)=>s+(e.dur||0),0)/1000).toFixed(2)};
}
const metrics={};
for(const key of ['LayoutCount','RecalcStyleCount','LayoutDuration','RecalcStyleDuration','ScriptDuration','TaskDuration'])metrics[key]=after.find(x=>x.name===key).value-before.find(x=>x.name===key).value;
const sorted=[...frames].sort((a,b)=>a-b);
const report={label,engine:'Chromium',width:390,height:844,dpr:3,cpuThrottle:6,seconds:4,events,metrics,frames:{count:frames.length,median:sorted[Math.floor(sorted.length*.5)],p95:sorted[Math.floor(sorted.length*.95)],over34ms:frames.filter(x=>x>34).length}};
await writeFile(`test-results/glow-${label}-profile.json`,JSON.stringify(report,null,2));
await writeFile(`test-results/glow-${label}-trace.json`,JSON.stringify({traceEvents:chunks}));
console.log(JSON.stringify(report,null,2));
await browser.close();
