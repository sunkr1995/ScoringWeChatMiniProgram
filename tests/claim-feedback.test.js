const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm'),D=require('../miniprogram/lib/domain');
async function run(){
 const room=D.room('r','host','房主',1,'');let token=0;
 D.changeRoom(room,'add',{id:'virtual',name:'A'},'host',2,'add');D.changeRoom(room,'join',{name:'测试号'},'guest',3,'join');D.changeRoom(room,'score',{version:room.version,roundId:'1',scores:{host:10,virtual:-10,guest:0}},'host',4,'score');
 function page(uid){const m={exports:{}},toasts=[],S={config:{mode:'cloud'},id:()=>String(++token),call:async(a,p)=>{if(a==='login')return {uid,name:uid,avatar:'cloud://avatar'};if(a==='get')return JSON.parse(JSON.stringify(room));if(a==='room')return D.changeRoom(room,p.op,p.data,uid,Date.now(),p.requestId);throw Error(a);}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../miniprogram/lib/page.js'),'utf8'),{module:m,require:n=>n==='./service'?S:n==='./domain'?D:{},getApp:()=>({}),wx:{showToast:x=>toasts.push(x.title),showModal:x=>x.success({confirm:true})},Date,console});const p=m.exports('room');p.setData=function(x){Object.assign(this.data,x);};p.onLoad({id:'r'});assert(Array.isArray(p.data.analyticsDimensions));assert(Array.isArray(p.data.analyticsCandles));return {p,toasts};}
 const guest=page('guest'),host=page('host');await guest.p.refresh();await host.p.refresh();assert(guest.p.data.canClaim);assert(!host.p.data.canClaim);
 await guest.p.claim({currentTarget:{dataset:{id:'virtual'}}});assert(guest.toasts.includes('申请已提交，请等待房主确认'));assert.equal(guest.p.data.room.players.find(p=>p.id==='virtual').claimant,'guest');assert(!guest.p.data.error);
 await host.p.claim({currentTarget:{dataset:{id:'virtual',accept:'1'}}});assert(host.toasts.includes('认领已确认，身份已合并'));assert(!host.p.data.error);
 await guest.p.refresh();assert(guest.toasts.includes('认领成功，身份已合并'));assert(!guest.p.data.canClaim);assert.equal(guest.p.data.room.players.filter(p=>p.userId==='guest').length,1);await guest.p.refresh();assert.equal(guest.toasts.filter(x=>x==='认领成功，身份已合并').length,1);
 return 'PASS 认领申请反馈、房主确认、申请人轮询成功通知、避免重复通知和图表数组初始化';
}
module.exports=run;
