const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),D=require('../miniprogram/lib/domain');
async function run(){
 const source=fs.readFileSync(path.join(__dirname,'../miniprogram/lib/page.js'),'utf8');
 function page(kind,user,app={}){const calls=[],r=D.room('invite','host','房主',Date.now(),'');const m={exports:{}};let joined=false;
 const service={config:{mode:'demo'},id:()=> 'token',call:async(a,p)=>{calls.push({a,p});if(a==='login')return user;if(a==='get'){if(!joined)throw Error('尚未加入');return r;}if(a==='room'){joined=true;D.changeRoom(r,'join',{name:user.name},user.uid,Date.now(),'join');return r;}if(a==='list')return [];if(a==='hidden')return {};throw Error('Unexpected '+a);}};
 vm.runInNewContext(source,{module:m,require:n=>n==='./domain'?D:n==='./analytics'?require('../miniprogram/lib/analytics'):service,getApp:()=>app,Date,console});const p=m.exports(kind);p.setData=function(values){Object.assign(this.data,values);};p.onLoad({id:'invite',join:'1'});return {p,calls,app};}
 const first=page('room',{uid:'u',name:'牌友1234',avatar:''});await first.p.refresh();assert.equal(first.p.data.showProfilePrompt,true);assert(!first.calls.some(x=>x.a==='room'));assert.equal(first.p.query.id,'invite');await first.p.refresh();assert.equal(first.calls.filter(x=>x.a==='login').length,1);
 await first.p.skipProfile();assert(first.calls.some(x=>x.a==='room'&&x.p.id==='invite'));assert.equal(first.p.data.showProfilePrompt,false);
 const existing=page('home',{uid:'u',name:'已设置昵称',avatar:'cloud://avatar'});await existing.p.refresh();assert(!existing.p.data.showProfilePrompt);
 const deferred=page('home',{uid:'u',name:'牌友1234',avatar:''},first.app);await deferred.p.refresh();assert(!deferred.p.data.showProfilePrompt);
 return 'PASS 首次进入弹窗、暂停入局、稍后设置继续原邀请、资料完整不弹、同次使用不重复提示';
}
module.exports=run;if(require.main===module)run().then(console.log).catch(e=>{console.error(e);process.exitCode=1;});
