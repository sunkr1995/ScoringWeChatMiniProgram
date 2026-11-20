const D=require('./domain'),config=require('../config'),uid='demo_self',key='mahjong_demo_v1';
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
async function call(action,p={}){
 if(config.mode==='cloud'){D.check(config.env,'请配置云环境');const x=await wx.cloud.callFunction({name:'mahjong',data:{action,p}});if(!x.result||!x.result.ok)throw Error(x.result&&x.result.error||'云服务无响应');return x.result.data;}
 const s=wx.getStorageSync(key)||{entities:{},hidden:{},profile:{name:'我'}},now=Date.now();let out;
 Object.values(s.entities).filter(r=>r.kind==='room'&&r.source!=='legacy'&&r.status==='active'&&now-r.activity>=43200000).forEach(r=>D.changeRoom(r,'close',{multiplier:5,reason:'timeout'},r.creator,now,'timeout_'+r.id));
 if(action==='login')out={uid,name:s.profile.name};
 else if(action==='profile'){s.profile.name=D.name(p.name);out=s.profile;}
 else if(action==='list')out=Object.values(s.entities).filter(e=>e.kind===p.kind&&e.members.includes(uid));
 else if(action==='get'){out=s.entities[p.id];D.check(out&&out.members.includes(uid),'记录不存在或无权限');}
 else if(action==='teamRooms'){const t=s.entities[p.id];D.check(t&&t.members.includes(uid),'仅战队成员可查看');out=Object.values(s.entities).filter(r=>r.kind==='room'&&r.teamId===p.id&&r.status==='closed');}
 else if(action==='createRoom'){if(p.teamId)D.check(s.entities[p.teamId]&&s.entities[p.teamId].members.includes(uid),'战队不可用');out=D.room(id(),uid,s.profile.name,now,p.teamId);s.entities[out.id]=out;}
 else if(action==='createTeam'){out=D.team(id(),uid,p.name,now);out.invite=id();out.people[0].name=s.profile.name;s.entities[out.id]=out;}
 else if(action==='room'||action==='team'){const e=s.entities[p.id];D.check(e,'记录不存在');if(action==='room'){if(p.op==='team'&&p.data.teamId)D.check(s.entities[p.data.teamId]&&s.entities[p.data.teamId].members.includes(uid),'战队不可用');out=D.changeRoom(e,p.op,p.data,uid,now,p.requestId);}else{const active=Object.values(s.entities).some(r=>r.kind==='room'&&r.teamId===e.id&&r.status==='active');out=D.changeTeam(e,p.op,Object.assign({},p.data,{hasActiveRooms:active}),uid,now,p.requestId);}}
 else if(action==='hidden')out=s.hidden;
 else if(action==='hide'){(p.ids||[]).forEach(x=>{D.check(s.entities[x]&&s.entities[x].members.includes(uid),'无权隐藏');if(p.restore)delete s.hidden[x];else s.hidden[x]=now;});out=s.hidden;}
 else if(action==='code')throw Error('演示模式不生成小程序码，请先配置云环境');
 else throw Error('未知请求');wx.setStorageSync(key,s);return JSON.parse(JSON.stringify(out));
}
module.exports={call,id,config};
