# 体刻

身材管理 · 营养管理 微信小程序

## 项目结构

```
体刻/
├── miniprogram/        # 小程序前端代码
│   ├── pages/          # 主包页面
│   ├── package-body/   # 身材记录分包
│   ├── package-fitness/# 健身分包
│   ├── package-food/   # 饮食分包
│   ├── package-social/ # 社区分包
│   ├── services/       # 业务逻辑层
│   └── utils/          # 工具函数
├── cloudfunctions/     # 微信云开发云函数（15 个）
├── server/             # 后端服务（Node.js + Prisma + SQLite）
│   ├── src/
│   └── prisma/schema.prisma
├── cloudbaserc.json    # 云开发环境配置
└── project.config.json # 微信开发者工具配置
```

## 技术栈

- **前端**：微信小程序原生（WXML / WXSS / JS）
- **云函数**：微信云开发 CloudBase（Node.js 18.15）
- **后端**：Node.js + Prisma ORM + SQLite

## 本地开发

1. 用微信开发者工具打开本目录
2. 填入自己的 `appid`（或使用测试号）
3. 云函数在 `cloudfunctions/` 下，右键「上传并部署」
4. 后端服务：`cd server && npm install && npm run dev`

> `node_modules/`、`server/uploads/`、本地数据库 `tike.db` 已通过 `.gitignore` 排除。
