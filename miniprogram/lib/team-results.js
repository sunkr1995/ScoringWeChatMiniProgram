const D=require('./domain');
function build(rooms,team){const people=team.people.map(p=>({id:p.id,name:p.name,total:0,games:0,highest:null,lowest:null})),byId=new Map(people.map(p=>[p.id,p]));
 const matches=rooms.filter(r=>r.teamId===team.id&&r.status==='closed'&&(r.source!=='simulation'||r.previewMode===true)&&r.rounds&&r.rounds.length).slice().sort((a,b)=>b.createdAt-a.createdAt||b.id.localeCompare(a.id)).map(r=>{const scores=D.totals(r),group=new Map();for(const p of r.players){if(!r.rounds.some(x=>Object.prototype.hasOwnProperty.call(x.scores,p.id)))continue;const id=p.userId||p.id;if(!group.has(id))group.set(id,{id,name:(byId.get(id)||p).name,member:byId.has(id),score:0});group.get(id).score+=scores[p.id]||0;}
  const players=Array.from(group.values());for(const p of players){const m=byId.get(p.id);if(!m)continue;m.total+=p.score;m.games++;m.highest=m.highest===null?p.score:Math.max(m.highest,p.score);m.lowest=m.lowest===null?p.score:Math.min(m.lowest,p.score);}
  return {id:r.id,createdAt:r.createdAt,timeText:new Date(r.createdAt+28800000).toISOString().replace('T',' ').slice(0,19),players,memberTotal:players.filter(p=>p.member).reduce((s,p)=>s+p.score,0),playerTotal:players.reduce((s,p)=>s+p.score,0),table:scores.table||0,legacy:r.source==='legacy'};});
 for(const match of matches)for(const p of match.players){const m=byId.get(p.id);p.highest=!!m&&p.score===m.highest;p.lowest=!!m&&p.score===m.lowest;p.tone=p.score>0?'pos':p.score<0?'neg':'zero';}
 const format=n=>n>0?'+'+n:String(n),tone=n=>n>0?'pos':n<0?'neg':'zero';
 people.forEach(p=>{p.totalText=format(p.total);p.totalTone=tone(p.total);p.highestText=p.highest===null?'暂无':format(p.highest);p.lowestText=p.lowest===null?'暂无':format(p.lowest);});
 const dates=new Map();matches.forEach(m=>{const d=m.timeText.slice(0,10);dates.set(d,(dates.get(d)||0)+1);});
 matches.forEach(m=>{m.year=m.timeText.slice(0,4);m.monthDay=m.timeText.slice(5,10);m.clock=dates.get(m.timeText.slice(0,10))>1?m.timeText.slice(11,16):'';m.cells=people.map(member=>{const p=m.players.find(p=>p.id===member.id);return {id:member.id,score:p?p.score:null,text:p?format(p.score):'—',tone:p?tone(p.score):'absent'};});});
 return {people,total:people.reduce((s,p)=>s+p.total,0),games:matches.length,matches,tableWidth:132+people.length*140};}
module.exports={build};
