# Chrome Web Store Submission Pack — YunviaCard Checkout Helper

## Package Artifact
- Run `npm run package:extension` from the repo root to build and validate `dist-extension/yunviacard-checkout-helper-v1.0.0.zip` (plus `.sha256`).
- Zero Chrome permissions (`"permissions": []`), zero remote code, zero background service worker, zero tracking — designed for fast Chrome Web Store approval.

## Store Listing Fields (Copy-Ready)

- **Name (English)**: `YunviaCard Checkout Helper — US Tax-Free ZIP, BIN & Decline Fix`
- **Short Description (<=132 chars)**: `Offline, zero-permission utility for US 0% tax ZIP formats (OR/DE/MT/NH/AK), local 6/8-digit BIN lookup, and Stripe/AI decline fixes.`
- **Category**: `Productivity` (or `Developer Tools`)
- **Language**: `English` + `Chinese (Simplified)`
- **Official Homepage URL**: `https://yunviacard.com/en/tools/address-generator`
- **Support URL**: `https://yunviacard.com/en/setup`
- **Privacy Policy URL**: `https://yunviacard.com/en/setup`

## Detailed Description (English + Bilingual Keywords)

YunviaCard Checkout Helper is a lightweight, 100% offline, zero-permission Chrome extension for developers, SaaS buyers, and international shoppers debugging cross-border online checkout flows:

1. **US 0% Sales-Tax State ZIP Format Reference (OR, DE, MT, NH, AK)**
   - Instantly inspect USPS-consistent street, city, state, and 5-digit ZIP formats for Oregon, Delaware, Montana, New Hampshire, and Alaska with one-click copy.
   - Built for AVS format checks and checkout QA testing (strictly not for falsifying KYC or bank residency).

2. **100% Local 6/8-Digit Card BIN Lookup (Safety Guard Included)**
   - Identifies Visa, Mastercard (including 2221–2720 2-series), Amex, Discover, JCB, UnionPay, and common fintech/virtual BIN classifications entirely inside your browser.
   - Automatic PAN safety guard blocks accidental input of 12+ digit full card numbers.

3. **Instant Stripe / OpenAI / Claude / Cloud Decline Code Decoder**
   - Look up exact error text (`prepaid_not_accepted`, `card_not_supported`, `do_not_honor`, `authentication_required` / 3DS2, `incorrect_zip`, `insufficient_funds`, `fraudulent` velocity locks) to see whether retrying is safe or risks a 24h checkout lockout.

**Privacy Guarantee**
- Requests **ZERO** Chrome permissions (`"permissions": []`).
- Makes **ZERO** external API requests or telemetry pings.
- Works completely offline; external links open only when you explicitly click them.

## Chrome Web Store Privacy Tab Justification
- **Single Purpose**: Provide an offline popup reference utility for US tax-free ZIP formatting, local 6–8 digit BIN classification, and payment gateway decline code lookup.
- **Data Usage Certification**: Check **"I do not collect or use user data"**.
- **Remote Code**: Check **"No, I am not using remote code"**.
