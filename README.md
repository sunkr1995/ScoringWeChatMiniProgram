# 麻将计分微信小程序

开发依据：[新版设计文档](./麻将计分小程序-新版设计文档.md)。

微信开发者工具导入本项目根目录，点击编译。默认本地演示模式无需云环境或原小店模板依赖。创建牌局后可手动加人、计分并收盘。

真实多人模式需配置云环境并部署cloudfunctions/mahjong，详见[开发与联调说明](./开发与联调说明.md)。

[开发进度与限制](./开发进度.md)列出了已验证功能及尚未完成事项。当前为开发版本，尚未经过微信编译、云端与真机验收。

有Node环境时运行node tests/domain.test.js和node tests/service.test.js验证规则与本地流程。运行node scripts/prepare-legacy.js仅生成离线迁移准备包，不写云数据库。

历史原始快照为scripts/legacy-source.json，逐值核验准备包为scripts/legacy-prepared.json，真实身份映射及正式导入未执行。
