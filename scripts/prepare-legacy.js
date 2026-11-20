// 只生成待审核迁移包，不连接数据库、不执行导入。
const fs=require('fs'),path=require('path'),crypto=require('crypto');
function prepare(source){
 const users=source.users;const records=source.records;if(!Array.isArray(users)||!Array.isArray(records))throw Error('历史数据格式不符');
 const byName=new Map();users.forEach((u,i)=>{if(byName.has(u.name))throw Error('历史用户重名，需人工映射');byName.set(u.name,{id:'legacy_'+i,name:u.name,ranking:u.participateInRanking,userId:null});});
 const rooms=records.map((record,i)=>{if(!record.scores||typeof record.date!=='string')throw Error('历史记录缺少日期或分数');const scores={},players=[];Object.entries(record.scores).forEach(([name,score])=>{if(!Number.isSafeInteger(score))throw Error('历史分数非安全整数，不可自动转换');const person=byName.get(name);if(!person)throw Error('历史分数含未知用户：'+name);players.push(Object.assign({},person));scores[person.id]=score;});
 const dateOnly=/^\d{4}-\d{2}-\d{2}$/.test(record.date);const time=Date.parse(dateOnly?record.date+'T00:00:00+08:00':record.date);if(!Number.isFinite(time))throw Error('无法识别历史日期：'+record.date);
 return {id:'legacy_room_'+i,kind:'room',source:'legacy',sourceIndex:i,sourceDate:record.date,status:'closed',members:[],creator:null,players,fee:false,teamId:'',createdAt:time,closedAt:time,activity:time,version:0,requests:[],hasRealRoundDetails:false,multiplierKnown:false,rounds:[{id:'legacy_summary_'+i,sequence:1,type:'imported_summary',time,scores}],original:record};});
 rooms.forEach((r,i)=>{Object.entries(records[i].scores).forEach(([n,v])=>{const person=r.players.find(p=>p.name===n);if(r.rounds[0].scores[person.id]!==v)throw Error('逐值校验失败');});});
 return {users:Array.from(byName.values()),rooms,report:{users:users.length,records:records.length,nonZeroSum:rooms.filter(r=>Object.values(r.rounds[0].scores).reduce((a,b)=>a+b,0)!==0).length,valuesVerified:true,identityMappingRequired:true,importExecuted:false}};
}
if(require.main===module){const input=path.resolve(process.argv[2]||path.join(__dirname,'legacy-source.json'));const bytes=fs.readFileSync(input);const result=prepare(JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,'')));result.report.sha256=crypto.createHash('sha256').update(bytes).digest('hex');const dest=path.join(__dirname,'legacy-prepared.json');fs.writeFileSync(dest,JSON.stringify(result,null,2));console.log(JSON.stringify(result.report,null,2));}
module.exports=prepare;
