# AI, Cloud & Cross-Border Ads Billing Decline Reference (2026)

Open-source, machine-readable reference tables and FinOps troubleshooting checklists for developers, SaaS founders, and cross-border media buyers dealing with **Stripe / ISO card declines**, **OpenAI API / Claude / Cursor / AWS / GCP prepaid BIN blocks**, **AI Agent runaway spend circuit breakers**, and **Meta / Google Ads dynamic threshold billing**.

Maintained by **[YunviaCard](https://yunviacard.com/)** — an independent bilingual (EN/ZH) payment utility and global corporate/virtual card comparison hub.

> **Interactive No-Signup Web Utilities (Free):**
> - [Card Decline Code Decoder & Issuer Ticket Scripts](https://yunviacard.com/en/tools/decline-decoder) ([中文版](https://yunviacard.com/tools/decline-decoder))
> - [16-Merchant AI / Cloud / Ads BIN & AVS/3DS Matrix](https://yunviacard.com/en/tools/merchant-checker) ([中文版](https://yunviacard.com/tools/merchant-checker))
> - [10-Second Primary + Backup Card Stack Finder](https://yunviacard.com/en/tools/card-finder) ([中文版](https://yunviacard.com/tools/card-finder))
> - [Virtual Card Year-1 Real Cost Calculator](https://yunviacard.com/en/tools/fee-calculator) ([中文版](https://yunviacard.com/tools/fee-calculator))
> - [Stablecoin Multi-Chain Top-up Reverse Calculator](https://yunviacard.com/en/tools/crypto-topup-calculator) ([中文版](https://yunviacard.com/tools/crypto-topup-calculator))
> - [Privacy-First 6-Digit BIN & AVS/3DS Lookup](https://yunviacard.com/en/tools/bin-lookup) ([中文版](https://yunviacard.com/tools/bin-lookup))
> - [US 5 Tax-Free States Billing Address Format Reference](https://yunviacard.com/en/tools/address-generator) ([中文版](https://yunviacard.com/tools/address-generator))

---

## Included Open Datasets (`/data`)

| File | Records | Description |
| --- | --- | --- |
| [`data/decline-codes.json`](./data/decline-codes.json) | 16 | Stripe, ISO 8583 (`05`, `51`, `54`, `57`, `65`, `91`), OpenAI/Claude, and Meta/Google Ads decline codes with interception layer, anti-ban retry verdicts, fix checklists, and copy-ready issuer support scripts. |
| [`data/merchant-matrix.json`](./data/merchant-matrix.json) | 16 | Payment gateways, prepaid BIN tolerance (`blocked` / `strict` / `moderate`), AVS & 3DS 2.0 strictness, and verification holds across OpenAI API, ChatGPT Plus, Claude, Cursor, GitHub Copilot, Midjourney, AWS, GCP, Cloudflare, Vercel, Meta Ads, Google Ads, TikTok Ads, Apple, and Shopify. |
| [`data/stablecoin-networks.json`](./data/stablecoin-networks.json) | 7 | Indicative withdrawal fees and settlement speed across Base, Arbitrum One, Polygon PoS, BSC (BEP20), Solana, TRON (TRC20), and Ethereum (ERC20). |

---

## Quick Reference: High-Frequency Decline Codes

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
- [AI Agent & Cloud Billing Circuit Breakers (EN)](https://yunviacard.com/en/guides/ai-agent-billing-circuit-breaker-virtual-cards) · [中文版](https://yunviacard.com/guides/ai-agent-billing-circuit-breaker-virtual-cards)
- [Meta & Google Ads Phantom Declines & Card Statement Appeals (EN)](https://yunviacard.com/en/guides/meta-google-ads-phantom-declines-and-statements) · [中文版](https://yunviacard.com/guides/meta-google-ads-phantom-declines-and-statements)
- [4 Safe Alternatives After Unlicensed VCC Shutdowns (EN)](https://yunviacard.com/en/guides/wildcard-shutdown-safe-alternatives-2026) · [中文版](https://yunviacard.com/guides/wildcard-shutdown-safe-alternatives-2026)

---

## Compliance Notice

This repository contains educational payment-operations reference data only. Never submit synthetic or generated addresses as regulated KYC Proof of Address (POA), and always follow the terms of service and jurisdiction rules of your card issuer and payment providers.
