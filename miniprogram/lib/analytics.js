// 只消费真实积分；模拟数据和台版均不作为个人样本。
const axes=[
 {symbol:'得',name:'收益能力',key:'roundMean',description:'圈均净得分：平均每圈净赚或净亏多少分。'},
 {symbol:'盈',name:'胜率稳定性',key:'prr',description:'正分圈率：正分圈数占全部统计圈数的比例，不是和牌率，也不衡量得分波动。'},
 {symbol:'势',name:'爆发力／赔率',key:'plr',description:'圈均盈亏比：正分圈平均净得分 ÷ 负分圈平均净失分的绝对值，表示平均赢一圈相当于平均输一圈的多少倍。'},
 {symbol:'稳',name:'控分稳定度',key:'sigma',inverse:true,description:'单圈净得分标准差，反向计分。波动越小得分越高，不代表收益一定高。'},
 {symbol:'劲',name:'后程续航力',key:'lateMean',description:'后半程圈均净得分：每场单独取后半程，奇数圈包含中间圈；不要求优于前半程。'},
 {symbol:'韧',name:'逆风韧性',key:'trailingMean',description:'每场入圈前个人累计净分为负时的圈均净得分；每场从0累计，不等同于桌上排名落后。'}
];
const sum=a=>a.reduce((s,n)=>s+n,0),mean=a=>a.length?sum(a)/a.length:null;
function closed(rooms){return rooms.filter(r=>r.status==='closed'&&(r.source!=='simulation'||r.previewMode===true)&&r.rounds&&r.rounds.length).slice().sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id));}
function ownIds(r,uid){return r.players.filter(p=>p.userId===uid&&p.id!=='table').map(p=>p.id);}
function analyse(rooms,uid){const rounds=[],late=[],trailing=[],candles=[];let cumulative=0,totalMatches=0;
 for(const r of closed(rooms)){const ids=ownIds(r,uid);if(!ids.length)continue;const participated=r.rounds.filter(x=>ids.some(id=>Object.prototype.hasOwnProperty.call(x.scores,id)));if(!participated.length)continue;totalMatches++;const delta=participated.map(x=>sum(ids.map(id=>x.scores[id]||0))),open=cumulative,values=[open];let within=0;const legacy=r.source==='legacy'||r.hasRealRoundDetails===false;
 delta.forEach((score,i)=>{if(!legacy){rounds.push(score);if(i>=Math.floor(delta.length/2))late.push(score);if(within<0)trailing.push(score);}within+=score;values.push(open+within);});cumulative+=within;
 candles.push({id:r.id,date:new Date(r.createdAt+28800000).toISOString().slice(0,10),open,close:cumulative,low:legacy?Math.min(open,cumulative):Math.min(...values),high:legacy?Math.max(open,cumulative):Math.max(...values),hasRealWicks:!legacy,roundCount:legacy?null:delta.length});
 }
 const avg=mean(rounds),sigma=rounds.length?Math.sqrt(mean(rounds.map(x=>(x-avg)**2))):null,pos=rounds.filter(x=>x>0),neg=rounds.filter(x=>x<0);
 return {uid,totalMatches,totalRounds:rounds.length,totalScore:cumulative,roundMean:avg,prr:rounds.length?pos.length/rounds.length:null,plr:neg.length?(pos.length?mean(pos)/Math.abs(mean(neg)):0):null,noLoss:!neg.length&&pos.length>0,sigma,lateMean:mean(late),trailingMean:mean(trailing),trailingSamples:trailing.length,candles};
}
function teamRadar(rooms,team){const selected=closed(rooms).filter(r=>!team.id||r.teamId===team.id);const members=team.people.map(p=>Object.assign({name:p.name},analyse(selected,p.id)));const reference=members.filter(m=>m.totalRounds>=12);
 for(const m of members){m.eligible=m.totalRounds>=12;m.dimensions=axes.map(a=>{const values=reference.map(x=>x[a.key]).filter(Number.isFinite),min=values.length?Math.min(...values):null,max=values.length?Math.max(...values):null;let value=null,note='';if(m.eligible){if(a.key==='plr'&&m.noLoss){value=100;note='无负分圈';}else if(!Number.isFinite(m[a.key])){value=50;note='无有效样本，50为占位';}else if(min===null||min===max){value=50;note='参考组同值，50为占位';}else value=100*(a.inverse?max-m[a.key]:m[a.key]-min)/(max-min);}return {symbol:a.symbol,name:a.name,description:a.description,value,raw:m[a.key],rawText:Number.isFinite(m[a.key])?(a.key==='prr'?(m[a.key]*100).toFixed(1)+'%':m[a.key].toFixed(2)):'暂无',note};});}
 return {members,referenceCount:reference.length};
}
function filterPeriod(rooms,period){const mode=String(period.mode||'all');if(mode==='all')return rooms;const prefix=mode==='year'?String(period.year):String(period.month);return rooms.filter(r=>new Date(r.createdAt+28800000).toISOString().slice(0,mode==='year'?4:7)===prefix);}
module.exports={analyse,teamRadar,axes,filterPeriod};
