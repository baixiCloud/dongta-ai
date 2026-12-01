# 懂她 · AI 聊天军师

一款电脑/手机双端适配（支持 PWA 添加到手机桌面）的纯前端 AI 聊天辅助工具。复制老婆发来的单条或整段微信消息，结合你的「专属档案」与当前对话上下文，由 **DeepSeek V4**（`deepseek-flash` / `deepseek-v4-pro`）实时流式解读潜台词、避开直男雷区，并生成多风格、去“AI 味”的可复制回复。

## 核心特点

- **纯前端隐私安全**：无后端服务器，API Key、专属档案与聊天记录均保存在浏览器本地 `localStorage`，支持 JSON 导入/导出备份。
- **DeepSeek V4 双模型切换**：日常使用 `deepseek-flash` 秒出回复；遇到复杂吵架或送命题一键切换「深度思考 V4-Pro」（`deepseek-v4-pro`）。
- **连续上下文闭环**：点击某条回复「一键复制」即自动记为“我已回复”，下一轮粘贴她的新消息时无缝衔接；也支持手动修改实际发送的内容。
- **一键老板键伪装**：按 `Esc` 或点击顶栏「伪装」，瞬间切换为“工作备忘录”。

## 本地运行

```bash
npm install
npm run dev
```

打开浏览器访问 `http://localhost:5173`，点击右上角「设置」填入你自己的 DeepSeek API Key 即可开始使用（切勿将个人 API Key 写入公开代码仓库）。

## GitHub Pages 自动部署

本仓库已内置 `.github/workflows/deploy.yml`：

1. 将代码推送到 GitHub 仓库的 `main` 分支。
2. 在 GitHub 仓库的 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**。
3. 等待 Actions 运行完成后，即可通过 `https://<你的用户名>.github.io/<仓库名>/` 在电脑和手机浏览器随时访问。
