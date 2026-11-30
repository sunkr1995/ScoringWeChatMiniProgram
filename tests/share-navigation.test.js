const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm');
async function run(){let fail=true,url='',toast='';const m={exports:{}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../miniprogram/lib/page.js'),'utf8'),{module:m,require:()=>({config:{mode:'cloud'},call:async()=>({token:'token'})}),console:{error(){}},wx:{navigateTo:o=>{url=o.url;if(fail)o.fail({errMsg:'page is not found'});else o.success({});},showToast:o=>{toast=o.title;}},Date});
 const p=m.exports('room');p.setData=function(x){Object.assign(this.data,x);};p.data.room={id:'room'};await p.openShare();assert(p.data.error.includes('完整编译'));assert(toast.includes('page is not found'));assert(!p.data.busy);
 fail=false;await p.openShare();assert.equal(p.data.error,'');assert(url.includes('shared-room/shared-room?token=token'));assert(!p.data.busy);
 const root=path.join(__dirname,'../miniprogram'),app=JSON.parse(fs.readFileSync(path.join(root,'app.json'),'utf8'));assert(app.pages.includes('pages/shared-room/shared-room'));for(const ext of ['json','js','wxml','wxss'])assert(fs.existsSync(path.join(root,'pages/shared-room/shared-room.'+ext)));JSON.parse(fs.readFileSync(path.join(root,'pages/shared-room/shared-room.json'),'utf8'));
 return 'PASS 分享页面跳转失败反馈、成功重试、解除忙碌状态及页面配置完整性';
}
module.exports=run;
