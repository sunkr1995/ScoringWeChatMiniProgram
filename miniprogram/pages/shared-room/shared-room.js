const S=require('../../lib/service'),D=require('../../lib/domain'),Theme=require('../../lib/theme');
const time=t=>t?new Date(t+28800000).toISOString().replace('T',' ').slice(0,19):'';
Page({data:{loading:false,error:'',room:null,players:[],rows:[],ranking:[],teamReadOnly:false},
 onLoad(q){this.teamId=q.teamId||'';this.roomId=q.id||'';this.setData({teamReadOnly:!!this.teamId});this.token=q.token||q.scene&&decodeURIComponent(q.scene)||'';this.load();},
 onShow(){Theme.apply(this);},
 async load(){if(this.data.loading)return;this.setData({loading:true,error:''});try{
  const r=await S.call(this.teamId?'readTeamRoom':'readShare',this.teamId?{teamId:this.teamId,id:this.roomId}:{token:this.token}),totals=D.totals(r),players=r.players.map(p=>Object.assign({},p,{total:totals[p.id]||0}));
  if(r.fee)players.push({id:'table',name:'台版',total:totals.table||0});
  const ranking=r.settlement?r.players.filter(p=>r.rounds.some(x=>Object.prototype.hasOwnProperty.call(x.scores,p.id))).map(p=>({id:p.id,name:p.name,score:r.settlement.final[p.id]||0})).sort((a,b)=>b.score-a.score):[];
  let prev,rank=0;ranking.forEach((p,i)=>{if(p.score!==prev)rank=i+1;prev=p.score;p.rank=rank;});
  this.setData({room:r,players,ranking,createdText:time(r.createdAt),closedText:time(r.closedAt),tableFinal:r.settlement&&r.settlement.final.table||0,rows:r.rounds.slice().reverse().map(x=>({id:x.id,sequence:x.sequence,time:time(x.time),cells:players.map(p=>({id:p.id,value:Object.prototype.hasOwnProperty.call(x.scores,p.id)?x.scores[p.id]:null}))}))});
 }catch(e){this.setData({room:null,players:[],rows:[],ranking:[],error:e.message||'分享内容加载失败'});}finally{this.setData({loading:false});}},
 async onPullDownRefresh(){try{await this.load();}finally{wx.stopPullDownRefresh();}},
 onShareAppMessage(){if(this.teamId)return {title:'战队赛记录 · 仅战队成员查看',path:'/pages/shared-room/shared-room?teamId='+encodeURIComponent(this.teamId)+'&id='+encodeURIComponent(this.roomId)};return {title:'麻将对局战报 · 只读查看',path:'/pages/shared-room/shared-room?token='+encodeURIComponent(this.token)};}
});
