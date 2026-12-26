# office-lab · 工位研究所

## 目标
面向 20+ 职场新人的趣味测试集合站：目前 6 场可玩测试（老板话术听译器 / 打工人出厂设置 / 班味浓度化验单 / 你在公司能活过第几集 / 大厂小厂自由职业适配度 / 职场野生动物图鉴），统一目录 `src/data/catalog.ts`，结果均可保存高清 PNG 并复制配文。

## 技术栈
- Astro 7 + TypeScript（strict）
- 原生 CSS（每区一份样式，共享 token 与顶栏）
- Canvas 2D 本地生成结果海报
- 纯静态，无后端、无外部字体 / 图片 / 统计
- pnpm（Node >= 22）

## 路由
| 路径 | 内容 |
| --- | --- |
| `/` | 首页：画廊目录 + 4 大分类连体分段筛选（职场生存 / 情绪续航 / 天赋搞钱 / 社交搭子） |
| `/boss-decoder/` | 老板话术听译器：5 幕老板消息听译 + 4 选 1 回复 + 职场反画饼免疫证书（[slug] 动态路由生成） |
| `/work-badge/` | 打工人出厂设置：10 幕仿真职场 IM + 9 种人格 + 高清工牌 |
| `/banwei-lab/` | 班味浓度化验单：5 项检验 + 仿真化验单 |
| `/survive-ep/` | 你在公司能活过第几集？：5 回合职场冒险 + 定档海报（含第 2 集提前杀青彩蛋） |
| `/company-fit/` | 大厂 / 小厂 / 自由职业适配度：8 组极速二选一 + 土壤天平，5 种职场栖息地 + 登机牌 |
| `/office-animal/` | 职场野生动物图鉴：6 幕工位生态观察情景投射 + 生态观察员手记（可返回上一题），6 种职场野生动物 + 自然博物馆图鉴卡 |

## 启动方式
- 开发：`pnpm dev`（默认 http://localhost:4321）
- 预览构建产物：`BASE_PATH=/office-lab pnpm build && pnpm preview`（默认 http://localhost:4321/office-lab/）
- 验证：`pnpm check && pnpm typecheck && BASE_PATH=/office-lab pnpm build`
- 发布：推送到 GitHub `main` 后由 GitHub Actions 自动部署到 https://wanqing.wang/office-lab/（仓库：https://github.com/wwq0327/office-lab）

## 约定
- 所有站内链接、静态资源、跨测导流都必须经过 `src/lib/url.ts` 的 `withBase()`，并以 `/` 结尾（`trailingSlash: 'always'`）
- 全局最多 2 套字体（`--font-display` / `--font-body`）；正文只用 3 档字号（13 / 16 / 19px），不新增 `<13px` 文本
- 所有过渡必须写出具体属性，禁止 `transition: all`；必须尊重 `prefers-reduced-motion`
- 四个结果页导出按钮统一走 `src/lib/poster-preview.ts`：触发下载 + 弹出 `<img>` 预览层（长按保存）
- 新增测试：在 `src/data/quizzes/` 编写定义并在 `src/data/catalog.ts` 登记；新引擎/结果卡沉淀在 `src/lib/quiz-engine/`
- 全站页脚、测试结果页与导出海报底部必须包含 `LEGAL_DISCLAIMER` 统一免责声明文案
- 不主动创建 GitHub 仓库、不推送、不发布
