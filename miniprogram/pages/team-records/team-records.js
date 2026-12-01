const S=require('../../lib/service'),Theme=require('../../lib/theme');
const time=t=>new Date(t+28800000).toISOString().replace('T',' ').slice(0,19);
Page({data:{status:'active',month:time(Date.now()).slice(0,7),rooms:[],loading:false,error:'',hasMore:false},
 onLoad(q){this.teamId=q.id;this.load();},
 onShow(){Theme.apply(this);},
 async load(more=false){if(this.data.loading)return;more=more===true;this.setData({loading:true,error:''});const page=more?this.page+1:0;
  try{const result=await S.call('teamRecords',{id:this.teamId,status:this.data.status,month:this.data.month,page});const rooms=result.rooms.map(r=>{const players=r.players.map(p=>Object.assign({},p,{letter:Array.from(p.name)[0]}));if(r.fee)players.push({id:'table',name:'台版',letter:'台',score:r.table});return Object.assign({},r,{playersView:players,timeText:time(r.createdAt)});});this.page=page;this.setData({rooms:more?this.data.rooms.concat(rooms):rooms,hasMore:result.hasMore});}
  catch(e){this.setData({error:e.message||'加载失败',...(more?{}:{rooms:[],hasMore:false})});}finally{this.setData({loading:false});}},
 async switchStatus(e){if(this.data.loading)return;this.setData({status:e.currentTarget.dataset.status});await this.load();},
 async monthChange(e){if(this.data.loading)return;this.setData({month:e.detail.value});await this.load();},
 loadMore(){return this.load(true);},onReachBottom(){if(this.data.hasMore)return this.load(true);},
 async onPullDownRefresh(){try{await this.load();}finally{wx.stopPullDownRefresh();}},
 openRoom(e){wx.navigateTo({url:'/pages/shared-room/shared-room?teamId='+encodeURIComponent(this.teamId)+'&id='+encodeURIComponent(e.currentTarget.dataset.id),fail:e=>{this.setData({error:e.errMsg||'页面未能打开，请完整编译后重试'});}});}
});
