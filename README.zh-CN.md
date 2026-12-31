# 2026 出海开发者与跨境团队支付排障、免税州与海外通信参考库（中文文档）

> [English README](./README.md) · 由独立双语金融科技与工具站 **[YunviaCard](https://yunviacard.com/)** 持续维护（MIT 开源协议，不含任何敏感账号或闭源业务代码）。

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-shensi8312-ai-cloud-billing-decline-reference-492ae1b3/badge.svg)](https://www.tensorblock.co/mcp/servers/github-shensi8312-ai-cloud-billing-decline-reference-492ae1b3)

本仓库汇总了出海研发团队、独立开发者与跨境企业在接入 **OpenAI API / Claude / Cursor / AWS / GCP / Stripe / Meta Ads** 以及配置 **海外合规企业卡与保号电话卡** 过程中最常遇到的机器可读参考 JSON 数据集。

---

## 免登录免费在线实用工具（中英双语）

- **🔥 新增：AI Agent FinOps MCP 服务（在线 HTTP `https://yunviacard.com/api/v1/mcp` + 零依赖本地 Stdio CLI `yunviacard-finops-mcp`，内置 5 项只读工具与 13–19 位裸卡号/API 密钥强拦截护盾）**：https://yunviacard.com/mcp
- **🔥 新增：拒付诊断器 Raw Error Log Copilot（100% 浏览器本地自动脱敏卡号与密钥，粘贴 Stripe/OpenAI/AWS 原始报错秒出 Agent 熔断 JSON）**：https://yunviacard.com/tools/decline-decoder
- **2027 出境旅游 eSIM 与实体电话卡 10 秒推荐器（日/港/新马/英欧/韩/台/泰/美 8 大目的地，区分国行双卡机 vs 海外 eSIM 机）**：https://yunviacard.com/tools/travel-esim-finder
- **2027 ChatGPT Plus / Claude / 美区 App 充值省钱比价器（Wise 个人卡 vs Roogoo + OKX L2 vs 礼品卡/代充实算）**：https://yunviacard.com/tools/subscription-savings-calculator
- **IBAN（ISO 13616 Mod-97）/ SWIFT-BIC / 美国 ABA Routing 离线校验与港新美英欧银行速查**：https://yunviacard.com/tools/iban-swift-validator
- **Stripe 与 PayPal 跨境收款手续费正向/反向计算器（对比 Airwallex / Wise Business 净到手）**：https://yunviacard.com/tools/stripe-fee-calculator
- **AI 订阅与海外绑卡前网络环境自检器（零 IP 存储，检测 IP/时区/语言一致性）**：https://yunviacard.com/tools/payment-env-check
- **AI 大模型 API 费用与虚拟卡防爆硬限额计算器（Claude / GPT-4.1 / o3 / Gemini 2.5 / DeepSeek）**：https://yunviacard.com/tools/ai-cost-calculator
- **Stripe / 广告 / 发卡行拒付码诊断器（含英文发卡行工单话术）**：https://yunviacard.com/tools/decline-decoder
- **16 大 AI / 云 / 广告商户 BIN 与 AVS/3DS 兼容性矩阵**：https://yunviacard.com/tools/merchant-checker
- **美国 5 大免税州账单地址生成器（7 档场景一键预设：OR / DE / MT / JP / SG / HK / UK）**：https://yunviacard.com/tools/address-generator
- **2026 海外保号电话卡 30 秒自检器 + 11 类手机型号 eSIM 兼容性秒查（国行/港版/美版/Pixel/安卓）**：https://yunviacard.com/esim
- **出海四步一条龙通关清单（电话卡 → 主备卡 → 充卡与 AVS → 3DS 防封）**：https://yunviacard.com/setup
- **3 卡同屏对比器与底层持牌发卡行 A–D 安全评级**：https://yunviacard.com/tools/compare
- **10 秒主卡 + 防锁备用卡组合决策器**：https://yunviacard.com/tools/card-finder
- **虚拟卡与企业卡首年真实成本计算器**：https://yunviacard.com/tools/fee-calculator
- **稳定币多链入金净额与损耗反推器（Base / Arbitrum / BSC vs ERC20）**：https://yunviacard.com/tools/crypto-topup-calculator
- **隐私保护 6 位 BIN 查询（绝不接收完整卡号）**：https://yunviacard.com/tools/bin-lookup

---

## 2026–2027 重点深度实操指南

- **2027 元旦/春节出境游电话卡 + 0 汇损刷卡专题（国行机与 eSIM 机双路径）**：
  - [2027 日本旅游 eSIM 与实体 SIM 卡攻略：Docomo/SoftBank 选卡、国行 iPhone 避坑与日元 0 汇损刷卡](https://yunviacard.com/guides/japan-esim-physical-sim-wise-card-2027-guide)
  - [2027 新加坡/马来西亚免签游电话卡与支付攻略：樟宜机场 Singtel/eSIM + SimplyGo 地铁/Grab 零汇损](https://yunviacard.com/guides/singapore-malaysia-esim-sim-card-payment-2027-guide)
  - [2027 英国与欧洲 30+ 国跨国漫游 eSIM 指南：覆盖瑞士/英国防断网 + 欧/英/瑞三币种刷卡防 DCC 宰客](https://yunviacard.com/guides/uk-europe-30-countries-esim-wise-card-2027-guide)
  - [2027 韩国与台湾自由行电话卡/eSIM 实名攻略：仁川/桃园机场取卡对比、T-money 与无现金刷卡指南](https://yunviacard.com/guides/korea-taiwan-travel-sim-esim-realname-2027-guide)
- **2027 个人 AI / 留学 / 美区消费省钱图解**：
  - [2027 国内如何支付 ChatGPT Plus / Claude / Cursor？3 分钟零代充一步一步付款教程（3 选 1 按口袋分流）](https://yunviacard.com/guides/how-to-pay-chatgpt-plus-claude-cursor-2027-guide)
  - [2027 美区 Apple ID 注册与免税州账单地址图解教程（俄勒冈 OR / 特拉华 DE 零税防封版）](https://yunviacard.com/guides/us-apple-id-tax-free-address-2027-guide)
  - [2027 ChatGPT Plus / Claude Pro / Cursor 怎么付最省钱？（5 大渠道全年实算对比）](https://yunviacard.com/guides/chatgpt-claude-subscription-cheapest-payment-2027)
  - [2027 圣诞与春节出国旅游/留学换汇指南：Wise 个人多币种卡 vs 国内银行双币信用卡](https://yunviacard.com/guides/wise-personal-vs-credit-card-overseas-travel-2027)
- **为什么配企业卡（2027 科普与 6 类人群图解）**：[2027 为什么要配海外企业卡？哪 6 类公司和出海团队真正需要（对比个人卡的 6 大风险、省钱账本与图解决策树）](https://yunviacard.com/guides/why-need-corporate-virtual-card-who-needs-it-2027)
- **Wise Business 企业开户图解**：[2026 Wise Business 多币种企业户开户全图解：新加坡 / 香港 / 美国 LLC 一次性过 KYB、本地收款与省 80% 汇损实操](https://yunviacard.com/guides/wise-business-account-opening-kyb-payout-guide)
- **企业卡横向对比**：
  - [2026 Airwallex vs Revolut Business 深度对比：港新/英欧企业账户、汇率损耗与虚拟卡限额](https://yunviacard.com/guides/airwallex-vs-revolut-business-2026)
  - [2026 Wise Business vs Revolut Business 深度对比：跨境电汇到账、多币种 IBAN 与团队卡](https://yunviacard.com/guides/wise-business-vs-revolut-business-2026)
- **个人卡横向对比**：
  - [2026 RedotPay vs Bitget Card 深度实测对比：开卡费、结算币种、AI/广告通过率与合规边界](https://yunviacard.com/guides/redotpay-vs-bitget-card-2026)
  - [2026 DeCard vs RedotPay vs Roogoo 横向对比：风控隔离、充值损耗与首年综合成本](https://yunviacard.com/guides/decard-vs-redotpay-vs-roogoo-2026)
- **港新企业卡**：[2026 香港与新加坡公司开 Airwallex 企业卡实操与 Wise 对比](https://yunviacard.com/guides/airwallex-hk-sg-corporate-card-guide)
- **澳洲企业卡**：[2026 澳洲公司 Airwallex 多币种企业卡、Xero 自动对账与省费指南](https://yunviacard.com/guides/airwallex-au-global-corporate-card-guide)
- **AI Agent 防刷爆**：[Cursor / OpenAI API / AWS 防 Agent 死循环刷爆账单四层熔断架构](https://yunviacard.com/guides/ai-agent-billing-circuit-breaker-virtual-cards)
- **海外电话卡保号**：
  - [英国 giffgaff 实体卡国内充 £10 激活与 180 天零月租保号全图解](https://yunviacard.com/guides/giffgaff-uk-sim-china-activation-keep-alive-guide)
  - [香港 ClubSIM / 3HK DIY 护照实名与内地激活教程](https://yunviacard.com/guides/hk-3hk-clubsim-esim-passport-realname-guide)
  - [美国实体号真相：Tello 2026 美境首激活新规 vs Ultra Mobile PayGo vs 企业 VoIP（Quo）](https://yunviacard.com/guides/us-tello-vs-ultra-paygo-china-activation-truth-2026)

---

## MIT 开源开发者工具资产

### 1. `checkout-billing-guard` — 零依赖 TypeScript 支付前置校验库（[`packages/checkout-billing-guard/`](./packages/checkout-billing-guard/)）

- **导出能力**：`BinPrefixTrie`（6/8 位 ISO/IEC 7812 前缀树查询 + 自动拦截 12 位以上完整卡号）、`isValidLuhn`、`detectCardNetwork`（含万事达 `2221–2720` 二系卡）、`validateIban`（ISO 13616 Mod-97）、`validateUsAbaRouting`、`validateSwiftBic`（ISO 9362）、`classifyDeclineCode`（防 24 小时风控锁死重试判定）、`computeRetryBackoffMs`、`validateUsTaxFreeZip`（美国 5 大免税州邮编校验）、`readCloudflareEdgeSignals` 与 `scoreCheckoutEnvironment`。
- **零外部依赖**，原生 ESM + 完整 TypeScript 类型声明，查看文档：[`packages/checkout-billing-guard/README.md`](./packages/checkout-billing-guard/README.md)。

### 2. YunviaCard Checkout Helper — 零权限纯离线 Chrome 扩展（Manifest V3，[`extensions/yunviacard-checkout-helper/`](./extensions/yunviacard-checkout-helper/)）

- **零权限（`"permissions": []`）、零外网请求、零追踪、中英双语**：内置美国 5 大免税州邮编格式一键复制（重点标注 NH 前导零 `03101`）、纯本地 6/8 位 BIN 查询（自动拒绝 12 位以上完整卡号）及 Stripe/AI 报错防封诊断。
- 开发者模式试用：浏览器打开 `chrome://extensions` → 开启开发者模式 → 加载已解压的扩展程序 → 选择 [`extensions/yunviacard-checkout-helper`](./extensions/yunviacard-checkout-helper/) 目录。

---

## 包含的 MIT 开源数据集（`/data`）

| 文件 | 条目数 | 内容说明 |
| --- | --- | --- |
| [`data/decline-codes.json`](./data/decline-codes.json) | 16 | Stripe / ISO 8583 / OpenAI / Meta Ads 高频拒付码、拦截层与防封重试判定 |
| [`data/merchant-matrix.json`](./data/merchant-matrix.json) | 16 | 16 大海外商户的支付网关、预付卡容忍度、AVS/3DS 严苛度与预授权缓冲 |
| [`data/overseas-sim-2026-matrix.json`](./data/overseas-sim-2026-matrix.json) | 6 | 2026 海外原生移动号（giffgaff / 3HK / ClubSIM / Ultra PayGo / Tello）与企业 VoIP（Quo）线路类型与激活红线 |
| [`data/travel-esim-destinations-2027.json`](./data/travel-esim-destinations-2027.json) | 8 | 2027 元旦/春节 8 大热门出境目的地（日/港/新马/英欧/韩/台/泰/美）原生运营商、国行机硬件避坑、实名新规与当地币种 0 汇损刷卡建议 |
| [`data/corporate-card-fx-comparison-2026.json`](./data/corporate-card-fx-comparison-2026.json) | 4 | A 级持牌企业卡（Airwallex / Wise Business / Revolut Business / Payoneer）牌照与外币费率对比 |
| [`data/us-tax-free-states-zip-reference.json`](./data/us-tax-free-states-zip-reference.json) | 5 | 美国 5 大免税州标准邮编区间与前导零（如 NH `03101`）AVS 校验注意事项 |
| [`data/stablecoin-networks.json`](./data/stablecoin-networks.json) | 7 | 7 条主流稳定币网络（Base / Arbitrum / Polygon / BSC / Solana / TRC20 / ERC20）参考链费与到账速度 |

> **合规边界**：本项目仅提供公开技术规范与持牌机构费率参考，不提供代办 KYC、实体 SIM 卡转卖、接码服务或任何绕过监管的操作。

## 2027 高频精确报错原文排障专页 & 12 国出境 eSIM 矩阵

- **10 条 AI / 云服务精确报错原文排障专页**：[card_not_supported](https://yunviacard.com/guides/fix-your-card-does-not-support-this-type-of-purchase-chatgpt-2027) · [prepaid_not_accepted](https://yunviacard.com/guides/fix-prepaid-not-accepted-openai-api-aws-gcp-2027) · [do_not_honor (05)](https://yunviacard.com/guides/fix-stripe-do-not-honor-05-card-declined-2027) · [generic_decline](https://yunviacard.com/guides/fix-your-card-was-declined-chatgpt-plus-2027) · [authentication_required (3DS)](https://yunviacard.com/guides/fix-we-are-unable-to-authenticate-payment-method-claude-2027) · [incorrect_zip (AVS)](https://yunviacard.com/guides/fix-incorrect-zip-avs-mismatch-stripe-apple-id-2027) · [insufficient_funds (51)](https://yunviacard.com/guides/fix-insufficient-funds-51-auth-hold-buffer-2027) · [fraudulent / velocity](https://yunviacard.com/guides/fix-stripe-fraudulent-high-risk-velocity-lock-2027) · [Cursor / Copilot](https://yunviacard.com/guides/fix-cursor-pro-github-copilot-card-declined-2027) · [Cloud $1 Verify Fail](https://yunviacard.com/guides/fix-aws-gcp-oracle-cloud-card-verification-failed-2027)
- **12 国新增 2027 出境 eSIM + Wise 0 汇损专页**：[泰国](https://yunviacard.com/guides/thailand-esim-tourist-sim-wise-card-2027-guide) · [美国](https://yunviacard.com/guides/usa-esim-travel-sim-wise-card-2027-guide) · [香港与澳门](https://yunviacard.com/guides/hong-kong-macau-travel-esim-sim-card-2027-guide) · [澳大利亚](https://yunviacard.com/guides/australia-esim-travel-sim-wise-card-2027-guide) · [加拿大](https://yunviacard.com/guides/canada-esim-travel-sim-wise-card-2027-guide) · [法国与巴黎](https://yunviacard.com/guides/france-paris-esim-travel-sim-wise-card-2027-guide) · [德国](https://yunviacard.com/guides/germany-esim-travel-sim-wise-card-2027-guide) · [意大利](https://yunviacard.com/guides/italy-esim-travel-sim-wise-card-2027-guide) · [瑞士](https://yunviacard.com/guides/switzerland-esim-non-eu-roaming-2027-guide) · [越南](https://yunviacard.com/guides/vietnam-esim-travel-sim-wise-card-2027-guide) · [巴厘岛与印尼](https://yunviacard.com/guides/bali-indonesia-esim-imei-registration-2027-guide) · [迪拜与阿联酋](https://yunviacard.com/guides/dubai-uae-esim-travel-sim-wise-card-2027-guide)

---

## 2027 官方实核「红框 UI 实操指引图」（零编造、全开源）

所有菜单路径、开关名称与费率均对照 `giffgaff.com`、`support.apple.com`、`airalo.com`、`wise.com` 官方文档实核（结构化清单见 [`data/verified-ui-checklists-2027.json`](./data/verified-ui-checklists-2027.json)）：

1. **出境旅游 eSIM：iPhone 起飞前装卡 + 飞机落地 3 开关防漫游费（必关「允许切换蜂窝数据」）**
   - ![出境旅游 eSIM 红框实操图](./assets/diagrams/travel-esim-ui-ios-install-switch-zh.svg)
   - 直达工具与攻略：[出境 eSIM 选卡器](https://yunviacard.com/tools/travel-esim-finder) · [日本攻略](https://yunviacard.com/guides/japan-esim-physical-sim-wise-card-2027-guide) · [泰国攻略](https://yunviacard.com/guides/thailand-esim-tourist-sim-wise-card-2027-guide) · [新马攻略](https://yunviacard.com/guides/singapore-malaysia-esim-sim-card-payment-2027-guide) · [英欧 42 国攻略](https://yunviacard.com/guides/uk-europe-30-countries-esim-wise-card-2027-guide)
2. **海外刷卡机 / ATM 拒 DCC 红框图（永远选当地货币，立省 6%–13%）**
   - ![海外 POS 机拒 DCC 红框图](./assets/diagrams/wise-ui-pos-reject-dcc-zh.svg)
   - 直达攻略：[2027 出境旅游消费卡实测](https://yunviacard.com/guides/wise-personal-vs-credit-card-overseas-travel-2027) · [Wise 个人多币种卡详情](https://yunviacard.com/cards/wise-personal)
3. **英国 giffgaff 国内纯充 £10 激活 + 关死 20p/MB（£204.80/GB）漫游流量与 150 天保号**
   - ![giffgaff 红框实操 1](./assets/diagrams/giffgaff-ui-step1-activate-credit-zh.svg)
   - ![giffgaff 红框实操 2](./assets/diagrams/giffgaff-ui-step2-ios-disable-data-zh.svg)
   - 直达攻略：[2027 英国 giffgaff 实体卡全图解](https://yunviacard.com/guides/giffgaff-uk-sim-china-activation-keep-alive-guide)
4. **美区 Apple ID 官方改区 3 前置 + 俄勒冈 OR（97204）0% 州税账单照抄**
   - ![美区 Apple ID 俄勒冈免税州红框图](./assets/diagrams/apple-id-ui-tax-free-billing-zh.svg)
   - 直达工具与攻略：[2027 美区 Apple ID 免税州全图解](https://yunviacard.com/guides/us-apple-id-tax-free-address-2027-guide) · [免费免税州地址生成器](https://yunviacard.com/tools/address-generator)

> **Chrome 零权限扩展（`v1.0.0`）直接下载**：前往 [GitHub Releases](https://github.com/shensi8312/ai-cloud-billing-decline-reference/releases) 下载 `yunviacard-checkout-helper-v1.0.0.zip` 与 SHA-256 校验文件。
