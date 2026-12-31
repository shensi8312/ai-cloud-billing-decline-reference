# AI, Cloud & Cross-Border Billing Reference (2026)

> **[中文文档 / Chinese FinOps & SIM Guide (README.zh-CN.md)](./README.zh-CN.md)** · **[YunviaCard Interactive Hub](https://yunviacard.com/)**

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-shensi8312-ai-cloud-billing-decline-reference-492ae1b3/badge.svg)](https://www.tensorblock.co/mcp/servers/github-shensi8312-ai-cloud-billing-decline-reference-492ae1b3)

Open-source, machine-readable reference datasets and FinOps troubleshooting checklists for developers, SaaS founders, and cross-border teams dealing with:
- **Stripe / ISO 8583 card declines** (`prepaid_not_accepted`, `do_not_honor`, `risk_payment_hold`)
- **OpenAI API / Claude / Cursor / AWS / GCP / Meta Ads BIN & AVS rules**
- **US 5 zero-sales-tax states ZIP formatting** (`OR`, `DE`, `MT`, `NH` leading-zero caveat, `AK`)
- **Corporate multi-currency virtual card comparison** (Airwallex HK/SG/AU vs Wise Business vs Revolut Business vs Payoneer)
- **2026 overseas carrier SIM / eSIM activation & keep-alive rules** (giffgaff UK, 3HK, ClubSIM, Ultra Mobile PayGo, Tello US)

Maintained by **[YunviaCard](https://yunviacard.com/)** — an independent bilingual (EN/ZH) payment utility, carrier eSIM directory, and global corporate/virtual card comparison hub.

> **NEW — Live AI Agent FinOps MCP Server (Zero Login, Read-Only, PAN/Key Guard):**
> - **Hosted Streamable HTTP JSON-RPC 2.0 Endpoint:** `https://yunviacard.com/api/v1/mcp` ([Live Browser Playground & IDE Configs](https://yunviacard.com/en/mcp) · [中文调试台](https://yunviacard.com/mcp))
> - **Local Zero-Dependency Stdio CLI:** `npx -y -p checkout-billing-guard yunviacard-finops-mcp` (5 tools: `diagnose_payment_decline`, `calculate_agent_spend_cap`, `check_bin_merchant_fit`, `validate_payout_rail`, `route_fx_card_policy`)
> - **Browser-Local Raw Error Log Copilot:** [Paste Stripe / OpenAI / AWS / Meta Error Logs → Auto-Redacts PANs & API Keys → Agent Circuit-Breaker JSON](https://yunviacard.com/en/tools/decline-decoder)

> **Interactive No-Signup Web Utilities (Free):**
> - [2027 Outbound Travel eSIM & Physical SIM Finder (8 Destinations: JP / HK / SG-MY / UK-EU / KR / TW / TH / US, China Dual-SIM vs eSIM Check)](https://yunviacard.com/en/tools/travel-esim-finder) ([中文版](https://yunviacard.com/tools/travel-esim-finder))
> - [2027 AI & US App Subscription Savings Calculator (Wise Personal vs Roogoo + OKX L2 vs Gift Cards & Resellers)](https://yunviacard.com/en/tools/subscription-savings-calculator) ([中文版](https://yunviacard.com/tools/subscription-savings-calculator))
> - [IBAN Mod-97, SWIFT/BIC & US ABA Routing Validator (HK/SG/US/UK/EU Bank Directory)](https://yunviacard.com/en/tools/iban-swift-validator) ([中文版](https://yunviacard.com/tools/iban-swift-validator))
> - [Stripe & PayPal Cross-Border Payout Fee Calculator (Forward & Reverse vs Wise / Airwallex)](https://yunviacard.com/en/tools/stripe-fee-calculator) ([中文版](https://yunviacard.com/tools/stripe-fee-calculator))
> - [Pre-Checkout IP, Timezone & Stripe Radar Risk Checker (Stateless)](https://yunviacard.com/en/tools/payment-env-check) ([中文版](https://yunviacard.com/tools/payment-env-check))
> - [LLM API Monthly Cost & Virtual Card Hard-Cap Calculator (Claude / GPT / o3 / Gemini / DeepSeek)](https://yunviacard.com/en/tools/ai-cost-calculator) ([中文版](https://yunviacard.com/tools/ai-cost-calculator))
> - [4-Step Overseas Setup Wizard (SIM → Card → Top-up → 3DS)](https://yunviacard.com/en/setup) ([中文版](https://yunviacard.com/setup))
> - [3-Card Side-by-Side Visual Comparator & Grade A–D Ratings](https://yunviacard.com/en/tools/compare) ([中文版](https://yunviacard.com/tools/compare))
> - [Card Decline Code Decoder & Issuer Ticket Scripts](https://yunviacard.com/en/tools/decline-decoder) ([中文版](https://yunviacard.com/tools/decline-decoder))
> - [16-Merchant AI / Cloud / Ads BIN & AVS/3DS Matrix](https://yunviacard.com/en/tools/merchant-checker) ([中文版](https://yunviacard.com/tools/merchant-checker))
> - [10-Second Primary + Backup Card Stack Finder](https://yunviacard.com/en/tools/card-finder) ([中文版](https://yunviacard.com/tools/card-finder))
> - [Virtual Card Year-1 Real Cost Calculator](https://yunviacard.com/en/tools/fee-calculator) ([中文版](https://yunviacard.com/tools/fee-calculator))
> - [Stablecoin Multi-Chain Top-up Reverse Calculator](https://yunviacard.com/en/tools/crypto-topup-calculator) ([中文版](https://yunviacard.com/tools/crypto-topup-calculator))
> - [Privacy-First 6-Digit BIN & AVS/3DS Lookup](https://yunviacard.com/en/tools/bin-lookup) ([中文版](https://yunviacard.com/tools/bin-lookup))
> - [US 5 Tax-Free States Billing Address Format Reference & 1-Click Presets](https://yunviacard.com/en/tools/address-generator) ([中文版](https://yunviacard.com/tools/address-generator))
> - [Overseas Carrier SIM / eSIM 30-Second Picker & Phone Model eSIM Compatibility Checker](https://yunviacard.com/en/esim) ([中文版](https://yunviacard.com/esim))

---

## Open-Source Developer Assets (MIT)

### 1. `checkout-billing-guard` — Zero-Dependency TypeScript Package ([`packages/checkout-billing-guard/`](./packages/checkout-billing-guard/))

- **Exports**: `BinPrefixTrie` (6/8-digit ISO/IEC 7812 longest-prefix lookup + 12+ digit PAN safety guard), `isValidLuhn`, `detectCardNetwork` (incl. Mastercard `2221–2720`), `validateIban` (ISO 13616 Mod-97), `validateUsAbaRouting`, `validateSwiftBic` (ISO 9362), `classifyDeclineCode`, `computeRetryBackoffMs`, `validateUsTaxFreeZip` (`OR`/`DE`/`MT`/`NH`/`AK`), `readCloudflareEdgeSignals`, and `scoreCheckoutEnvironment`.
- **Zero runtime dependencies**, native ESM + TypeScript `.d.ts` declarations, Node `>=20`.
- Full API docs: [`packages/checkout-billing-guard/README.md`](./packages/checkout-billing-guard/README.md) · Interactive web tools: [BIN Lookup](https://yunviacard.com/en/tools/bin-lookup) · [Decline Decoder](https://yunviacard.com/en/tools/decline-decoder) · [IBAN/SWIFT Validator](https://yunviacard.com/en/tools/iban-swift-validator).

### 2. YunviaCard Checkout Helper — Zero-Permission MV3 Chrome Extension ([`extensions/yunviacard-checkout-helper/`](./extensions/yunviacard-checkout-helper/))

- **100% offline, zero Chrome permissions (`"permissions": []`)**, zero network calls, zero tracking, bilingual EN/ZH popup UI.
- Includes one-click US 0% sales-tax ZIP format presets (`OR`/`DE`/`MT`/`NH`/`AK`, highlighting NH leading-zero `03101`), local 6/8-digit BIN lookup (blocking 12+ digit full PANs), and instant Stripe/AI decline-code verdicts.
- Load unpacked in Chrome via `chrome://extensions` → **Developer mode** → **Load unpacked** → select [`extensions/yunviacard-checkout-helper`](./extensions/yunviacard-checkout-helper/).

---

## Included Open Datasets (`/data`)

| File | Records | Description |
| --- | --- | --- |
| [`data/decline-codes.json`](./data/decline-codes.json) | 16 | Stripe, ISO 8583 (`05`, `51`, `54`, `57`, `65`, `91`), OpenAI/Claude, and Meta/Google Ads decline codes with interception layer, anti-ban retry verdicts, fix checklists, and copy-ready issuer support scripts. |
| [`data/merchant-matrix.json`](./data/merchant-matrix.json) | 16 | Payment gateways, prepaid BIN tolerance (`blocked` / `strict` / `moderate`), AVS & 3DS 2.0 strictness, and verification holds across OpenAI API, ChatGPT Plus, Claude, Cursor, GitHub Copilot, Midjourney, AWS, GCP, Cloudflare, Vercel, Meta Ads, Google Ads, TikTok Ads, Apple, and Shopify. |
| [`data/stablecoin-networks.json`](./data/stablecoin-networks.json) | 7 | Indicative withdrawal fees and settlement speed across Base, Arbitrum One, Polygon PoS, BSC (BEP20), Solana, TRON (TRC20), and Ethereum (ERC20). |
| [`data/us-tax-free-states-zip-reference.json`](./data/us-tax-free-states-zip-reference.json) | 5 | Reference matrix of the 5 US zero-sales-tax states (`OR`, `DE`, `MT`, `NH`, `AK`), ZIP prefix ranges, leading-zero AVS pitfalls (`03101`), and SaaS checkout notes. |
| [`data/corporate-card-fx-comparison-2026.json`](./data/corporate-card-fx-comparison-2026.json) | 4 | Grade-A regulated corporate virtual card comparison covering Airwallex (HK/SG/AU/UK/US), Wise Business, Revolut Business, and Payoneer across licenses, FX spreads, and multi-card controls. |
| [`data/overseas-sim-2026-matrix.json`](./data/overseas-sim-2026-matrix.json) | 6 | 2026 carrier SMS SIM/eSIM & business VoIP comparison covering giffgaff UK, 3HK DIY, ClubSIM HK, Ultra Mobile PayGo US, Tello US, and Quo. |
| [`data/travel-esim-destinations-2027.json`](./data/travel-esim-destinations-2027.json) | 8 | 2027 outbound travel eSIM & physical SIM destination matrix (Japan, HK/Macau, SG/MY, UK/Europe 40+, Korea, Taiwan, Thailand, US) with native carriers, China dual-SIM phone rules, real-name requirements, and zero-FX payment tips. |

---

## Quick Reference 1: Corporate Virtual Cards (HK / SG / AU / Global)

| Provider | Grade | Key Licenses | USD Same-Currency FX | Multi-Card Ad/SaaS Controls | Deep-Dive Guide |
| --- | --- | --- | --- | --- | --- |
| **Airwallex** | **A** | HK MSO, SG MAS MPI, AU ASIC AFSL, UK FCA, EU DNB | **0%** | Unlimited virtual Visa cards + hard caps + Xero sync | [HK/SG Guide](https://yunviacard.com/en/guides/airwallex-hk-sg-corporate-card-guide) · [AU Guide](https://yunviacard.com/en/guides/airwallex-au-global-corporate-card-guide) |
| **Wise Business** | **A** | UK FCA, SG MAS MPI, AU ASIC, US FinCEN | **0%** | Business/team cards + transparent mid-market payouts | [KYB & Payout Guide](https://yunviacard.com/en/guides/wise-business-account-opening-kyb-payout-guide) · [Airwallex vs Wise](https://yunviacard.com/en/guides/airwallex-vs-wise-business) |
| **Revolut Business** | **A** | ECB Bank (EEA), UK FCA, SG MAS, AU ASIC | **0%** | Strong UK/EEA/AU team spend & subscription controls | [Airwallex vs Revolut](https://yunviacard.com/en/guides/airwallex-vs-revolut-business-2026) · [Wise vs Revolut](https://yunviacard.com/en/guides/wise-business-vs-revolut-business-2026) |
| **Payoneer** | **A** | US MTL, Ireland CBI, HK MSO, SG MAS | **0%** | Commercial Mastercard for cross-border marketplace sellers | [Ads Multi-Card Guide](https://yunviacard.com/en/guides/meta-google-tiktok-ads-multi-card-guide) |

---

## Quick Reference 2: US 5 Zero-Sales-Tax States & AVS ZIP Pitfalls

| State | Code | State / Local Tax | ZIP Prefix Range | AVS Formatting Note |
| --- | --- | --- | --- | --- |
| Oregon | `OR` | `0%` / `0%` | `97001-97920` | Safest all-around digital billing reference (e.g., Portland `97209`). |
| Delaware | `DE` | `0%` / `0%` | `19701-19980` | Standard for US corporate entities (Wilmington `19801`). |
| Montana | `MT` | `0%` / `0%` | `59001-59937` | No general state sales tax (Billings `59101`). |
| New Hampshire | `NH` | `0%` / `0%` | `03031-03897` | **Watch leading `0`!** Preserving `03101` (not `3101`) prevents `incorrect_zip` AVS rejections. |
| Alaska | `AK` | `0%` state | `99501-99950` | Select municipalities tax locally; Anchorage (`99501`) is `0%`. |

Full walkthrough: [US Tax-Free States Billing Address Guide (EN)](https://yunviacard.com/en/guides/us-tax-free-states-billing-address) · [中文版](https://yunviacard.com/guides/us-tax-free-states-billing-address)

---

## Quick Reference 3: High-Frequency Decline Codes

| Code / Error | Layer | Safe to Retry? | Primary Cause |
| --- | --- | --- | --- |
| `prepaid_not_accepted` | Merchant Policy | **STOP — Switch BIN** | OpenAI API, Anthropic API, GCP & Google Ads explicitly block retail Prepaid BINs. Use a Commercial/Debit/Credit BIN. |
| `do_not_honor` (`ISO 05`) | Card Issuer | **Pause — Ask Issuer** | Issuer refused authorization (cross-border CNP disabled, MCC rule, or missing USD 5 auth buffer). |
| `risk_payment_hold` | Ad Platform | **Fix Buffer First** | Meta/TikTok dynamic threshold (`$2 -> $25 -> $75 -> $250 -> $750+`) exceeded card limit; avoid rapid card swapping. |
| `insufficient_funds` (`ISO 51`) | Card Issuer | **Top Up Buffer** | Exact headline balance fails once USD 1–5 auth hold, sales tax, or 1–3% FX buffer applies. |
| `incorrect_zip` / AVS | Gateway | **Align ZIP/Street** | Checkout street number or 5-digit ZIP (watch leading zeros like NH `03101`) differs from issuer billing record. |
| `authentication_required` | Issuer / 3DS | **Enable Push/OTP** | 3DS 2.0 modal blocked by browser extension or legacy virtual BIN lacks interactive 3DS support. |
| `fraudulent` | Stripe Radar | **STOP — Cool Down 24h** | Datacenter/shared proxy IP + abused shared BIN + rapid failed attempts. |
| `card_velocity_exceeded` (`ISO 65`) | Gateway / Issuer | **Wait 24 Hours** | 3–5+ rapid checkout attempts triggered automatic 24h rate-limit lock. |

---

## 4-Layer AI Agent & Cloud Billing Circuit Breaker

Coding agents (Cursor, Claude Code, custom scripts) and auto-recharging APIs can burn hundreds of dollars in minutes during retry loops. Meanwhile, replacing a compromised bank card often fails to stop recurring SaaS charges because **Visa Account Updater (VAU)** and **Mastercard Automatic Billing Updater (ABU)** push your new card number to existing merchants automatically.

1. **Vendor Hard Cap:** Disable uncapped auto-recharge and set monthly hard usage limits inside OpenAI / Anthropic / Cursor / Cloud consoles.
2. **Per-Vendor Virtual Sub-Card:** Assign one dedicated virtual card per vendor so a leaked API key or billing spike cannot impact other production workloads.
3. **Issuer-Level Hard Spend Cap:** Enforce a strict monthly cap on each experimental/AI card at the card authorization layer.
4. **Destroy Sub-Card Instead of Reissuing Main Card:** Permanently closing a dedicated single-vendor virtual sub-card defeats Automatic Account Updater cleanly.

Full deep-dive playbooks:
- [Why Global Teams Need a Corporate Virtual Card (2027): 6 Risks of Personal Cards, Cost Math & Who Actually Needs One (EN)](https://yunviacard.com/en/guides/why-need-corporate-virtual-card-who-needs-it-2027) · [中文版](https://yunviacard.com/guides/why-need-corporate-virtual-card-who-needs-it-2027)
- [How to Pay for ChatGPT Plus, Claude Pro & OpenAI API Without a US Card (2027 3-Way Pocket Router) (EN)](https://yunviacard.com/en/guides/how-to-pay-chatgpt-plus-claude-cursor-2027-guide) · [中文版](https://yunviacard.com/guides/how-to-pay-chatgpt-plus-claude-cursor-2027-guide)
- [2027 Japan Travel eSIM & Physical SIM + Zero-FX Card Guide (Docomo/SoftBank, China iPhone Guide & Rejecting DCC) (EN)](https://yunviacard.com/en/guides/japan-esim-physical-sim-wise-card-2027-guide) · [中文版](https://yunviacard.com/guides/japan-esim-physical-sim-wise-card-2027-guide)
- [2027 Singapore & Malaysia Travel eSIM/SIM + SimplyGo & Grab Zero-FX Payment Guide (EN)](https://yunviacard.com/en/guides/singapore-malaysia-esim-sim-card-payment-2027-guide) · [中文版](https://yunviacard.com/guides/singapore-malaysia-esim-sim-card-payment-2027-guide)
- [2027 UK & Europe 30+ Countries Multi-Region eSIM + EUR/GBP/CHF Zero-FX Card Guide (EN)](https://yunviacard.com/en/guides/uk-europe-30-countries-esim-wise-card-2027-guide) · [中文版](https://yunviacard.com/guides/uk-europe-30-countries-esim-wise-card-2027-guide)
- [2027 South Korea & Taiwan Travel SIM/eSIM Real-Name, T-money & Cashless Payment Guide (EN)](https://yunviacard.com/en/guides/korea-taiwan-travel-sim-esim-realname-2027-guide) · [中文版](https://yunviacard.com/guides/korea-taiwan-travel-sim-esim-realname-2027-guide)
- [2027 US Apple ID Tax-Free Billing Address & Setup Guide (OR/DE 0% Tax, Zero-Ban Rules) (EN)](https://yunviacard.com/en/guides/us-apple-id-tax-free-address-2027-guide) · [中文版](https://yunviacard.com/guides/us-apple-id-tax-free-address-2027-guide)
- [2027 Cheapest Way to Pay for ChatGPT Plus, Claude Pro & Cursor (5-Channel Math) (EN)](https://yunviacard.com/en/guides/chatgpt-claude-subscription-cheapest-payment-2027) · [中文版](https://yunviacard.com/guides/chatgpt-claude-subscription-cheapest-payment-2027)
- [2027 Wise Personal Card vs Domestic Credit Cards for Overseas Travel & Study Abroad (EN)](https://yunviacard.com/en/guides/wise-personal-vs-credit-card-overseas-travel-2027) · [中文版](https://yunviacard.com/guides/wise-personal-vs-credit-card-overseas-travel-2027)
- [Wise Business Account Setup Guide (2026): SG / HK / US LLC KYB Approval, Local Bank Details & Mid-Market Payouts (EN)](https://yunviacard.com/en/guides/wise-business-account-opening-kyb-payout-guide) · [中文版](https://yunviacard.com/guides/wise-business-account-opening-kyb-payout-guide)
- [Airwallex vs Revolut Business (2026): HK/SG/UK/EU FX, Wire & Corporate Cards (EN)](https://yunviacard.com/en/guides/airwallex-vs-revolut-business-2026) · [中文版](https://yunviacard.com/guides/airwallex-vs-revolut-business-2026)
- [Wise Business vs Revolut Business (2026): Payouts, Multi-Currency IBANs & Team Cards (EN)](https://yunviacard.com/en/guides/wise-business-vs-revolut-business-2026) · [中文版](https://yunviacard.com/guides/wise-business-vs-revolut-business-2026)
- [RedotPay vs Bitget Card (2026): Fees, Settlement Currency & Pass Rates (EN)](https://yunviacard.com/en/guides/redotpay-vs-bitget-card-2026) · [中文版](https://yunviacard.com/guides/redotpay-vs-bitget-card-2026)
- [DeCard vs RedotPay vs Roogoo (2026): Retail Virtual Card Risk & Cost Matrix (EN)](https://yunviacard.com/en/guides/decard-vs-redotpay-vs-roogoo-2026) · [中文版](https://yunviacard.com/guides/decard-vs-redotpay-vs-roogoo-2026)
- [AI Agent & Cloud Billing Circuit Breakers (EN)](https://yunviacard.com/en/guides/ai-agent-billing-circuit-breaker-virtual-cards) · [中文版](https://yunviacard.com/guides/ai-agent-billing-circuit-breaker-virtual-cards)
- [Meta & Google Ads Phantom Declines & Card Statement Appeals (EN)](https://yunviacard.com/en/guides/meta-google-ads-phantom-declines-and-statements) · [中文版](https://yunviacard.com/guides/meta-google-ads-phantom-declines-and-statements)
- [4 Safe Alternatives After Unlicensed VCC Shutdowns (EN)](https://yunviacard.com/en/guides/wildcard-shutdown-safe-alternatives-2026) · [中文版](https://yunviacard.com/guides/wildcard-shutdown-safe-alternatives-2026)
- [2026 Overseas SIM Activation & Keep-Alive Guides (giffgaff / 3HK / Ultra PayGo)](https://yunviacard.com/en/esim) · [中文版](https://yunviacard.com/esim)

---

## Compliance Notice

This repository contains educational payment-operations reference data only. Never submit synthetic or generated addresses as regulated KYC Proof of Address (POA), and always follow the terms of service and jurisdiction rules of your card issuer and payment providers.

## 2027 Exact Card-Decline Error Playbooks & 12-Country Global Travel eSIM Matrix

- **Exact AI & Cloud Decline Fix Guides (10 playbooks)**: [card_not_supported](https://yunviacard.com/en/guides/fix-your-card-does-not-support-this-type-of-purchase-chatgpt-2027) · [prepaid_not_accepted](https://yunviacard.com/en/guides/fix-prepaid-not-accepted-openai-api-aws-gcp-2027) · [do_not_honor (05)](https://yunviacard.com/en/guides/fix-stripe-do-not-honor-05-card-declined-2027) · [generic_decline](https://yunviacard.com/en/guides/fix-your-card-was-declined-chatgpt-plus-2027) · [authentication_required (3DS)](https://yunviacard.com/en/guides/fix-we-are-unable-to-authenticate-payment-method-claude-2027) · [incorrect_zip (AVS)](https://yunviacard.com/en/guides/fix-incorrect-zip-avs-mismatch-stripe-apple-id-2027) · [insufficient_funds (51)](https://yunviacard.com/en/guides/fix-insufficient-funds-51-auth-hold-buffer-2027) · [fraudulent / velocity](https://yunviacard.com/en/guides/fix-stripe-fraudulent-high-risk-velocity-lock-2027) · [Cursor / Copilot](https://yunviacard.com/en/guides/fix-cursor-pro-github-copilot-card-declined-2027) · [Cloud $1 Verify Fail](https://yunviacard.com/en/guides/fix-aws-gcp-oracle-cloud-card-verification-failed-2027)
- **12 Additional Outbound Travel eSIM Country Guides (2027)**: [Thailand](https://yunviacard.com/en/guides/thailand-esim-tourist-sim-wise-card-2027-guide) · [USA](https://yunviacard.com/en/guides/usa-esim-travel-sim-wise-card-2027-guide) · [Hong Kong & Macau](https://yunviacard.com/en/guides/hong-kong-macau-travel-esim-sim-card-2027-guide) · [Australia](https://yunviacard.com/en/guides/australia-esim-travel-sim-wise-card-2027-guide) · [Canada](https://yunviacard.com/en/guides/canada-esim-travel-sim-wise-card-2027-guide) · [France & Paris](https://yunviacard.com/en/guides/france-paris-esim-travel-sim-wise-card-2027-guide) · [Germany](https://yunviacard.com/en/guides/germany-esim-travel-sim-wise-card-2027-guide) · [Italy](https://yunviacard.com/en/guides/italy-esim-travel-sim-wise-card-2027-guide) · [Switzerland](https://yunviacard.com/en/guides/switzerland-esim-non-eu-roaming-2027-guide) · [Vietnam](https://yunviacard.com/en/guides/vietnam-esim-travel-sim-wise-card-2027-guide) · [Bali & Indonesia](https://yunviacard.com/en/guides/bali-indonesia-esim-imei-registration-2027-guide) · [Dubai & UAE](https://yunviacard.com/en/guides/dubai-uae-esim-travel-sim-wise-card-2027-guide)
- **Structured JSON datasets**: `data/exact-decline-error-playbooks-2027.json`, `data/global-travel-esim-2027-expansion.json` & `data/verified-ui-checklists-2027.json`

---

## 2027 Fact-Verified Red-Box UI Walkthroughs (Official Docs Checked)

Every UI toggle, button label, and roaming fee below is verified against official documentation (`giffgaff.com`, `support.apple.com`, `airalo.com`, `wise.com`) — zero fabricated menus:

1. **Travel eSIM iPhone Pre-Flight Install & 3 Landing Anti-Roaming Switches (`Allow Cellular Data Switching: OFF`)**
   - ![Travel eSIM iOS Red-Box Walkthrough](./assets/diagrams/travel-esim-ui-ios-install-switch-en.svg)
   - Live interactive finder & 16 country guides: [Travel eSIM Finder](https://yunviacard.com/en/tools/travel-esim-finder) · [Japan](https://yunviacard.com/en/guides/japan-esim-physical-sim-wise-card-2027-guide) · [Thailand](https://yunviacard.com/en/guides/thailand-esim-tourist-sim-wise-card-2027-guide) · [Singapore & Malaysia](https://yunviacard.com/en/guides/singapore-malaysia-esim-sim-card-payment-2027-guide) · [UK & Europe 42 Countries](https://yunviacard.com/en/guides/uk-europe-30-countries-esim-wise-card-2027-guide)
2. **Overseas POS / ATM Reject-DCC Rule (`Continue Without Conversion` — Save 6%–13%)**
   - ![Wise POS Reject DCC Red-Box Walkthrough](./assets/diagrams/wise-ui-pos-reject-dcc-en.svg)
   - Full guide & Wise card profile: [2027 Overseas Travel Card Showdown](https://yunviacard.com/en/guides/wise-personal-vs-credit-card-overseas-travel-2027) · [Wise Personal Card Review](https://yunviacard.com/en/cards/wise-personal)
3. **UK giffgaff Physical SIM in China (£10 PAYG Only + Block £204.80/GB Roaming Data + 150-Day Keep-Alive)**
   - ![giffgaff Step 1 Activate Credit](./assets/diagrams/giffgaff-ui-step1-activate-credit-en.svg)
   - ![giffgaff Step 2 iOS Disable Data](./assets/diagrams/giffgaff-ui-step2-ios-disable-data-en.svg)
   - Full guide: [giffgaff UK SIM in China (2027)](https://yunviacard.com/en/guides/giffgaff-uk-sim-china-activation-keep-alive-guide)
4. **US Apple Account 0% Sales-Tax Oregon (OR 97204) Setup & 3 Official Prerequisites**
   - ![US Apple ID Oregon Tax-Free Red-Box](./assets/diagrams/apple-id-ui-tax-free-billing-en.svg)
   - Full guide & free generator: [US Apple ID Tax-Free Billing Guide](https://yunviacard.com/en/guides/us-apple-id-tax-free-address-2027-guide) · [US Tax-Free Address Generator](https://yunviacard.com/en/tools/address-generator)

> **Direct Chrome Extension Download (`v1.0.0`, Zero Permissions, Manifest V3):** Grab the verified ZIP + SHA-256 checksum from the [GitHub Releases page](https://github.com/shensi8312/ai-cloud-billing-decline-reference/releases) (`yunviacard-checkout-helper-v1.0.0.zip`).
