const assert=require('assert'),Q=require('../cloudfunctions/mahjong/team-rooms'),A=require('../miniprogram/lib/analytics'),TR=require('../miniprogram/lib/team-results');
async function run(){
 const year=Q.range({mode:'year',year:'2026'}),month=Q.range({mode:'month',month:'2026-02'});
 assert.equal(year.start,Date.parse('2025-12-31T16:00:00Z'));assert.equal(year.end,Date.parse('2026-12-31T16:00:00Z'));assert.equal(month.end,Date.parse('2026-02-28T16:00:00Z'));assert.equal(Q.range({mode:'all'}),null);assert.throws(()=>Q.range({mode:'month',month:'2026-13'}));
 const make=(id,time,teamId='t')=>({id,teamId,kind:'room',status:'closed',createdAt:time,players:[{id:'u',userId:'u',name:'我'},{id:'v',userId:'v',name:'对手'}],rounds:[{scores:{u:10,v:-10},history:[{secret:'unused'}]}],requests:{unused:1},members:['u','v']});
 const records=[make('before',year.start-1),make('start',year.start),make('last',year.end-1),make('after',year.end),make('other',year.start,'other')];const command={gte:v=>r=>r>=v,lt:v=>r=>r<v,and:(...ops)=>r=>ops.every(op=>op(r))};let queries=[];
 const entities={where(where){queries.push(where);let rows=records.filter(r=>Object.entries(where).every(([k,v])=>typeof v==='function'?v(r[k]):r[k]===v));return {field(){return this;},orderBy(k,d){rows.sort((a,b)=>(a[k]-b[k])*(d==='asc'?1:-1));return this;},limit(n){rows=rows.slice(0,n);return this;},async get(){return {data:rows};}};}};
 const result=await Q.load(entities,command,'t',{mode:'year',year:'2026'},async q=>(await q.get()).data);
 assert.deepEqual(result.rooms.map(r=>r.id),['start','last']);assert.equal(result.dates[0].createdAt,year.start-1);assert.equal(result.dates[1].createdAt,year.end);assert(!result.rooms[0].requests);assert(!result.rooms[0].rounds[0].history);assert(queries[0].createdAt);
 const expected=records.filter(r=>r.teamId==='t'&&r.createdAt>=year.start&&r.createdAt<year.end);assert.deepEqual(A.analyse(result.rooms,'u'),A.analyse(expected,'u'));assert.deepEqual(TR.build(result.rooms,{id:'t',people:[{id:'u',name:'我'}]}),TR.build(expected,{id:'t',people:[{id:'u',name:'我'}]}));
 return 'PASS 云端北京时间筛选边界、战队隔离、日期范围、精简返回及统计结果一致';
}
module.exports=run;
