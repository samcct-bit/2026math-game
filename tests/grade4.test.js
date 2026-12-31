import assert from 'node:assert/strict';
import {test} from 'node:test';
import {questionById,buildNewRound,scoreNewRound,normalizeNewAnswer} from '../public/grade4-questions.js';
import {chartMarkup} from '../public/grade4-charts.js';
const slugs=['decimals','operations','fractions','statistics','review-one','review-two'];
function signature(q){return q.prompt+JSON.stringify(q.chart??null);}
for(const slug of slugs){
  test(slug+'：題型、最近三次不重複、伺服器驗算',()=>{
    let prior=[],prevRound=[];
    for(let i=0;i<24;i++){
      const round=buildNewRound(slug,new Set(prior.flatMap(r=>r.map(q=>q.id))));
      assert.equal(round.length,12);
      assert.deepEqual(round.reduce((n,q)=>(n[q.type]++,n),{choice:0,compare:0,fill:0}),{choice:7,compare:3,fill:2});
      const priorSig=new Set(prior.flatMap(r=>r.map(signature)));
      for(const q of round){
        assert(!priorSig.has(signature(q)));
        assert.equal(q.answer,questionById(q.id).answer);
        if(q.type==='choice'){assert.equal(q.choices.length,4);assert.equal(new Set(q.choices.map(normalizeNewAnswer)).size,4);assert(q.choices.includes(q.answer));}
        if(q.chart)assert.match(chartMarkup(q.chart),/<figure/);
      }
      const records=round.map(q=>({id:q.id,attempts:[q.answer]}));
      assert.equal(scoreNewRound(slug,records),240);
      const first=round.findIndex(q=>q.type==='choice');records[first].attempts.unshift(round[first].choices.find(a=>a!==round[first].answer));assert.equal(scoreNewRound(slug,records),235);
      assert.equal(scoreNewRound(slug,records.slice(1)),null);
      assert.equal(scoreNewRound(slug,[...records.slice(0,-1),records[0]]),null);
      prior=[...prior,round].slice(-3); prevRound=round;
    }
  });
  test(slug+'：500組種子驗證',()=>{
    for(let seed=1;seed<=500;seed++)for(let slot=0;slot<12;slot++){
      const q=questionById(slug+':'+slot+':'+seed);
      assert(q && q.prompt && q.hint && q.answer!==undefined);
      if(q.type==='choice'){assert.equal(new Set(q.choices.map(normalizeNewAnswer)).size,4,JSON.stringify(q));assert(q.choices.includes(q.answer));}
    }
  });
}
test('小數正規化',()=>{assert.equal(normalizeNewAnswer('２．５０'),'2.5');assert.equal(normalizeNewAnswer('0.50'),normalizeNewAnswer('.5'));});
