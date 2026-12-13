# EP 官网 01 · 开发与验收

## 一、按修改任务找文件

| 任务 | 文件与定位 |
| --- | --- |
| 首屏标题、介绍、按钮、手绘箭头 | `dist/page.js` 的 `sunny()`、`waitlistLabel`、`watch()` |
| 页面配色、字体、导航、候补区 | `dist/styles.css`，重点看 `body`、`.mast`、`.mail`、`.ks-wordmark` |
| 海报布局、倾斜角度、真机视频区 | `dist/sunny.css` 的 `.blast`、`.pop-ep`、`.showcase` |
| 机身、拨杆、黄色顶键和屏幕开窗 | `dist/handheld.css` 及 `dist/page.js` 的 `ep()`。机身由 HTML 和 CSS 绘制 |
| 卡带、试玩窗口、触屏控制与放大模式 | `dist/cartridges.css` 和 `dist/page.js` 的 `gameShelf()`、`theater()` |
| 轮播顺序、时长和游戏说明 | `dist/page.js` 的 `alto`、`games` 和 `lineup` |
| 接管、松手计时、长按、键盘和视口可见性 | `dist/previews.js` 的 `createDevice()`、`idleSeconds`、`startIdleTimer()`、`tick()` |
| 候补表单、邮件与统计 | `dist/page.js` 的 `rest()`、`dist/index.html` 的 `mailerlite-embed`、`dist/site.js` |
| YouTube 和社区 | `dist/page.js` 的 `demo` 和页脚。修改视频地址时同步 `index.html` 的无脚本链接 |

## 二、视觉与资源

| 用途 | 参数或目录 |
| --- | --- |
| 主色 | 黄色 `#FFCF28`，纸白 `#FFFDF2`，正文近黑 `#171711`，标点蓝 `#2545E6` |
| 设备 | 机身宽高比 1817 ∶ 866。海报桌面倾斜 −13°，手机倾斜 −10°。试玩弹窗保持水平 |
| 屏幕 | 逻辑像素 320 × 240，宽高比 4 ∶ 3，像素纹理关闭平滑插值 |
| 响应式 | 760 px 以下使用移动布局，620 px 以下卡带逐行显示。窄屏表单的按钮在输入框下方 |
| 排版 | Archivo 正文与标题、Grotesk 标识、Caveat 手写注释、Signal 游戏内像素字 |
| 角色和场景 | `assets/alto/` 的四方向角色图、静止图、邻居和小镇地图 |
| 卡带和实机 | `assets/games/` 是三张卡带的图层，`assets/hands-on.webp` 是实机视频封面 |
| 品牌 | `assets/favicon.svg` 和 `assets/kickstarter.svg`。Kickstarter 字标保留原始比例，深色衬底来自 CSS |

所有资源路径均相对于 `dist/`。字体许可文件与字体一起保留。Kickstarter 字标来自 [SVG Logos 中的 Kickstarter 矢量文件](https://github.com/gilbarbara/logos/blob/main/logos/kickstarter.svg)，可参考 [Kickstarter 品牌资产页](https://www.kickstarter.com/help/brand_assets)。项目内角色、游戏贴图和真机素材按现有官网用途整理。

## 三、网页试玩

| 试玩 | 文件 | 左右拨动 | TOP |
| --- | --- | --- | --- |
| Alto | `stroll.js` | 沿石板路左右走 | 打招呼 |
| Acid Front | `acid.js` | 角色水平移动 | 短按开火，长按连续触发 |
| Ghost Town Watch | `camera.js` | 切换六路监控 | 报告异常并显示结果 |
| Block Workshop | `block.js` | 移动积木 | 短按旋转，按住 0.3 秒快速落底 |

页面先通过 `page.js` 建立 DOM 和 `window.EPGames`，然后加载四个游戏工厂，最后运行 `previews.js`、`site.js`。保持 `defer` 顺序。每个游戏工厂使用 `.files` 声明图片，接收图片字典并返回 `update(dt, auto, dir)`、`move(dir)`、`top()`、`draw(ctx)`。积木另有 `drop()`。

网页自动演示和手动接管共用同一个实例。拨杆、TOP 或键盘输入会取消自动轮播，最后一个按键或指针释放后启动墙钟计时。3 秒后从当前状态恢复。手动选择另一张卡带时初始化对应游戏。弹窗只运行当前游戏。切回首屏、窗口失焦及离开视口时需留意输入状态清理。浏览器开启减少动态效果时默认停止自动播放，仍可手动操作。

| 本地访问路径 | 结果 |
| --- | --- |
| `/` | 首页，从 Alto 开始 |
| `/#games` | 三张数字卡带 |
| `/?play=acid` | 直接打开 Acid Front |
| `/?play=camera` | 直接打开 Ghost Town Watch |
| `/?play=block` | 直接打开 Block Workshop |
| `/#demo` | 真机视频入口 |
| `/#signup` | 候补订阅区 |

## 四、接入现有网站

1. 查看原站路由、静态资源根目录、缓存、域名和统计脚本。确认哪些内容需要保留，记录可回退的版本。
2. 纯静态托管可直接指定 `dist` 为发布目录。如托管服务接收网站文件，使用该目录内的内容，确保根 URL 对应 `index.html`。文档、编辑器配置和测试脚本无需发布。
3. 如果原站使用框架，把静态文件接到其构建流程的源目录。核对 `assets/` 路径、字体和 `defer` 执行顺序。全页样式使用全局选择器，嵌入已有页面时留意宿主 CSS 冲突。
4. `site.js` 在 `georiginai.com` 和 `www.georiginai.com` 上加载现有 MailerLite 表单与 Plausible 统计。正式表单编号为 `35246848`。切换表单需要同步更新 HTML 模板、回调名、表单选择器与请求地址。检查后台的名单归属和确认邮件设置。
5. 在其他域名及本地环境中，邮箱校验通过后显示预览提示。真实订阅、确认邮件投递和统计入账需在正式环境单独验证。更换正式域名时检查域名白名单。
6. 真机视频在新标签页打开。更新视频时同时检查封面与备用链接。按本次要求移除 Contact 和邮箱链接，保留 Discord 与 Back to top。发布前复查邀请是否有效。

## 五、验收清单

- [ ] 执行 `npm test`。它检查本地资源、脚本语法、加载顺序、试玩图集取样范围及模拟绘制。浏览器实际点击和样式另行验证。
- [ ] 在 1440 × 900 与 390 × 844 视口打开首页，检查标题、掌机、拨杆和 CTA，无横向滚动或设计选择栏。
- [ ] 首屏打开为 Alto，随后展示三款卡带游戏。拖动方向、按住 TOP 或按空格即接管。按住超过 3 秒仍由用户控制，释放后再等待 3 秒恢复。
- [ ] 逐一打开三张卡带，检查短按、长按、放大、关闭、切换和 Esc。键盘输入邮箱时不应触发游戏。
- [ ] 核对 YouTube 链接与封面、Kickstarter 绿色字标、限量提示和候补表单。空邮箱应报错，本地测试邮箱应只显示预览提示。
- [ ] 部署后复核资源响应、现有路由、真实订阅归属与统计。避免重复挂载第三方脚本。
