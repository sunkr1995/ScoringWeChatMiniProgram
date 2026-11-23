$ErrorActionPreference='Stop'
$root=if($PSScriptRoot){Split-Path $PSScriptRoot -Parent}else{(Get-Location).Path}
$utf8=New-Object Text.UTF8Encoding($false)
function WriteProject($relative,$text){$target=Join-Path $root $relative;$parent=Split-Path $target -Parent;[IO.Directory]::CreateDirectory($parent)|Out-Null;[IO.File]::WriteAllText($target,$text,$utf8)}
$teamPath=Join-Path $root 'miniprogram/pages/team/team.wxml'
$old=[IO.File]::ReadAllText($teamPath)
$fundStart=$old.IndexOf('<view class="card"><view class="row"><text class="section">资金池')
$ledgerStart=$old.IndexOf('<view class="card"><view class="section">资金变动记录')
$performanceStart=$old.IndexOf('<template is="analytics"')
$managementStart=$old.IndexOf('<view class="card"><view class="section">成员管理')
$tailStart=$old.LastIndexOf('</block><view wx:else class="empty">')
if($fundStart -lt 0 -or $ledgerStart -lt 0 -or $performanceStart -lt 0 -or $managementStart -lt 0 -or $tailStart -lt 0){throw '原页面结构发生变化，未执行重排'}
$fund=$old.Substring($fundStart,$ledgerStart-$fundStart)
$ledger=$old.Substring($ledgerStart,$performanceStart-$ledgerStart)
$management=$old.Substring($managementStart,$tailStart-$managementStart)
$performance='<template is="analytics" data="{{analyticsIsTeam, analyticsNames, analyticsIndex, analyticsName, analyticsScope, analyticsCount, analyticsRounds, analyticsDimensions, analyticsReference, analyticsReferenceCount, analyticsRows, analyticsCandles, analyticsRelations}}"/>'
$header=@'
<import src="../../lib/analytics.wxml"/><import src="../../lib/profile-prompt.wxml"/><view wx:if="{{demo}}" class="demo">本地演示 · 数据仅保存在此设备</view><view class="page"><view wx:if="{{error}}" class="error" bindtap="refresh">{{error}} · 点击重试</view>
'@
$end='</view><template is="profilePrompt" data="{{showProfilePrompt, profileName, profileAvatar, busy, error}}"/>'
$top=@'
<view class="row section"><text>我的战队</text><button class="small secondary" bindtap="createTeam">＋ 创建</button></view><button wx:if="{{teams.length>1}}" class="wide" bindtap="selectTeam">切换战队</button><block wx:if="{{team}}"><view class="hero"><view class="title">{{team.name}}</view><view class="sub">{{team.members.length}}名成员 · 仅统计本战队赛</view></view>
<view class="card"><view class="section">原始分榜</view><view class="row muted"><text>成员 / 出勤</text><text>原始分</text></view><view wx:for="{{teamRanking}}" wx:key="id" class="ledger"><view class="row"><text>{{item.rank}}. {{item.name}}</text><text>{{item.score}}</text></view><view class="muted">出勤 {{item.games}}场 / {{item.rounds}}圈真实记录</view></view></view>
<view class="card"><view class="section">胜率榜</view><view wx:for="{{teamWinRanking}}" wx:key="id" class="ledger"><view class="row"><text>{{item.rank}}. {{item.name}}</text><text>{{item.rateText}}</text></view><view class="muted">获胜{{item.wins}}场 / 有效{{item.games}}场</view></view><view class="footer-note">正分为胜，平局计入分母；无有效牌局不分配名次。</view></view>
'@
$links=@'
<view class="card"><view class="section">战队子模块</view><button class="secondary wide" data-section="performance" bindtap="openTeamModule">成员表现 · 雷达 / K线 / 带福带负 ›</button><button class="secondary wide" data-section="ledger" bindtap="openTeamModule">资金变动记录 ›</button><button class="secondary wide" data-section="management" bindtap="openTeamModule">成员管理 ›</button></view></block><view wx:else class="empty">创建战队，记录共同的牌桌时光</view>
'@
WriteProject 'miniprogram/pages/team/team.wxml' ($header+$top+$fund+$links+$end)
$pages=@(@{slug='team-performance';title='战队成员表现';content=$performance},@{slug='team-ledger';title='资金变动记录';content=$ledger},@{slug='team-management';title='成员管理';content=$management})
foreach($p in $pages){$relative='miniprogram/pages/'+$p.slug+'/'+$p.slug;WriteProject ($relative+'.js') "Page(require('../../lib/page')('team'));";WriteProject ($relative+'.json') (@{navigationBarTitleText=$p.title;usingComponents=@{'score-chart'='/components/score-chart/score-chart'}}|ConvertTo-Json -Depth 4);WriteProject ($relative+'.wxss') '';WriteProject ($relative+'.wxml') ($header+'<block wx:if="{{team}}"><view class="section">{{team.name}}</view>'+$p.content+'</block>'+$end)}
$app=Get-Content (Join-Path $root 'miniprogram/app.json') -Raw -Encoding UTF8|ConvertFrom-Json
foreach($p in $pages){$route='pages/'+$p.slug+'/'+$p.slug;if($app.pages -notcontains $route){$app.pages+= $route}}
WriteProject 'miniprogram/app.json' ($app|ConvertTo-Json -Depth 8)
$profile=Join-Path $root 'miniprogram/pages/profile/profile.wxml';$s=[IO.File]::ReadAllText($profile);$s=$s.Replace('analyticsRows, analyticsCandles}}','analyticsRows, analyticsCandles, analyticsRelations}}');WriteProject 'miniprogram/pages/profile/profile.wxml' $s
$controller=Join-Path $root 'miniprogram/lib/page.js';$s=[IO.File]::ReadAllText($controller);$s=$s.Replace('this.chartUid=m.uid;this.setData({','this.chartUid=m.uid;this.setData({analyticsRelations:R.calculate(this.analyticsRooms||[],m.uid)});this.setData({');$s=$s.Replace("const t=teams.find(t=>t.id===tid)||teams[0];","const t=tid?teams.find(t=>t.id===tid):teams[0];if(!t&&this.query.section)throw Error('你已不在该战队，无法访问子模块');");WriteProject 'miniprogram/lib/page.js' $s
Write-Output '战队主页及三个子页面已更新'
