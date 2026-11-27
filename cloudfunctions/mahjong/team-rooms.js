// Statistics queries use Beijing creation dates, with an exclusive upper bound.
function range(period){
 if(!period||period.mode==='all')return null;
 if(!['year','month'].includes(period.mode))throw Error('无效统计范围');
 const text=period.mode==='year'?String(period.year):String(period.month);
 if(!(period.mode==='year'?/^\d{4}$/:/^\d{4}-(0[1-9]|1[0-2])$/).test(text))throw Error('无效统计日期');
 const year=Number(text.slice(0,4)),month=period.mode==='month'?Number(text.slice(5)):1;
 if(year<1900||year>9998)throw Error('无效统计年份');
 return {start:Date.UTC(year,month-1,1)-28800000,end:Date.UTC(period.mode==='year'?year+1:year,period.mode==='year'?0:month,1)-28800000};
}
async function load(entities,command,id,period,all){
 const base={kind:'room',teamId:id,status:'closed'},bounds=range(period),where=Object.assign({},base);
 if(bounds)where.createdAt=command.and(command.gte(bounds.start),command.lt(bounds.end));
 const [rooms,first,last]=await Promise.all([
  all(entities.where(where).field({requests:false,members:false,identityMerges:false,'rounds.history':false})),
  entities.where(base).orderBy('createdAt','asc').field({createdAt:true}).limit(1).get(),
  entities.where(base).orderBy('createdAt','desc').field({createdAt:true}).limit(1).get()
 ]);
 return {rooms:rooms.map(r=>({id:r.id,teamId:r.teamId,createdAt:r.createdAt,status:r.status,source:r.source,isDemo:r.isDemo,demoOwner:r.demoOwner,testBatch:r.testBatch,hasRealRoundDetails:r.hasRealRoundDetails,players:r.players.map(p=>({id:p.id,userId:p.userId,name:p.name})),rounds:r.rounds.map(x=>({scores:x.scores}))})),dates:[...first.data,...last.data].map(r=>({createdAt:r.createdAt}))};
}
module.exports={range,load};
