const KEY='mahjong-color-theme',APPEARANCE_KEY='mahjong-appearance';
const themes=[
 {id:'original',name:'原版',page:'#f6f7f8',surface:'#ffffff',panel:'#f8f8fa',soft:'#edf7f0',accent:'#17ad45',accentText:'#159447',buttonText:'#ffffff',text:'#202b36',muted:'#8b949e',border:'#e9edf0',positive:'#cb3941',negative:'#17a183',avatar:'#20b7b2',table:'#3489df',link:'#2787d5',eyebrow:'#19a45b'},
 {id:'blue',name:'iOS 蓝',page:'#f2f2f7',surface:'#ffffff',panel:'#f8f8fa',soft:'#eaf3ff',accent:'#007aff',accentText:'#0066cc',buttonText:'#ffffff',text:'#1c1c1e',muted:'#6e6e73',border:'#d1d1d6',positive:'#d9362b',negative:'#248a3d',avatar:'#5ac8fa',table:'#8e8e93',link:'#007aff',eyebrow:'#6e6e73'},
 {id:'green',name:'iOS 绿',page:'#f2f2f7',surface:'#ffffff',panel:'#f8f8fa',soft:'#eaf8ee',accent:'#248a3d',accentText:'#248a3d',buttonText:'#ffffff',text:'#1c1c1e',muted:'#6e6e73',border:'#d1d1d6',positive:'#d9362b',negative:'#248a3d',avatar:'#34c759',table:'#8e8e93',link:'#248a3d',eyebrow:'#6e6e73'},
 {id:'indigo',name:'iOS 靛蓝',page:'#f2f2f7',surface:'#ffffff',panel:'#f8f8fa',soft:'#efefff',accent:'#5856d6',accentText:'#4947bd',buttonText:'#ffffff',text:'#1c1c1e',muted:'#6e6e73',border:'#d1d1d6',positive:'#d9362b',negative:'#248a3d',avatar:'#7d7bea',table:'#8e8e93',link:'#5856d6',eyebrow:'#6e6e73'},
 {id:'orange',name:'iOS 橙',page:'#f2f2f7',surface:'#ffffff',panel:'#f8f8fa',soft:'#fff4e5',accent:'#b96b00',accentText:'#a45f00',buttonText:'#ffffff',text:'#1c1c1e',muted:'#6e6e73',border:'#d1d1d6',positive:'#d9362b',negative:'#248a3d',avatar:'#ff9500',table:'#8e8e93',link:'#b96b00',eyebrow:'#6e6e73'}
];
const darkAccents={
 original:{accent:'#30d158',soft:'#173823'},
 blue:{accent:'#0a84ff',soft:'#172e47'},
 green:{accent:'#30d158',soft:'#173823'},
 indigo:{accent:'#7d7aff',soft:'#292849'},
 orange:{accent:'#ff9f0a',soft:'#3b2d15'}
};
function isDark(){const saved=wx.getStorageSync(APPEARANCE_KEY);if(saved==='dark'||saved==='light')return saved==='dark';const app=getApp();const system=app.systemTheme||(wx.getSystemInfoSync&&wx.getSystemInfoSync().theme);return system==='dark';}
function current(){const id=wx.getStorageSync(KEY),base=themes.find(t=>t.id===id)||themes[1];if(!isDark())return Object.assign({},base,{segment:'#e5e5ea',cardBorder:'#e5e5ea'});const dark=darkAccents[base.id];return Object.assign({},base,{page:'#000000',surface:'#1c1c1e',panel:'#2c2c2e',soft:dark.soft,accent:dark.accent,accentText:dark.accent,buttonText:'#000000',text:'#f5f5f7',muted:'#aeaeb2',border:'#48484a',positive:'#ff6961',negative:'#30d158',avatar:dark.accent,table:'#636366',link:dark.accent,eyebrow:'#aeaeb2',segment:'#3a3a3c',cardBorder:'#3a3a3c'});}
function style(t){return Object.keys(t).filter(k=>k!=='id'&&k!=='name').map(k=>'--theme-'+k+':'+t[k]).join(';');}
function apply(page){const t=current(),darkMode=isDark();page.setData({themeId:t.id,themeName:t.name,themeStyle:style(t),themeAccent:t.accent,darkMode,themeNames:themes.map(x=>x.name),themeIndex:themes.findIndex(x=>x.id===t.id)});if(wx.setNavigationBarColor)wx.setNavigationBarColor({frontColor:darkMode?'#ffffff':'#000000',backgroundColor:t.surface});if(wx.setBackgroundColor)wx.setBackgroundColor({backgroundColor:t.page});if(wx.setTabBarStyle)wx.setTabBarStyle({color:t.muted,selectedColor:t.accentText,backgroundColor:t.surface,borderStyle:darkMode?'black':'white'});}
function select(id){if(!themes.some(t=>t.id===id))return false;wx.setStorageSync(KEY,id);return true;}
function setDark(enabled){wx.setStorageSync(APPEARANCE_KEY,enabled?'dark':'light');}
module.exports={themes,current,apply,select,isDark,setDark};
