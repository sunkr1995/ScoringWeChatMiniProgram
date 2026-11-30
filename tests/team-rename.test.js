const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm');
async function run(){
 for(const modulePath of ['../miniprogram/lib/domain','../cloudfunctions/mahjong/domain']){
  const D=require(modulePath),team=D.team('team-id','captain','原名称',1);team.members.push('admin','member');team.admins.push('admin');team.people.push({id:'admin',name:'管理'},{id:'member',name:'成员'});team.balance=12345;team.ledger.push({id:'ledger',delta:12345});team.activeRooms=['room-id'];
  const before=JSON.stringify(team),clone=()=>JSON.parse(before);
  for(const uid of ['admin','member','outsider']){const x=clone();assert.throws(()=>D.changeTeam(x,'rename',{name:'新名称'},uid,2,'r'));assert.equal(JSON.stringify(x),before);}
  for(const name of ['', '   ', '字'.repeat(21)])assert.throws(()=>D.changeTeam(clone(),'rename',{name},'captain',2,'r'));
  D.changeTeam(team,'rename',{name:'  '+ '字'.repeat(20)+'  '},'captain',2,'rename');assert.equal(team.name,'字'.repeat(20));assert.equal(team.id,'team-id');
  for(const key of ['members','people','admins','balance','ledger','activeRooms','invite','captain','createdAt'])assert.deepEqual(team[key],JSON.parse(before)[key]);
  D.changeTeam(team,'rename',{name:'不应重复执行'},'captain',3,'rename');assert.equal(team.name,'字'.repeat(20));assert.equal(team.version,1);
 }
 const D=require('../miniprogram/lib/domain'),m={exports:{}},calls=[];let answer={confirm:true,content:'新战队名'},modal;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../miniprogram/lib/page.js'),'utf8'),{module:m,require:n=>n==='./domain'?D:n==='./service'?{config:{mode:'cloud'},id:()=> 'rename-token',call:async(a,p)=>calls.push({a,p})}:{},wx:{showModal:x=>{modal=x;x.success(answer);},showToast:()=>{}},getApp:()=>({}),Date,console});
 const p=m.exports('team');p.setData=function(x){Object.assign(this.data,x);};p.refresh=async()=>{};p.data.team={id:'team-id',name:'原名称',isCaptain:false};await p.renameTeam();assert.equal(calls.length,0);
 p.data.team.isCaptain=true;await p.renameTeam();assert.equal(modal.content,'原名称');assert.equal(calls[0].p.id,'team-id');assert.equal(calls[0].p.op,'rename');assert.equal(calls[0].p.data.name,'新战队名');answer={confirm:false};await p.renameTeam();assert.equal(calls.length,1);
 return 'PASS 队长专属改名、名称边界、数据与ID保留、请求幂等、前端入口权限和取消';
}
module.exports=run;
