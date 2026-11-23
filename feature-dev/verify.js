const fs=require('fs'),path=require('path'),assert=require('assert');
function verify(base=__dirname){
 const load=n=>JSON.parse(fs.readFileSync(path.join(base,n),'utf8'));
 const source=load('data.json'),generated=load('output/simulated-rooms.json'),metrics=load('output/metrics.json'),adjustments=load('output/adjustments.json');
 const sum=xs=>xs.reduce((a,b)=>a+b,0);let rounds=0,candles=0;
 assert.equal(generated.rooms.length,source.records.length);assert.equal(metrics.members.length,source.users.filter(u=>u.participateInRanking===true).length);
 for(const room of generated.rooms){assert(room.rounds.length>=8&&room.rounds.length<=12);assert(room.settlement.raw.table>=150&&room.settlement.raw.table<=200);rounds+=room.rounds.length;assert.equal(sum(Object.values(room.settlement.raw)),0);for(const r of room.rounds){assert.equal(sum(Object.values(r.scores)),0);assert(r.scores.table>=0);assert(Object.values(r.scores).every(Number.isSafeInteger));}const correction=adjustments.find(x=>x.roomId===room.id);for(const p of room.players){assert.equal(sum(room.rounds.map(r=>r.scores[p.id])),source.records[room.sourceIndex].scores[p.name]+correction.adjustment[p.name]);}}
 const axes=[['roundMean',false],['prr',false],['plr',false],['sigma',true],['lateMean',false],['trailingMean',false]];
 for(const m of metrics.members){const all=[],late=[],trailing=[];let running=0;assert.equal(m.candles.length,m.matches);
  for(const c of m.candles){const room=generated.rooms.find(r=>r.id===c.roomId);let within=0;const points=[running];for(let i=0;i<room.rounds.length;i++){const n=room.rounds[i].scores[m.id];all.push(n);if(i>=Math.floor(room.rounds.length/2))late.push(n);if(within<0)trailing.push(n);within+=n;points.push(running+within);}assert.equal(c.open,running);assert.equal(c.close,running+within);assert.equal(c.high,Math.max(...points));assert.equal(c.low,Math.min(...points));running+=within;candles++;}
  assert.equal(m.totalRounds,all.length);assert.equal(m.totalScore,sum(all));assert.equal(m.roundMean,sum(all)/all.length);assert.equal(m.prr,all.filter(x=>x>0).length/all.length);assert.equal(m.lateMean,sum(late)/late.length);assert.equal(m.trailingSamples,trailing.length);assert.equal(m.trailingMean,trailing.length?sum(trailing)/trailing.length:null);
  axes.forEach(([key,inverse],i)=>{const range=metrics.ranges[i];let expected=50;if(key==='plr'&&m.noLoss)expected=100;else if(Number.isFinite(m[key])&&range.min!==null&&range.min!==range.max)expected=Math.max(0,Math.min(100,100*(inverse?range.max-m[key]:m[key]-range.min)/(range.max-range.min)));assert(Math.abs(expected-m.radar[i])<1e-9);});
  for(const type of ['radar','kline']){const svg=fs.readFileSync(path.join(base,'output/charts',m.id+'-'+type+'.svg'),'utf8');assert(svg.startsWith('<svg'));assert(!/NaN|Infinity/.test(svg));}
 }
 return {matches:generated.rooms.length,rounds,members:metrics.members.length,candles,independentVerification:'passed'};
}
module.exports=verify;if(require.main===module)console.log(verify());
