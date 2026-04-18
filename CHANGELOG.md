# Changelog

## v1.0.0 (2026-04-18)

### Features
- **海报生成器** — 填写理赔信息，Canvas 渲染生成专属海报，保存到相册
- **期号自动生成** — 期号由服务端自动分配（从 300 起），每次提交自动递增
- **实时日志** — 接入微信 RealtimeLogManager，可在小程序后台查看用户日志
- **全局分享** — 支持转发给好友、分享到朋友圈、复制链接
- **管理后台** — 小程序内管理员页面，密码登录查看提交记录

### Server APIs
- `GET /next-issue-no` — 获取下一个期号
- `POST /submit` — 提交理赔数据（自动分配期号）
- `GET /list` — 分页查询提交记录（需密码）
- `GET /export` — 导出全部数据为 Excel（列名对应 UI 标签）
- `POST /delete` — 删除单条或多条记录（需密码）
- `POST /delete-all` — 清空全部记录（需密码）

### Tech Stack
- 前端：微信小程序（Canvas 2D）
- 后端：腾讯云 SCF (Node.js + Express)
- 数据库：腾讯云 CloudBase
- 存储：腾讯云 COS
