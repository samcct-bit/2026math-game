import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {scoreNewRound,questionById} from '../public/grade4-questions.js';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const scores=[];
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/scores'){
   res.setHeader('content-type','application/json');
   if(req.method==='POST'){
     let body='';for await(const c of req)body+=c;const s=JSON.parse(body);
     const score=scoreNewRound(s.unit,s.answers);
     assert.notEqual(score,null);scores.push({unit:s.unit,score});res.end(JSON.stringify({scores:[{classNo:s.classNo,studentNo:s.studentNo,score}]}));
   }else res.end(JSON.stringify({scores:[]}));
   return;
 }
 try{const file=resolve('public','.'+(url.pathname==='/'?'/index.html':url.pathname));res.setHeader('content-type',mime[extname(file)]??'text/plain');res.end(await readFile(file));}catch{res.statusCode=404;res.end('not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:850}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://fonts.googleapis.com/**',r=>r.abort());
 await page.route('https://fonts.gstatic.com/**',r=>r.abort());
 await page.goto(base);await page.locator('.unit-card').first().waitFor();
 assert.equal(await page.locator('.unit-card').count(),12);
 assert.equal(await page.locator('.rank-tab').count(),12);
 await page.screenshot({path:'/tmp/math-home.png',fullPage:true});
 await page.locator('[name=classNo]').fill('TEST');await page.locator('[name=studentNo]').fill('99');
 await page.locator('#loginForm button').click();
 await page.locator('#changeStudent').waitFor();
 for(const slug of ['decimals','operations','fractions','statistics','review-one','review-two']){
   await page.locator('[data-unit="'+slug+'"]').click();
   await page.locator('.game-card').waitFor();
   const rounds=await page.evaluate(slug=>JSON.parse(sessionStorage.getItem('recent:'+slug+':TEST:99')),slug);
   const qs=rounds.at(-1).map(questionById);
   for(let i=0;i<12;i++){
      const q=qs[i];
      if(q.chart){assert.equal(await page.locator('.stats-figure').count(),1);if(slug==='statistics'&&i===0)await page.screenshot({path:'/tmp/math-stats.png',fullPage:true});}
      if(i===0){const wrong=q.choices.find(x=>x!==q.answer);await page.locator('[data-answer]').evaluateAll((buttons,a)=>buttons.find(b=>b.dataset.answer===a).click(),wrong);assert.equal(await page.locator('#questionValue').innerText(),'15');}
      if(q.type==='fill'){await page.locator('#answer').fill(q.answer);await page.locator('#answerForm button').click();}
      else await page.locator('[data-answer]').evaluateAll((buttons,a)=>{const btn=buttons.find(b=>b.dataset.answer===a);if(!btn)throw Error('answer missing');btn.click();},q.answer);
      await page.locator('#nextButton').click();
   }
   await page.locator('.result-score').waitFor();assert.match(await page.locator('.result-score').innerText(),/235/);
   await page.locator('#home').click();await page.locator('.unit-card').first().waitFor();
   console.log(slug,'passed UI');
 }
 assert.equal(scores.length,6);
 // Existing challenge routing and teaching labs still render.
 for(const slug of ['large-numbers','multiplication','angles','division','kilometers','triangles']){
   await page.locator('[data-unit="'+slug+'"]').click();await page.locator('.game-card').waitFor();
   await page.locator('#quitBtn').click();await page.locator('.unit-card').first().waitFor();
 }
 await page.goto(base+'/triangle.html');assert.match(await page.title(),/三角形/);
 await page.goto(base+'/fraction.html');assert.match(await page.title(),/分數/);
 await page.goto(base+'/#math-train');await page.waitForTimeout(150);assert.match(await page.locator('main').innerText(),/火車/);
 assert.deepEqual(errors,[]);
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1});
 await mobile.goto(base);await mobile.locator('.unit-card').first().waitFor();
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);
 await mobile.screenshot({path:'/tmp/math-mobile.png',fullPage:true});
 console.log('12 cards, 12 tabs, 6 full games, existing game routes and mobile layout: passed');
}finally{await browser.close();server.close();}
