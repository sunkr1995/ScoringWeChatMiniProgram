// 单圈极值归因：仅使用真实逐圈分，不代表玩家之间的实际转账。
function calculate(rooms,uid){const pairs=new Map();let rounds=0;
 for(const room of rooms){if(room.status!=='closed'||(room.source==='simulation'&&room.previewMode!==true)||room.source==='legacy'||room.hasRealRoundDetails===false)continue;
  for(const round of room.rounds||[]){const participants=new Map();for(const p of room.players){if(p.id==='table'||!Object.prototype.hasOwnProperty.call(round.scores,p.id))continue;const key=p.userId||p.id;const existing=participants.get(key);if(existing)existing.score+=round.scores[p.id];else participants.set(key,{id:key,name:p.name,score:round.scores[p.id]});}const own=participants.get(uid);if(!own)continue;rounds++;const peers=Array.from(participants.values()).filter(p=>p.id!==uid);for(const p of peers){if(!pairs.has(p.id))pairs.set(p.id,{id:p.id,name:p.name,sharedRounds:0,blessingCount:0,blessingSum:0,burdenCount:0,burdenSum:0});pairs.get(p.id).sharedRounds++;}
   if(!own.score)continue;const positive=own.score>0,candidates=peers.filter(p=>positive?p.score<0:p.score>0);if(!candidates.length)continue;const extreme=(positive?Math.min:Math.max)(...candidates.map(p=>p.score));for(const p of candidates.filter(p=>p.score===extreme)){const value=pairs.get(p.id);if(positive){value.blessingCount++;value.blessingSum+=own.score;}else{value.burdenCount++;value.burdenSum+=Math.abs(own.score);}}
  }
 }
 const all=Array.from(pairs.values());const select=kind=>{const count=kind+'Count',sum=kind+'Sum',sorted=all.filter(x=>x[count]>0).sort((a,b)=>b[count]-a[count]||b[sum]-a[sum]);if(!sorted.length)return [];return sorted.filter(x=>x[count]===sorted[0][count]&&x[sum]===sorted[0][sum]);};return {rounds,pairs:all.sort((a,b)=>b.blessingCount-a.blessingCount||b.blessingSum-a.blessingSum),blessing:select('blessing'),burden:select('burden')};
}
module.exports={calculate};
