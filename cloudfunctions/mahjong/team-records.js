const D=require('./domain'),Q=require('./team-rooms'),V=require('./room-share');
async function authorize(entities,id,uid){const t=(await entities.doc(id).get()).data;D.check(t&&t.kind==='team'&&t.status==='active'&&t.members.includes(uid),'仅本战队成员可查看');return t;}
async function list(entities,command,p,uid,hydrate=async rows=>rows){
 await authorize(entities,p.id,uid);D.check(['active','closed'].includes(p.status),'无效牌局状态');
 const bounds=Q.range({mode:'month',month:p.month}),page=p.page===undefined?0:p.page;D.check(Number.isSafeInteger(page)&&page>=0&&page<=10000,'无效页码');
 const data=(await entities.where({kind:'room',teamId:p.id,status:p.status,createdAt:command.and(command.gte(bounds.start),command.lt(bounds.end))}).orderBy('createdAt','desc').orderBy('_id','desc').field({requests:false,members:false,identityMerges:false,'rounds.history':false}).skip(page*20).limit(21).get()).data;
 const rows=await hydrate(data.slice(0,20));
 return {rooms:rows.map(r=>{const s=D.totals(r),v=V.view(r);return {id:r.id,status:r.status,createdAt:r.createdAt,fee:!!r.fee,table:s.table||0,players:v.players.map((x,i)=>Object.assign({},x,{score:s[r.players[i].id]||0}))};}),hasMore:data.length>20};
}
async function read(entities,p,uid){await authorize(entities,p.teamId,uid);const r=(await entities.doc(p.id).get()).data;D.check(r&&r.kind==='room'&&r.teamId===p.teamId,'战队赛不存在或归属已变更');return r;}
module.exports={list,read};
