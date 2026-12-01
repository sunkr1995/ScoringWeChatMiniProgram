const c=require('./config'),Theme=require('./lib/theme');
App({
 onLaunch(){if(c.mode==='cloud'&&wx.cloud)wx.cloud.init({env:c.env,traceUser:true});this.systemTheme=wx.getSystemInfoSync&&wx.getSystemInfoSync().theme;},
 onThemeChange(event){this.systemTheme=event.theme;const pages=getCurrentPages();if(pages.length)Theme.apply(pages[pages.length-1]);}
});
