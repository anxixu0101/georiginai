# 首页实现（2026-12-06）

以用户提供的 `EP_Landing_Codex_Handoff/dist/` 成品为准，在原 React、TypeScript、Vite 工程中接入。用户已确认上线，沿用 `master` push 触发 GitHub Pages 自动部署的流程。

## 页面与素材

- `src/pages/Home.tsx`：成品包的居中标题、简短介绍、唯一静态 EP、唯一邮箱订阅入口和简洁页脚。订阅标题为 “Subscribe for Kickstarter early-bird offers”，页脚右侧仅有 Discord。
- `src/styles/handoff-home.css`：复用包内 `#ffd338` 背景、蓝色按钮、排版、响应式尺寸与机身屏幕定位；样式和字体名称隔离，避免影响其他页面。
- `public/assets/ep-landing/`：原样复制机身 `ep/front-render.webp`、Alto 溪湾农场 `farm/farm-preview.webp`、两款 WOFF2 字体及许可文件。所有文件与原包哈希一致。
- 机身宽度沿用 `min(100%, 56rem, 103svh)`；LCD 开口沿用 `18.7% 15.72% 16.28% 36.38%`，农场图使用 pixelated 缩放。
- 首页不挂载旧展示模块、视频、模拟器或动效。`Layout.tsx` 让首页独立排版，其他游戏／日志页面沿用原导航和页脚。保留 `#console`、`#updates`、`#contact`，兼容其他页面返回首页的链接；未知路径跳转到 `/`，避免嵌套首页布局。
- `index.html` 更新标题、描述、主题色和 Open Graph 文案，并预加载包内字体。

## 邮件订阅

复用 `SubscribeForm` 和原 MailerLite 桥接，仅新增 `handoff` 外观。表单继续使用原官方脚本、隐藏 embed、字段、提交地址及 `ml:subscribed` 成功回调；不使用仅写 MySQL 的 `/api/trpc.subscribe` 替代邮件服务。

邮箱校验、提交等待、成功、超时、错误重试保持原有行为。前端无需新增密钥。未提交真实订阅；后台接收及邮件链路尚未做真实邮箱验收。

## 验证

类型检查、组件测试和生产构建通过。Chrome 实际检查桌面 1440×900、平板 768×1024、手机模拟 390×844 和 320×568 的机身、屏幕、表单及页脚；未见裁切或横向溢出，空邮箱校验正常。详细范围及启动方式见 `LOCAL_PREVIEW.md`。
