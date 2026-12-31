# checkout-billing-guard

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-shensi8312-ai-cloud-billing-decline-reference-492ae1b3/badge.svg)](https://www.tensorblock.co/mcp/servers/github-shensi8312-ai-cloud-billing-decline-reference-492ae1b3)

Zero-dependency TypeScript toolkit for SaaS & cross-border checkout pre-flight validation, built and maintained by [YunviaCard](https://yunviacard.com/en/).

## Features

- **Card IIN/BIN Prefix Trie (`BinPrefixTrie`)**: 6-digit and 8-digit ISO/IEC 7812 longest-prefix lookup with built-in **PAN safety guard** (rejects 12+ digit card numbers by default).
- **Luhn Mod-10 & Network Detection**: Supports Visa, Mastercard (including `2221–2720` 2-series), Amex, Discover, JCB, and UnionPay.
- **Bank Rail Validators**: ISO 13616 **IBAN Mod-97**, 9-digit **US ABA Routing** (`3-7-1` checksum), and ISO 9362 **SWIFT/BIC** parser.
- **Gateway Decline Retry State Machine**: Classifies Stripe & ISO 8583 decline codes (`prepaid_not_accepted`, `do_not_honor`, `authentication_required`, `incorrect_zip`, `insufficient_funds`) into `stop_switch`, `action_required`, or `retry_backoff` to avoid 24h velocity lockouts.
- **US 0% Sales-Tax State ZIP Validator**: Verifies 5-digit USPS ranges for `OR`, `DE`, `MT`, `NH` (catching stripped leading zeros), and `AK`.
- **Stateless Cloudflare Edge Coherence Scorer**: Compares `CF-IPCountry` / `CF-Ray` against browser IANA timezone & `navigator.webdriver` with zero PII storage.

## Install

```bash
npm install checkout-billing-guard
```

## Quick Example

```ts
import {
  BinPrefixTrie,
  classifyDeclineCode,
  validateIban,
  validateUsTaxFreeZip,
} from "checkout-billing-guard";

const trie = new BinPrefixTrie();
console.log(trie.lookup("531993"));
// => { prefix: "531993", network: "mastercard", matched: { ... } }

console.log(classifyDeclineCode("prepaid_not_accepted"));
// => { code: "prepaid_not_accepted", policy: "stop_switch", maxSafeRetries: 0, ... }

console.log(validateIban("GB29 NWBK 6016 1331 9268 19").valid); // true
console.log(validateUsTaxFreeZip("OR", "97205").valid); // true
```

## AI Agent FinOps MCP Server (`yunviacard-finops-mcp`)

Run the zero-dependency **Model Context Protocol (MCP)** server locally over stdio, or connect directly to YunviaCard's stateless read-only Streamable HTTP endpoint (`https://yunviacard.com/api/v1/mcp`):

- **`diagnose_payment_decline`** — Parse Stripe / ISO 8583 / OpenAI / AWS / Meta Ads errors into safe retry policies and agent circuit-breaker JSON (blocks raw PANs and API keys).
- **`calculate_agent_spend_cap`** — Estimate monthly LLM token spend across Claude, GPT-4.1, o3, Gemini 2.5, and DeepSeek with recommended per-card hard monthly caps and 0% FX savings.
- **`check_bin_merchant_fit`** — Lookup 6–8 digit BINs (strictly rejects >8 digits) and verify AI/cloud/ads merchant compatibility.
- **`validate_payout_rail`** — Validate ISO 13616 IBAN (Mod-97), 9-digit US ABA routing numbers, and ISO 9362 SWIFT/BIC codes.
- **`route_fx_card_policy`** — Match entity type, country, and monthly USD spend to a compliant corporate/personal virtual card route.

### Claude Desktop / Cursor (`mcp.json`)

```json
{
  "mcpServers": {
    "yunviacard-finops": {
      "url": "https://yunviacard.com/api/v1/mcp"
    }
  }
}
```

Or run locally via stdio:

```json
{
  "mcpServers": {
    "yunviacard-finops": {
      "command": "npx",
      "args": ["-y", "-p", "checkout-billing-guard", "yunviacard-finops-mcp"]
    }
  }
}
```

## Live Free Web Tools (Zero Login, Browser-Local)

- [AI Agent FinOps MCP Server & Live Playground](https://yunviacard.com/en/mcp)
- [6/8-Digit BIN Lookup](https://yunviacard.com/en/tools/bin-lookup)
- [Stripe & AI Card Decline Code Decoder & Raw-Log Copilot](https://yunviacard.com/en/tools/decline-decoder)
- [IBAN, SWIFT/BIC & US ABA Validator](https://yunviacard.com/en/tools/iban-swift-validator)
- [US 0% Sales-Tax Billing Address Format Tool](https://yunviacard.com/en/tools/address-generator)
- [Stateless Payment Environment Checker](https://yunviacard.com/en/tools/payment-env-check)

## License

MIT
