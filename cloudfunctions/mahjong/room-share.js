// Public share responses deliberately omit user IDs, permissions and audit data.
function view(r){
 const ids=new Map(r.players.map((p,i)=>[p.id,'p'+i]));
 const scores=s=>Object.fromEntries(Object.entries(s||{}).filter(([id])=>id==='table'||ids.has(id)).map(([id,n])=>[id==='table'?'table':ids.get(id),n]));
 return {id:r.id,status:r.status,createdAt:r.createdAt,closedAt:r.closedAt,fee:!!r.fee,
  players:r.players.map(p=>({id:ids.get(p.id),name:p.name,avatar:p.avatar||''})),
  rounds:r.rounds.map((x,i)=>({id:'r'+i,sequence:x.sequence,time:x.time,scores:scores(x.scores)})),
  settlement:r.settlement?{raw:scores(r.settlement.raw),final:scores(r.settlement.final),multiplier:r.settlement.multiplier}:null};
}
module.exports={view};
