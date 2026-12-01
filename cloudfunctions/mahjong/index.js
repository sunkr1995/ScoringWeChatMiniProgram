const cloud=require('wx-server-sdk'),crypto=require('crypto'),D=require('./domain');
cloud.init({env:cloud.DYNAMIC_CURRENT_ENV});const db=cloud.database(),entities=db.collection('entities'),profiles=db.collection('profiles'),visibility=db.collection('visibility');
const id=()=>crypto.randomBytes(12).toString('hex');
const strip=e=>{const x=Object.assign({},e);delete x._id;return x;};
async function hydrate(list){const cache={},avatars=new Set();for(const e of list){for(const person of (e.players||e.people||[])){const uid=person.userId||(!e.players?person.id:null);if(!uid)continue;if(!Object.prototype.hasOwnProperty.call(cache,uid))cache[uid]=await get(profiles,uid);if(cache[uid]){person.name=cache[uid].name;person.avatar=cache[uid].avatar||'';if(person.avatar.startsWith('cloud://'))avatars.add(person.avatar);}}}
 // 由云端为已获准读取的成员头像换取临时链接，避免其他玩家直读私有文件失败。
 const urls={};const ids=Array.from(avatars);for(let i=0;i<ids.length;i+=50){const result=await cloud.getTempFileURL({fileList:ids.slice(i,i+50)});for(const file of result.fileList||[]){if(file.tempFileURL)urls[file.fileID]=file.tempFileURL;else console.warn('头像链接生成失败',{fileID:file.fileID,status:file.status,errMsg:file.errMsg});}}
 for(const e of list)for(const person of (e.players||e.people||[])){if(urls[person.avatar])person.avatar=urls[person.avatar];}return list;}
async function get(collection,key){try{return (await collection.doc(key).get()).data;}catch(e){if(/not exist|not found|不存在|DOCUMENT_NOT_EXIST/i.test(e.message||e.errMsg||''))return null;throw e;}}
async function all(query){let out=[],offset=0;while(true){const x=(await query.skip(offset).limit(100).get()).data;out=out.concat(x);if(x.length<100)return out;offset+=100;}}
async function updateEntity(entityId,fn){return db.runTransaction(async tx=>{const ref=tx.collection('entities').doc(entityId);const e=strip((await ref.get()).data);const result=await fn(e,tx);await ref.set({data:e});return result||e;});}
async function releaseTeam(tx,r){if(r.teamId){const ref=tx.collection('entities').doc(r.teamId);const t=strip((await ref.get()).data);t.activeRooms=(t.activeRooms||[]).filter(x=>x!==r.id);await ref.set({data:t});}}
async function closeInactive(){const now=Date.now();const candidates=await all(entities.where({kind:'room',status:'active',activity:db.command.lte(now-43200000)}));let count=0;for(const c of candidates){await updateEntity(c.id,async(r,tx)=>{if(r.source!=='legacy'&&r.status==='active'&&Date.now()-r.activity>=43200000){D.changeRoom(r,'close',{multiplier:5,reason:'timeout'},r.creator,Date.now(),'timeout_'+r.id);await releaseTeam(tx,r);count++;}});}return {closed:count};}
exports.main=async(event)=>{try{
 // 定时入口必须没有微信用户上下文，客户端不得冒充定时器。
 const context=cloud.getWXContext(),uid=context.OPENID;
 if(!uid){D.check(event.Type==='Timer'&&event.TriggerName==='closeInactiveRooms','缺少微信身份');return {ok:true,data:await closeInactive()};}
 const action=event.action,p=event.p||{},now=Date.now();let out;
 if(action==='login'){let profile=await get(profiles,uid);if(!profile){profile={name:'牌友'+uid.slice(-4),avatar:''};await profiles.doc(uid).set({data:profile});}out={uid,name:profile.name,avatar:profile.avatar||''};}
 else if(action==='profile'){const n=D.name(p.name),old=await get(profiles,uid)||{};const avatar=Object.prototype.hasOwnProperty.call(p,'avatar')?p.avatar:old.avatar||'';D.check(typeof avatar==='string'&&(!avatar||(avatar.startsWith('cloud://')&&avatar.includes('/avatars/'+uid+'/'))),'请使用本人上传的头像');await profiles.doc(uid).set({data:{name:n,avatar}});out={name:n,avatar};}
 else if(action==='list'){D.check(['room','team'].includes(p.kind),'无效类型');out=await hydrate((await all(entities.where({kind:p.kind,members:uid}))).map(strip));}
 else if(action==='get'){const e=await get(entities,p.id);D.check(e&&e.members.includes(uid),'记录不存在或无访问权限');out=(await hydrate([strip(e)]))[0];}
 else if(action==='teamRecords'){out=await require('./team-records').list(entities,db.command,p,uid,hydrate);}
 else if(action==='readTeamRoom'){const r=await require('./team-records').read(entities,p,uid);out=require('./room-share').view((await hydrate([strip(r)]))[0]);}
 else if(action==='createShare'){
  out=await updateEntity(p.id,async r=>{D.check(r.kind==='room'&&r.members.includes(uid)&&!r.isDemo,'仅牌局参与者可分享');if(!r.shareToken)r.shareToken=crypto.randomBytes(16).toString('hex');return {token:r.shareToken};});
 }
 else if(action==='readShare'){
  D.check(typeof p.token==='string'&&/^[a-f0-9]{32}$/.test(p.token),'分享链接无效');
  const matches=(await entities.where({kind:'room',shareToken:p.token}).limit(1).get()).data;
  D.check(matches.length&&!matches[0].isDemo,'分享已失效或牌局已删除');
  const room=(await hydrate([strip(matches[0])]))[0];out=require('./room-share').view(room);
 }
 else if(action==='teamRooms'){const team=await get(entities,p.id);D.check(team&&team.kind==='team'&&team.members.includes(uid),'仅成员可查看');if(p.period)out=await require('./team-rooms').load(entities,db.command,p.id,p.period,all);else{const rooms=await all(entities.where({kind:'room',teamId:p.id,status:'closed'}));out=rooms.map(r=>{const x=strip(r);delete x.requests;delete x.members;return x;});}}
 else if(action==='createRoom'||action==='createTeam'){
  D.check(typeof p.requestId==='string'&&p.requestId.length<100,'缺少请求标识');const eid=crypto.createHash('sha256').update(uid+action+p.requestId).digest('hex').slice(0,24);
  const previous=await get(entities,eid);if(previous){D.check(previous.creator===uid||previous.captain===uid,'请求冲突');out=strip(previous);}
  else{const profile=await get(profiles,uid);if(action==='createRoom'){if(p.teamId){const t=await get(entities,p.teamId);D.check(t&&t.status==='active'&&!t.isDemo&&t.members.includes(uid),'战队不可用');}out=D.room(eid,uid,profile&&profile.name||'牌友',now,p.teamId);}else{out=D.team(eid,uid,p.name,now);out.invite=id();out.people[0].name=profile&&profile.name||'队长';}
  const candidate=out;
  out=await db.runTransaction(async tx=>{const ref=tx.collection('entities').doc(eid);let existing;try{existing=(await ref.get()).data;}catch(e){if(!/not exist|not found|不存在|DOCUMENT_NOT_EXIST/i.test(e.message||e.errMsg||''))throw e;}if(existing)return strip(existing);
   if(candidate.kind==='room'&&candidate.teamId){const tr=tx.collection('entities').doc(candidate.teamId);const t=strip((await tr.get()).data);D.check(t.status==='active'&&!t.isDemo&&t.members.includes(uid),'战队不可用');t.activeRooms=(t.activeRooms||[]).concat(candidate.id);await tr.set({data:t});}
   await ref.set({data:candidate});return candidate;});}
 }
 else if(action==='room'||action==='team'){
  D.check(typeof p.requestId==='string'&&p.requestId.length<100,'缺少请求标识');
  out=await updateEntity(p.id,async(e,tx)=>{
   D.check(e.kind===(action==='room'?'room':'team'),'无效对象');
   if(action==='room'){
    if(e.requests.includes(p.requestId))return e;
    const previousTeam=e.teamId;
    D.changeRoom(e,p.op,p.data||{},uid,now,p.requestId);
    if(p.op==='team'&&e.teamId!==previousTeam){if(previousTeam)await releaseTeam(tx,{id:e.id,teamId:previousTeam});if(e.teamId){const ref=tx.collection('entities').doc(e.teamId);const t=strip((await ref.get()).data);D.check(t.kind==='team'&&t.status==='active'&&!t.isDemo&&t.members.includes(uid),'战队不可用');t.activeRooms=(t.activeRooms||[]).concat(e.id);await ref.set({data:t});}}
    if(p.op==='close')await releaseTeam(tx,e);
    return e;
   }
   D.check(!e.isDemo,'模拟战队只读，请使用模拟数据工具清除或重新导入');const data=Object.assign({},p.data);
   if(p.op==='dissolve')data.hasActiveRooms=!!(e.activeRooms&&e.activeRooms.length);
   return D.changeTeam(e,p.op,data,uid,now,p.requestId);
  });
 }
 else if(action==='discardEmpty'){
  const existing=await get(entities,p.id);if(!existing)out={deleted:false};else{D.check(existing.kind==='room'&&existing.creator===uid,'仅创建者可清理');out=await db.runTransaction(async tx=>{const ref=tx.collection('entities').doc(p.id);let r;try{r=strip((await ref.get()).data);}catch(e){if(/not exist|not found|不存在|DOCUMENT_NOT_EXIST/i.test(e.message||e.errMsg||''))return {deleted:false};throw e;}if(!D.canDiscard(r,uid))return {deleted:false};await releaseTeam(tx,r);await ref.remove();return {deleted:true};});}
 }
 else if(action==='hidden') {const h=await get(visibility,uid);out=h&&h.hidden||{};}
 else if(action==='hide'){
  D.check(Array.isArray(p.ids)&&p.ids.length<=200,'一次最多处理200条记录');
  for(const rid of p.ids){const e=await get(entities,rid);D.check(e&&e.kind==='room'&&e.members.includes(uid),'无权操作记录');}
  out=await db.runTransaction(async tx=>{const ref=tx.collection('visibility').doc(uid);let h;try{h=(await ref.get()).data.hidden||{};}catch(e){if(!/not exist|not found|不存在|DOCUMENT_NOT_EXIST/i.test(e.message||e.errMsg||''))throw e;h={};}p.ids.forEach(rid=>{if(p.restore)delete h[rid];else h[rid]=now;});await ref.set({data:{hidden:h}});return h;});
 }
 else if(action==='code'){
  const r=await get(entities,p.id);D.check(r&&r.kind==='room'&&r.status==='active'&&r.members.includes(uid),'无法邀请');
  const image=await cloud.openapi.wxacode.getUnlimited({scene:r.id,page:'pages/room/room',checkPath:false,envVersion:'release',width:430});
  const uploaded=await cloud.uploadFile({cloudPath:'room-codes/'+r.id+'.png',fileContent:image.buffer});out=uploaded.fileID;
 }else throw Error('未知请求');return {ok:true,data:out};
 }catch(e){console.error(e);return {ok:false,error:e.message||'服务暂不可用'};}};
