# office-lab · 工位研究所

## 目标
面向 20+ 职场新人的趣味测试集合站：目前 11 场可玩测试（老板话术听译器 / 打工人出厂设置 / 班味浓度化验单 / 你在公司能活过第几集 / 大厂小厂自由职业适配度 / 职场野生动物图鉴 / 精神内耗 CT 报告 / 你的隐藏职场天赋 / 你的天选职场搭子寻人启事 / 职场边界感防御测试 / 你的工位赚钱性价比小票），统一目录 `src/data/catalog.ts`，结果均可保存高清 PNG 并复制配文。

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
| `/overthink-ct/` | 精神内耗 CT 报告：5 幕大脑内存扫描仪（前 3 幕循环频率拉杆 + 实时内存占用条，后 2 幕深夜脑内弹幕 1–3 多选，可返回上一题），4 维反刍指数 + 5 种内耗分型 + 脑内 CT 扫描胶片报告卡 |
| `/hidden-talent/` | 你的隐藏职场天赋 · 盖洛普轻量版：5 幕高光瞬间直觉二选一（顶部四维星图实时点亮）+ 第 6 幕终极底牌勾选 1–2 项（可返回上一题），6 种高光人设 + 职场隐藏天赋星图卡（含可复制简历金句） |
| `/work-buddy/` | 你的天选职场搭子寻人启事：搭子雷达 · 5 幕工位双人场景 4 选 1（可返回上一题，选完闪现匹配提示），5 种天选搭子 + 复古街头寻搭启事撕条海报（参考职场社会支持理论） |
| `/boundary-shield/` | 职场边界感防御测试：盾牌防线仪 · 6 幕真实越界现场 3 档盾牌应对（可返回上一题，实时防线值与三维边界刻度），5 种边界人设 + 边界防御说明书（原创盾牌徽章 + 薄弱边界专属 3 句可复制高情商拒绝话术，参考个人边界模型与时间/职责/情绪三维度） |
| `/salary-ratio/` | 你的工位赚钱性价比小票：收银台扫码核算 · 5 项体感指标 4 档点选（可返回上一题，顶部实时小票预览栏逐行新增明细），付出端 48 分 / 回报端 48 分对称核算，5 种账单结论（神仙工位 · 建议焊死 / 稳健回本打工人 / 微妙平衡待观望 / 情绪补贴急缺户 / 用爱发电慈善家）+ 热敏小票（锯齿边、等宽对齐明细、最大扣分项、立刻回本小建议、条码与免责声明，参考付出-回报失衡模型 ERI） |

## 启动方式
- 开发：`pnpm dev`（默认 http://localhost:4321）
- 预览构建产物：`BASE_PATH=/office-lab pnpm build && pnpm preview`（默认 http://localhost:4321/office-lab/）
- 验证：`pnpm check && pnpm typecheck && BASE_PATH=/office-lab pnpm build`
- 路径分布校验：`node scripts/verify-overthink-ct.mjs`（穷举 107,584 条路径验证 5 种内耗分型全部可达、分布健康）· `node scripts/verify-hidden-talent.mjs`（穷举 512 条路径验证 6 种高光人设全部可达、分布健康）· `node scripts/verify-work-buddy.mjs`（穷举 4⁵ = 1024 条路径验证 5 种天选搭子全部可达、各约 20% 均匀分布）· `node scripts/verify-boundary-shield.mjs`（穷举 3⁶ = 729 条路径验证 5 种边界人设全部可达、每档 ≥ 12%）· `node scripts/verify-salary-ratio.mjs`（穷举 4⁵ = 1024 条路径验证 5 种账单结论全部可达、每档 ≥ 12%，并校验全站跨测推荐轮换均匀）
- 发布：推送到 GitHub `main` 后由 GitHub Actions 自动部署到 https://wanqing.wang/office-lab/（仓库：https://github.com/wwq0327/office-lab）

## 约定
- 所有站内链接、静态资源、跨测导流都必须经过 `src/lib/url.ts` 的 `withBase()`，并以 `/` 结尾（`trailingSlash: 'always'`）
- 全局最多 2 套字体（`--font-display` / `--font-body`）；正文只用 3 档字号（13 / 16 / 19px），不新增 `<13px` 文本
- 所有过渡必须写出具体属性，禁止 `transition: all`；必须尊重 `prefers-reduced-motion`
- 四个结果页导出按钮统一走 `src/lib/poster-preview.ts`：触发下载 + 弹出 `<img>` 预览层（长按保存）
- 新增测试：在 `src/data/quizzes/` 编写定义并在 `src/data/catalog.ts` 登记；新引擎/结果卡沉淀在 `src/lib/quiz-engine/`
- 全站页脚、测试结果页与导出海报底部必须包含 `LEGAL_DISCLAIMER` 统一免责声明文案
- 不主动创建 GitHub 仓库、不推送、不发布
