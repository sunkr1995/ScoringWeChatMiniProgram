'use strict';
const check = (ok, msg) => { if (!ok) throw new Error(msg); };
const int = (n, min, max) => { check(Number.isSafeInteger(n) && n >= min && n <= max, '数值超出允许范围'); return n; };
const name = n => { n = String(n || '').trim(); check(n && Array.from(n).length <= 20, '名称需为1～20字'); return n; };
const admin = (t,u) => t.captain === u || t.admins.includes(u);
function totals(r) { const s={}; r.players.forEach(p=>s[p.id]=0); if(r.fee)s.table=0; r.rounds.forEach(x=>Object.keys(x.scores).forEach(k=>{s[k]=(s[k]||0)+x.scores[k];int(s[k],-Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER);}));return s; }
function room(id,u,n,now,teamId) {return {id,kind:'room',creator:u,members:[u],players:[{id:u,userId:u,name:name(n)}],rounds:[],fee:false,teamId:teamId||'',status:'active',createdAt:now,activity:now,version:0,requests:[]};}
function team(id,u,n,now){return {id,kind:'team',name:name(n),captain:u,admins:[],members:[u],people:[{id:u,name:'队长'}],balance:0,ledger:[],status:'active',createdAt:now,version:0,requests:[],transfer:null};}
function changeRoom(r,a,p,u,now,token){
 check(r.source!=='legacy','历史记录只读');if(r.requests.includes(token))return r;check(r.status==='active','牌局已结束');if(a!=='join')check(r.members.includes(u),'仅参与者可操作');
 if(a==='join'||a==='add'){if(a==='join'&&r.members.includes(u))return r;check(r.players.length<20,'最多20名玩家');const id=a==='join'?u:p.id;check(id&&!r.players.some(x=>x.id===id),'玩家已存在');r.players.push({id,userId:a==='join'?u:null,name:name(p.name)});if(a==='join')r.members.push(u);r.activity=now;}
 else if(a==='fee'){check(!r.rounds.length,'首次计分后台版锁定');r.fee=!!p.enabled;}
 else if(a==='team'){check(u===r.creator&&!r.rounds.length,'仅房主可在首圈前改战队');r.teamId=p.teamId||'';}
 else if(a==='score'||a==='edit'){
  check(r.players.length>=2,'至少两名玩家');check(r.version===p.version,'牌局已更新，请刷新');
  let old;if(a==='edit'){old=r.rounds[r.rounds.length-1];check(old&&old.id===p.roundId,'只能编辑最新一圈');}
  const roster=old?(old.roster||Object.keys(old.scores).filter(id=>id!=='table')):r.players.map(x=>x.id),spectators=p.spectators===undefined?[]:p.spectators;
  check(Array.isArray(spectators)&&new Set(spectators).size===spectators.length&&spectators.every(id=>roster.includes(id)),'旁观名单无效');
  const playing=roster.filter(id=>!spectators.includes(id));check(playing.length>=2,'本圈至少两名玩家上桌');
  const ids=playing.slice();if(r.fee)ids.push('table');
  check(p.scores&&typeof p.scores==='object'&&!Array.isArray(p.scores)&&Object.keys(p.scores).length===ids.length&&ids.every(k=>Object.prototype.hasOwnProperty.call(p.scores,k)),'分数未填全或人员已变化');
  ids.forEach(k=>int(p.scores[k],k==='table'?0:-1000000,1000000));check(ids.reduce((s,k)=>s+p.scores[k],0)===0,'含台版的本圈分数必须零和');
  if(old){old.history=old.history||[];old.history.push({scores:old.scores,roster:old.roster||roster,spectators:old.spectators||[],operator:old.operator,time:now});old.scores=p.scores;old.roster=roster;old.spectators=spectators;old.operator=u;old.updatedAt=now;}
  else r.rounds.push({id:p.roundId,sequence:r.rounds.length+1,scores:p.scores,roster,spectators,time:now,operator:u});
  totals(r);r.activity=now;
 }
 else if(a==='close'){int(p.multiplier,1,1000);const raw=totals(r);check(Object.values(raw).reduce((a,b)=>a+b,0)===0,'累计分含台版必须零和');const final={};Object.keys(raw).forEach(k=>{final[k]=raw[k]*p.multiplier;int(final[k],-Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER);});r.status='closed';r.closedAt=now;r.settlement={raw,final,multiplier:p.multiplier,reason:p.reason||'manual'};}
 else if(a==='claim'){const x=r.players.find(x=>x.id===p.id&&!x.userId);check(x,'身份不可认领');check(u!==r.creator,'房主已有自己的位置，不能认领其他玩家');check(!r.players.some(y=>y.userId===u&&y.id!==u),'你已认领本局的其他虚拟身份');check(!x.claimant||x.claimant===u,'该身份已有待确认申请');x.claimant=u;}
 else if(a==='acceptClaim'||a==='repairClaim'){
  check(r.creator===u,'仅房主可确认');const x=r.players.find(x=>x.id===p.id);check(x,'身份不存在');
  const claimant=a==='repairClaim'?x.userId:x.claimant;check(claimant&&claimant!==r.creator,'认领身份无效');check(a==='repairClaim'||!x.userId,'请求已失效');
  const duplicates=r.players.filter(y=>y!==x&&y.userId===claimant);check(a!=='repairClaim'||duplicates.length,'没有重复身份');check(duplicates.every(y=>y.id===claimant),'该账号已绑定其他虚拟身份，请先核对');
  const remap=scores=>{const next=Object.assign({},scores);let has=Object.prototype.hasOwnProperty.call(next,x.id),sum=next[x.id]||0;for(const y of duplicates){if(Object.prototype.hasOwnProperty.call(next,y.id)){has=true;sum+=next[y.id];delete next[y.id];}}if(has){int(sum,-1000000,1000000);next[x.id]=sum;}return next;};
  const mapped=r.rounds.map(round=>({scores:remap(round.scores),history:(round.history||[]).map(h=>Object.assign({},h,{scores:remap(h.scores)}))}));
  r.identityMerges=r.identityMerges||[];r.identityMerges.push({target:x.id,removed:duplicates.map(y=>y.id),userId:claimant,operator:u,time:now,before:r.rounds.map(round=>({id:round.id,scores:round.scores,history:round.history||[]}))});
  r.rounds.forEach((round,i)=>{round.scores=mapped[i].scores;if(round.roster){round.roster=Array.from(new Set(round.roster.map(id=>duplicates.some(p=>p.id===id)?x.id:id)));round.spectators=round.roster.filter(id=>!Object.prototype.hasOwnProperty.call(round.scores,id));}if(round.history)round.history=mapped[i].history;});r.players=r.players.filter(y=>!duplicates.includes(y));x.userId=claimant;delete x.claimant;if(!r.members.includes(claimant))r.members.push(claimant);r.activity=now;
 }
 else throw Error('未知操作');r.version++;r.requests.push(token);return r;
}
function changeTeam(t,a,p,u,now,token){check(t.status==='active','战队已解散');if(t.requests.includes(token))return t;
 if(a==='join'){if(t.members.includes(u))return t;check(p.invite&&p.invite===t.invite,'邀请无效');t.members.push(u);t.people.push({id:u,name:name(p.name)});}
 else{check(t.members.includes(u),'仅战队成员可操作');
 if(a==='rename'){check(t.captain===u,'仅队长可修改战队名称');t.name=name(p.name);}
 else if(a==='fund'){check(admin(t,u),'仅管理员可修改');check(String(p.remark||'').trim(),'备注必填');let delta;
 if(p.type==='reverse'){const x=t.ledger.find(x=>x.id===p.originalId);check(x&&!x.reversedBy&&x.type!=='reverse','记录已冲销或不可冲销');delta=-x.delta;x.reversedBy=p.id;}
 else{int(p.amount,-Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER);check(['set','add','subtract'].includes(p.type),'无效类型');check(p.type==='set'||p.amount>0,'增减金额应大于0');delta=p.type==='set'?p.amount-t.balance:p.type==='add'?p.amount:-p.amount;}
 const before=t.balance;int(before+delta,-Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER);t.balance+=delta;t.ledger.push({id:p.id,type:p.type,originalId:p.originalId||'',delta,before,after:t.balance,remark:p.remark.trim(),operator:u,time:now});}
 else if(a==='admin'){check(t.captain===u&&p.target!==u&&t.members.includes(p.target),'仅队长可任免其他成员');t.admins=t.admins.filter(x=>x!==p.target);if(p.enabled)t.admins.push(p.target);}
 else if(a==='transfer'){check(t.captain===u&&p.target!==u&&t.members.includes(p.target)&&!t.transfer,'转让对象无效或已有邀请');t.transfer={from:u,to:p.target};}
 else if(a==='cancelTransfer'){check(t.captain===u,'仅队长可取消');t.transfer=null;}
 else if(a==='acceptTransfer'){check(t.transfer&&t.transfer.to===u,'无待接受邀请');const old=t.captain;t.captain=u;t.admins=t.admins.filter(x=>x!==old&&x!==u);t.transfer=null;}
 else if(a==='leave'||a==='remove'){const target=a==='leave'?u:p.target;check(t.members.includes(target)&&target!==t.captain,'队长须先转让或解散');if(a==='remove')check(t.captain===u||(admin(t,u)&&!admin(t,target)),'无权移除');t.members=t.members.filter(x=>x!==target);t.people=t.people.filter(x=>x.id!==target);t.admins=t.admins.filter(x=>x!==target);if(t.transfer&&t.transfer.to===target)t.transfer=null;}
 else if(a==='dissolve'){check(t.captain===u&&t.members.length===1&&t.balance===0&&!p.hasActiveRooms,'仅最后一名队长且余额为0、无进行中牌局可解散');t.status='dissolved';}
 else throw Error('未知操作');}
 t.version++;t.requests.push(token);return t;
}
function canDiscard(r,u){return r.kind==='room'&&r.source!=='legacy'&&r.status==='active'&&r.creator===u&&r.players.length===1&&r.rounds.length===0;}
module.exports={check,int,name,admin,totals,room,team,changeRoom,changeTeam,canDiscard};
