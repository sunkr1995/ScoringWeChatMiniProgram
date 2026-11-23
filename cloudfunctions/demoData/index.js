const cloud=require('wx-server-sdk'),crypto=require('crypto'),seed=require('./seed.json');cloud.init({env:cloud.DYNAMIC_CURRENT_ENV});const db=cloud.database(),collection=db.collection('entities');
async function get(id){try{return (await collection.doc(id).get()).data;}catch(e){if(/not exist|not found|不存在|DOCUMENT_NOT_EXIST/i.test(e.message||e.errMsg||''))return null;throw e;}}
exports.main=async event=>{try{const uid=cloud.getWXContext().OPENID;if(!uid)throw Error('请通过小程序登录后操作');const prefix='demo_'+crypto.createHash('sha256').update(uid).digest('hex').slice(0,12)+'_',teamId=prefix+'team',batch=teamId+'_20261123';const action=event.action,offset=Number(event.offset||0);if(!Number.isInteger(offset)||offset<0||offset>=seed.rooms.length)throw Error('批次偏移无效');
 const assertOwn=x=>{if(x&&(x.demoOwner!==uid||x.testBatch!==batch||x.source!=='simulation'))throw Error('检测到非本批次数据，操作已拒绝');};
 const existing=await get(teamId);assertOwn(existing);
 if(action==='status')return {ok:true,data:{exists:!!existing,teamId,state:existing&&existing.demoState,total:seed.rooms.length}};
 if(action==='install'){
  if(!existing){const members=seed.users.filter(u=>u.teamMember&&u.name!=='台版').map(u=>({id:prefix+u.id,name:u.name}));await collection.doc(teamId).set({data:{id:teamId,kind:'team',name:'模拟测试战队 · 仅供预览',source:'simulation',isDemo:true,demoOwner:uid,testBatch:batch,demoState:'importing',captain:uid,admins:[],members:[uid].concat(members.map(p=>p.id)),people:members.concat({id:uid,name:'我（测试观察员）'}),balance:0,ledger:[],status:'active',createdAt:Date.now(),version:0,requests:[],transfer:null}});}
  const slice=seed.rooms.slice(offset,offset+10);for(const raw of slice){const id=prefix+raw.id,old=await get(id);assertOwn(old);if(old)continue;const r=JSON.parse(JSON.stringify(raw));r.id=id;r.teamId=teamId;r.members=[uid];r.creator=uid;r.demoOwner=uid;r.testBatch=batch;r.source='simulation';r.isDemo=true;r.requests=[];
   const map={};r.players.forEach(p=>{const oldId=p.id;map[oldId]=prefix+oldId;p.id=map[oldId];p.userId=p.id;});const convert=scores=>Object.fromEntries(Object.entries(scores).map(([id,n])=>[id==='table'?id:map[id],n]));r.rounds.forEach(round=>{round.id=prefix+round.id;round.scores=convert(round.scores);});r.settlement.raw=convert(r.settlement.raw);r.settlement.final=convert(r.settlement.final);
   if(r.rounds.some(x=>Object.values(x.scores).reduce((s,n)=>s+n,0)!==0))throw Error('种子数据零和校验失败');await collection.doc(id).set({data:r});}
  const next=offset+slice.length;return {ok:true,data:{teamId,next,total:seed.rooms.length,done:next>=seed.rooms.length}};
 }
 if(action==='finish'){if(!existing)throw Error('请先导入');const count=await collection.where({testBatch:batch,kind:'room',demoOwner:uid}).count();if(count.total!==seed.rooms.length)throw Error('数据尚未完整，请重新导入');await collection.doc(teamId).update({data:{demoState:'ready'}});return {ok:true,data:{teamId,done:true}};}
 if(action==='clear'){const slice=seed.rooms.slice(offset,offset+10);for(const raw of slice){const id=prefix+raw.id,old=await get(id);assertOwn(old);if(old)await collection.doc(id).remove();}const next=offset+slice.length;if(next>=seed.rooms.length&&existing)await collection.doc(teamId).remove();return {ok:true,data:{next,total:seed.rooms.length,done:next>=seed.rooms.length}};}
 throw Error('未知测试数据操作');
 }catch(e){console.error(e);return {ok:false,error:e.message||'测试数据操作失败'};}};
