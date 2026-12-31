export type CardNetwork =
  | "visa"
  | "mastercard"
  | "amex"
  | "discover"
  | "jcb"
  | "unionpay"
  | "unknown";

export type CardFundingType = "debit" | "credit" | "prepaid" | "test";

export interface BinRecord {
  /** 6-digit or 8-digit ISO/IEC 7812 IIN/BIN prefix */
  prefix: string;
  network: CardNetwork;
  funding: CardFundingType;
  commercial: boolean;
  issuerCountry: string;
  supports3ds2: boolean;
  label: string;
}

export interface BinLookupResult {
  prefix: string;
  network: CardNetwork;
  matched: BinRecord | null;
}

export interface IbanValidationResult {
  valid: boolean;
  countryCode: string;
  expectedLength: number | null;
  normalized: string;
  reason?: string;
}

export interface AbaValidationResult {
  valid: boolean;
  normalized: string;
  reason?: string;
}

export interface SwiftValidationResult {
  valid: boolean;
  normalized: string;
  bankCode?: string;
  countryCode?: string;
  locationCode?: string;
  branchCode?: string;
  reason?: string;
}

export type DeclinePolicy = "stop_switch" | "action_required" | "retry_backoff";

export interface DeclineClassification {
  code: string;
  policy: DeclinePolicy;
  maxSafeRetries: number;
  summary: string;
}

export interface UsTaxFreeStateSpec {
  code: "OR" | "DE" | "MT" | "NH" | "AK";
  name: string;
  zipMin: number;
  zipMax: number;
  stateSalesTaxPct: 0;
  notes: string;
}

export interface EdgeEnvSignals {
  country: string;
  edgePop: string;
  cfProxyDetected: boolean;
}

export interface EnvScoreResult {
  score: number;
  signals: string[];
}

export function normalizeDigits(raw: string): string {
  return raw.replace(/\D+/g, "");
}

/** ISO/IEC 7812 Luhn Mod-10 checksum (12-19 digits). Never log raw PANs. */
export function isValidLuhn(pan: string): boolean {
  const digits = normalizeDigits(pan);
  if (digits.length < 12 || digits.length > 19) return false;

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/** Detects card network from first 1-8 digits (includes Mastercard 2221-2720). */
export function detectCardNetwork(binPrefix: string): CardNetwork {
  const d = normalizeDigits(binPrefix);
  if (!d) return "unknown";
  if (d.startsWith("4")) return "visa";
  if (/^3[47]/.test(d)) return "amex";
  if (/^62/.test(d)) return "unionpay";

  const p2 = Number(d.slice(0, 2));
  const p4 = Number(d.slice(0, 4));
  if ((p2 >= 51 && p2 <= 55) || (p4 >= 2221 && p4 <= 2720)) {
    return "mastercard";
  }
  if (p4 >= 3528 && p4 <= 3589) return "jcb";
  if (/^(6011|65|64[4-9])/.test(d)) return "discover";
  return "unknown";
}

interface TrieNode {
  children: Map<string, TrieNode>;
  record?: BinRecord;
}

export const DEFAULT_BIN_RECORDS: readonly BinRecord[] = [
  {
    prefix: "424242",
    network: "visa",
    funding: "test",
    commercial: false,
    issuerCountry: "XX",
    supports3ds2: false,
    label: "Stripe Sandbox Test Visa",
  },
  {
    prefix: "531993",
    network: "mastercard",
    funding: "debit",
    commercial: true,
    issuerCountry: "US",
    supports3ds2: true,
    label: "US Virtual / Commercial Mastercard Range",
  },
  {
    prefix: "485997",
    network: "visa",
    funding: "prepaid",
    commercial: false,
    issuerCountry: "US",
    supports3ds2: true,
    label: "US Retail Prepaid Virtual Visa Range",
  },
  {
    prefix: "416598",
    network: "visa",
    funding: "debit",
    commercial: false,
    issuerCountry: "SG",
    supports3ds2: true,
    label: "Regulated Multi-Currency Debit Visa Range",
  },
  {
    prefix: "529365",
    network: "mastercard",
    funding: "debit",
    commercial: true,
    issuerCountry: "SG",
    supports3ds2: true,
    label: "Commercial Corporate Mastercard Range",
  },
];

/** Longest-prefix Radix Trie supporting both 6-digit and 8-digit ISO/IEC 7812 BINs. */
export class BinPrefixTrie {
  private readonly root: TrieNode = { children: new Map() };

  constructor(records: readonly BinRecord[] = DEFAULT_BIN_RECORDS) {
    for (const rec of records) {
      this.insert(rec);
    }
  }

  insert(rec: BinRecord): void {
    const key = normalizeDigits(rec.prefix).slice(0, 8);
    if (key.length < 6) {
      throw new Error(
        `BIN prefix must be 6-8 digits; received "${rec.prefix}"`,
      );
    }
    let node = this.root;
    for (const ch of key) {
      let next = node.children.get(ch);
      if (!next) {
        next = { children: new Map() };
        node.children.set(ch, next);
      }
      node = next;
    }
    node.record = rec;
  }

  /**
   * Look up a 6-8 digit BIN prefix. Rejects inputs >= 12 digits by default to
   * prevent accidental full-PAN handling outside PCI-DSS scope.
   */
  lookup(
    rawInput: string,
    opts: { allowPanSlice?: boolean } = {},
  ): BinLookupResult {
    const digits = normalizeDigits(rawInput);
    if (!opts.allowPanSlice && digits.length >= 12) {
      throw new Error(
        "PAN_SAFETY_BLOCK: Pass only the first 6-8 BIN digits, not a full card number.",
      );
    }
    if (digits.length < 6) {
      throw new Error("BIN_TOO_SHORT: Provide at least 6 digits.");
    }
    const key = digits.slice(0, 8);
    let node: TrieNode | undefined = this.root;
    let best: BinRecord | null = null;
    for (const ch of key) {
      node = node.children.get(ch);
      if (!node) break;
      if (node.record) best = node.record;
    }
    return {
      prefix: key,
      network: best ? best.network : detectCardNetwork(key),
      matched: best,
    };
  }
}

const IBAN_LENGTHS: Record<string, number> = {
  AD: 24,
  AE: 23,
  AT: 20,
  BE: 16,
  BG: 22,
  CH: 21,
  CY: 28,
  CZ: 24,
  DE: 22,
  DK: 18,
  EE: 20,
  ES: 24,
  FI: 18,
  FR: 27,
  GB: 22,
  GI: 23,
  GR: 27,
  HR: 21,
  HU: 28,
  IE: 22,
  IS: 26,
  IT: 27,
  LI: 21,
  LT: 20,
  LU: 20,
  LV: 21,
  MC: 27,
  MT: 31,
  NL: 18,
  NO: 15,
  PL: 28,
  PT: 25,
  RO: 24,
  SE: 24,
  SI: 19,
  SK: 24,
};

/** Validates ISO 13616 IBAN structure and Mod-97-10 checksum. */
export function validateIban(raw: string): IbanValidationResult {
  const normalized = raw.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(normalized)) {
    return {
      valid: false,
      countryCode: normalized.slice(0, 2),
      expectedLength: null,
      normalized,
      reason: "INVALID_FORMAT",
    };
  }
  const countryCode = normalized.slice(0, 2);
  const expectedLength = IBAN_LENGTHS[countryCode] ?? null;
  if (expectedLength !== null && normalized.length !== expectedLength) {
    return {
      valid: false,
      countryCode,
      expectedLength,
      normalized,
      reason: "INVALID_LENGTH",
    };
  }
  const rearranged = normalized.slice(4) + normalized.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const code = ch.charCodeAt(0);
    const expanded = code >= 65 && code <= 90 ? String(code - 55) : ch;
    for (const digitChar of expanded) {
      remainder = (remainder * 10 + (digitChar.charCodeAt(0) - 48)) % 97;
    }
  }
  return {
    valid: remainder === 1,
    countryCode,
    expectedLength,
    normalized,
    ...(remainder === 1 ? {} : { reason: "CHECKSUM_FAILED" }),
  };
}

/** Validates 9-digit US ABA routing transit number using the standard 3-7-1 checksum. */
export function validateUsAbaRouting(raw: string): AbaValidationResult {
  const normalized = normalizeDigits(raw);
  if (normalized.length !== 9) {
    return { valid: false, normalized, reason: "MUST_BE_9_DIGITS" };
  }
  const d = [...normalized].map((c) => Number(c));
  const sum =
    3 * (d[0]! + d[3]! + d[6]!) +
    7 * (d[1]! + d[4]! + d[7]!) +
    (d[2]! + d[5]! + d[8]!);
  const valid = sum !== 0 && sum % 10 === 0;
  return {
    valid,
    normalized,
    ...(valid ? {} : { reason: "CHECKSUM_FAILED" }),
  };
}

/** Validates ISO 9362 SWIFT/BIC (8 or 11 characters). */
export function validateSwiftBic(raw: string): SwiftValidationResult {
  const normalized = raw.replace(/\s+/g, "").toUpperCase();
  const match = normalized.match(
    /^([A-Z]{4})([A-Z]{2})([A-Z0-9]{2})([A-Z0-9]{3})?$/,
  );
  if (!match) {
    return { valid: false, normalized, reason: "INVALID_SWIFT_BIC" };
  }
  return {
    valid: true,
    normalized,
    bankCode: match[1],
    countryCode: match[2],
    locationCode: match[3],
    branchCode: match[4] ?? "XXX",
  };
}

const HARD_STOP_CODES = new Set([
  "prepaid_not_accepted",
  "card_not_supported",
  "do_not_honor",
  "fraudulent",
  "stolen_card",
  "lost_card",
  "pickup_card",
  "transaction_not_allowed",
  "card_velocity_exceeded",
  "05",
  "57",
]);

const ACTION_REQUIRED_CODES = new Set([
  "authentication_required",
  "insufficient_funds",
  "incorrect_zip",
  "incorrect_cvc",
  "expired_card",
  "51",
  "54",
]);

/** Classifies Stripe / ISO 8583 decline codes to prevent velocity lockouts. */
export function classifyDeclineCode(code: string): DeclineClassification {
  const normalized = code.trim().toLowerCase();
  if (HARD_STOP_CODES.has(normalized)) {
    return {
      code: normalized,
      policy: "stop_switch",
      maxSafeRetries: 0,
      summary:
        "Hard or risk decline: halt automatic retries immediately to prevent a 24h velocity lock and prompt user to switch cards.",
    };
  }
  if (ACTION_REQUIRED_CODES.has(normalized)) {
    return {
      code: normalized,
      policy: "action_required",
      maxSafeRetries: 1,
      summary:
        "User action required (3DS2 challenge, AVS ZIP fix, or balance buffer top-up) before attempting one clean retry.",
    };
  }
  return {
    code: normalized,
    policy: "retry_backoff",
    maxSafeRetries: 2,
    summary:
      "Transient gateway/issuer decline: retry up to 2 times with exponential backoff using the same idempotency key.",
  };
}

/** Deterministic-base exponential backoff + bounded jitter for soft declines. */
export function computeRetryBackoffMs(
  attempt: number,
  baseMs = 800,
  maxMs = 10_000,
  jitterRatio = 0.2,
  randomFn: () => number = Math.random,
): number {
  const exp = Math.min(maxMs, baseMs * Math.pow(2, Math.max(0, attempt)));
  const jitter = Math.floor(exp * Math.max(0, jitterRatio) * randomFn());
  return exp + jitter;
}

export const US_TAX_FREE_STATES: readonly UsTaxFreeStateSpec[] = [
  {
    code: "OR",
    name: "Oregon",
    zipMin: 97001,
    zipMax: 97920,
    stateSalesTaxPct: 0,
    notes: "0% state and local sales tax.",
  },
  {
    code: "DE",
    name: "Delaware",
    zipMin: 19701,
    zipMax: 19980,
    stateSalesTaxPct: 0,
    notes: "0% state and local sales tax.",
  },
  {
    code: "MT",
    name: "Montana",
    zipMin: 59001,
    zipMax: 59937,
    stateSalesTaxPct: 0,
    notes: "0% state sales tax.",
  },
  {
    code: "NH",
    name: "New Hampshire",
    zipMin: 3031,
    zipMax: 3897,
    stateSalesTaxPct: 0,
    notes: "0% sales tax; preserve the leading 0 in 5-digit ZIP codes (03xxx).",
  },
  {
    code: "AK",
    name: "Alaska",
    zipMin: 99501,
    zipMax: 99950,
    stateSalesTaxPct: 0,
    notes: "0% state sales tax (certain municipalities levy local sales tax).",
  },
];

/** Verifies that a 5-digit US ZIP falls inside a known 0% sales-tax state's USPS range. */
export function validateUsTaxFreeZip(
  stateCode: string,
  zip: string,
): { valid: boolean; reason?: string } {
  const st = US_TAX_FREE_STATES.find(
    (s) => s.code === stateCode.trim().toUpperCase(),
  );
  if (!st) return { valid: false, reason: "NOT_TAX_FREE_STATE" };
  const cleanZip = zip.trim();
  if (!/^\d{5}$/.test(cleanZip)) {
    return { valid: false, reason: "ZIP_MUST_BE_5_DIGITS" };
  }
  const n = Number(cleanZip);
  if (n < st.zipMin || n > st.zipMax) {
    return { valid: false, reason: "ZIP_OUT_OF_STATE_RANGE" };
  }
  return { valid: true };
}

const COUNTRY_TZ_PREFIXES: Record<string, readonly string[]> = {
  US: ["America/", "Pacific/Honolulu"],
  CA: ["America/"],
  GB: ["Europe/London"],
  SG: ["Asia/Singapore"],
  HK: ["Asia/Hong_Kong"],
  JP: ["Asia/Tokyo"],
  AU: ["Australia/"],
  DE: ["Europe/Berlin"],
  FR: ["Europe/Paris"],
  CH: ["Europe/Zurich"],
};

/** Extracts stateless Cloudflare edge country & PoP from request headers. */
export function readCloudflareEdgeSignals(headers: {
  get(name: string): string | null;
}): EdgeEnvSignals {
  const cfRay = headers.get("cf-ray") ?? "";
  const edgePop = cfRay.includes("-")
    ? (cfRay.split("-").pop() ?? "UNKNOWN")
    : "DIRECT";
  return {
    country: (headers.get("cf-ipcountry") ?? "XX").toUpperCase(),
    edgePop,
    cfProxyDetected: Boolean(cfRay),
  };
}

/** Scores checkout session coherence purely from edge country, browser IANA timezone, and WebDriver flag. */
export function scoreCheckoutEnvironment(
  edge: EdgeEnvSignals,
  browserTimeZone: string,
  isWebdriver: boolean,
): EnvScoreResult {
  let score = 100;
  const signals: string[] = [];
  if (isWebdriver) {
    score -= 40;
    signals.push("webdriver_flag_detected");
  }
  const expected = COUNTRY_TZ_PREFIXES[edge.country];
  if (expected && !expected.some((p) => browserTimeZone.startsWith(p))) {
    score -= 30;
    signals.push(`tz_country_mismatch:${edge.country}_vs_${browserTimeZone}`);
  }
  if (edge.country === "XX" || edge.country === "T1") {
    score -= 35;
    signals.push("anonymous_or_unknown_egress");
  }
  return { score: Math.max(0, score), signals };
}

export interface RedactionResult {
  sanitized: string;
  redactedPanCount: number;
  redactedKeyCount: number;
}

const API_KEY_PATTERN =
  /\b(?:sk-(?:proj-|ant-|live-|test-)?[A-Za-z0-9_-]{12,}|(?:rk|pk)_(?:live|test)_[A-Za-z0-9]{12,})\b/g;
const BEARER_PATTERN = /\bBearer\s+[A-Za-z0-9._-]{20,}\b/g;
const PAN_CANDIDATE_PATTERN =
  /(?<![A-Za-z0-9])(?:\d[ -]?){13,19}(?![A-Za-z0-9])/g;

function looksLikeCardPan(rawCandidate: string): boolean {
  const digits = rawCandidate.replace(/[\s-]+/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  // Require either Luhn validity or standard card separator grouping with a valid IIN prefix
  const startsWithIin =
    /^(?:4|5[1-5]|2(?:22[1-9]|2[3-9]\d|[3-6]\d\d|7[01]\d|720)|3[47]|6(?:011|2|5)|35)/.test(
      digits,
    );
  if (!startsWithIin) return false;
  return isValidLuhn(digits) || /[\s-]/.test(rawCandidate);
}

/** Redacts 13–19 digit card PANs and API keys locally without leaving the runtime. */
export function redactSensitivePaymentText(raw: string): RedactionResult {
  let redactedPanCount = 0;
  let redactedKeyCount = 0;
  let text = String(raw || "");

  text = text.replace(API_KEY_PATTERN, () => {
    redactedKeyCount += 1;
    return "[REDACTED_API_KEY]";
  });
  text = text.replace(BEARER_PATTERN, () => {
    redactedKeyCount += 1;
    return "Bearer [REDACTED_TOKEN]";
  });
  text = text.replace(PAN_CANDIDATE_PATTERN, (match) => {
    if (!looksLikeCardPan(match)) return match;
    redactedPanCount += 1;
    return "[REDACTED_PAN]";
  });

  return { sanitized: text, redactedPanCount, redactedKeyCount };
}

/** Detects whether untrusted input contains a raw PAN or API secret key. */
export function detectSensitivePaymentSecret(raw: string): {
  blocked: boolean;
  reason?: "pan_detected" | "api_key_detected";
} {
  const r = redactSensitivePaymentText(raw);
  if (r.redactedPanCount > 0) {
    return { blocked: true, reason: "pan_detected" };
  }
  if (r.redactedKeyCount > 0) {
    return { blocked: true, reason: "api_key_detected" };
  }
  return { blocked: false };
}

export interface AgentCircuitBreakerPolicy {
  action:
    | "trip_breaker_switch_bin"
    | "pause_for_human_action"
    | "exponential_backoff";
  maxSafeRetries: number;
  cooldownMinutes: number;
  baseBackoffMs: number;
  switchToCommercialBin: boolean;
  recommendedCardRoute:
    | "wise-business"
    | "airwallex"
    | "wise-personal"
    | "roogoo";
}

export interface ParsedDeclineLogResult {
  detectedCode: string;
  detectedMerchant: string;
  classification: DeclineClassification;
  circuitBreakerPolicy: AgentCircuitBreakerPolicy;
  redactedPanCount: number;
  redactedKeyCount: number;
  sanitizedExcerpt: string;
}

const RAW_LOG_CODE_MATCHERS: readonly {
  code: string;
  pattern: RegExp;
}[] = [
  {
    code: "prepaid_not_accepted",
    pattern:
      /prepaid[_ -]?not[_ -]?accepted|prepaid card[s]? (?:are |is )?not (?:accepted|supported)|does not support prepaid/i,
  },
  {
    code: "risk_payment_hold",
    pattern:
      /risk[_ -]?payment|payment[_ -]?hold|unusual activity.*ads|meta.*account.*disabled.*payment/i,
  },
  {
    code: "fraudulent",
    pattern: /\bfraudulent\b|suspected fraud|radar.*block|high risk payment/i,
  },
  {
    code: "card_velocity_exceeded",
    pattern:
      /card_velocity_exceeded|velocity[_ -]?exceeded|too many (?:attempts|declines)|slow down|exceeds withdrawal frequency|\b65\b/i,
  },
  {
    code: "authentication_required",
    pattern:
      /authentication_required|3ds|three_d_secure|sca required|strong customer authentication/i,
  },
  {
    code: "incorrect_zip",
    pattern:
      /incorrect_zip|postal[_ -]?code.*(?:mismatch|invalid)|avs[_ -]?(?:mismatch|failed|check)/i,
  },
  {
    code: "incorrect_cvc",
    pattern: /incorrect_cvc|invalid_cvc|security code.*incorrect|\bN7\b/i,
  },
  {
    code: "insufficient_funds",
    pattern:
      /insufficient_funds|insufficient balance|not enough funds|exceeded your current quota|status[:\s]*402|\b51\b/i,
  },
  {
    code: "card_not_supported",
    pattern:
      /card_not_supported|not supported for this type of purchase|recurring not supported|\b57\b/i,
  },
  {
    code: "currency_not_supported",
    pattern: /currency_not_supported|unsupported currency/i,
  },
  {
    code: "expired_card",
    pattern: /expired_card|card has expired|\b54\b/i,
  },
  {
    code: "do_not_honor",
    pattern:
      /do_not_honor|do not honor|\bresponse_code["':\s]*0?5\b|\biso[:\s]*05\b/i,
  },
  {
    code: "issuer_not_available",
    pattern: /issuer_not_available|issuer.*unavailable|timeout.*issuer|\b91\b/i,
  },
  {
    code: "processing_error",
    pattern:
      /processing_error|try_again_later|gateway timeout|status[:\s]*50[234]/i,
  },
  {
    code: "generic_decline",
    pattern:
      /generic_decline|your card was declined|payment_intent_authentication_failure/i,
  },
];

const MERCHANT_MATCHERS: readonly { id: string; pattern: RegExp }[] = [
  { id: "openai", pattern: /openai|chatgpt|api\.openai\.com/i },
  { id: "anthropic", pattern: /anthropic|claude/i },
  { id: "cursor", pattern: /cursor\.sh|cursor\.com|cursor pro/i },
  { id: "aws", pattern: /\baws\b|amazon web services|bedrock/i },
  { id: "gcp", pattern: /\bgcp\b|google cloud|vertex ai/i },
  {
    id: "meta_ads",
    pattern: /meta ads|facebook ads|business\.facebook|risk payment/i,
  },
  { id: "google_ads", pattern: /google ads|adwords/i },
  { id: "apple", pattern: /apple pay|app store|itunes|icloud/i },
  {
    id: "stripe",
    pattern: /\bstripe\b|payment_intent|ch_[a-z0-9]+|pi_[a-z0-9]+/i,
  },
];

/** Extracts canonical decline code, merchant, and agent circuit-breaker policy from raw gateway/API error logs. */
export function parseRawDeclineLog(
  rawLog: string,
  merchantHint?: string,
): ParsedDeclineLogResult {
  const { sanitized, redactedPanCount, redactedKeyCount } =
    redactSensitivePaymentText(rawLog);
  const trimmed = sanitized.trim();

  // Check explicit JSON decline_code / code first
  let detectedCode = "";
  const explicitJsonCode = trimmed.match(
    /"(?:decline_code|error_code|code)"\s*:\s*"([a-z0-9_-]{2,40})"/i,
  );
  if (explicitJsonCode?.[1]) {
    const candidate = explicitJsonCode[1].toLowerCase();
    if (
      candidate !== "card_declined" &&
      candidate !== "payment_failed" &&
      candidate !== "invalid_request_error"
    ) {
      detectedCode = candidate;
    }
  }

  if (!detectedCode) {
    for (const m of RAW_LOG_CODE_MATCHERS) {
      if (m.pattern.test(trimmed)) {
        detectedCode = m.code;
        break;
      }
    }
  }
  if (!detectedCode) {
    detectedCode =
      trimmed.length <= 40 && /^[a-z0-9_-]+$/i.test(trimmed)
        ? trimmed.toLowerCase()
        : "generic_decline";
  }

  let detectedMerchant = (merchantHint || "").trim().toLowerCase();
  if (!detectedMerchant) {
    for (const m of MERCHANT_MATCHERS) {
      if (m.pattern.test(trimmed)) {
        detectedMerchant = m.id;
        break;
      }
    }
  }
  if (!detectedMerchant) detectedMerchant = "unknown";

  const classification = classifyDeclineCode(detectedCode);
  const switchToCommercialBin =
    classification.policy === "stop_switch" ||
    detectedCode === "prepaid_not_accepted" ||
    detectedCode === "risk_payment_hold" ||
    detectedCode === "card_not_supported";

  const recommendedCardRoute: AgentCircuitBreakerPolicy["recommendedCardRoute"] =
    detectedMerchant === "meta_ads" ||
    detectedMerchant === "google_ads" ||
    detectedMerchant === "aws" ||
    detectedMerchant === "gcp"
      ? "airwallex"
      : switchToCommercialBin
        ? "wise-business"
        : detectedMerchant === "apple"
          ? "wise-personal"
          : "roogoo";

  const circuitBreakerPolicy: AgentCircuitBreakerPolicy = {
    action:
      classification.policy === "stop_switch"
        ? "trip_breaker_switch_bin"
        : classification.policy === "action_required"
          ? "pause_for_human_action"
          : "exponential_backoff",
    maxSafeRetries: classification.maxSafeRetries,
    cooldownMinutes:
      detectedCode === "card_velocity_exceeded"
        ? 1440
        : classification.policy === "stop_switch"
          ? 720
          : classification.policy === "action_required"
            ? 30
            : 2,
    baseBackoffMs:
      classification.policy === "retry_backoff"
        ? computeRetryBackoffMs(0, 1000, 30_000, 0)
        : 0,
    switchToCommercialBin,
    recommendedCardRoute,
  };

  return {
    detectedCode,
    detectedMerchant,
    classification,
    circuitBreakerPolicy,
    redactedPanCount,
    redactedKeyCount,
    sanitizedExcerpt: trimmed.slice(0, 280),
  };
}

export interface AgentSpendCapInput {
  model: string;
  dailyRuns: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  cacheHitRatio?: number;
  burstMultiplier?: number;
  customInputPer1MUsd?: number;
  customOutputPer1MUsd?: number;
}

export interface AgentSpendCapResult {
  model: string;
  provider: string;
  inputPer1MUsd: number;
  outputPer1MUsd: number;
  estimatedMonthlyUsd: number;
  recommendedCardHardCapUsd: number;
  recommendedDailyAlertUsd: number;
  annualFxSavingsVsRetailBankUsd: number;
  isolationAdvice: string;
}

const BUILTIN_LLM_RATES: Record<
  string,
  { provider: string; input: number; output: number; cached: number }
> = {
  "claude-sonnet": {
    provider: "Anthropic",
    input: 3.0,
    output: 15.0,
    cached: 0.3,
  },
  "claude-opus": {
    provider: "Anthropic",
    input: 15.0,
    output: 75.0,
    cached: 1.5,
  },
  "claude-haiku": {
    provider: "Anthropic",
    input: 0.8,
    output: 4.0,
    cached: 0.08,
  },
  "gpt-4.1": { provider: "OpenAI", input: 2.0, output: 8.0, cached: 0.5 },
  "gpt-4.1-mini": { provider: "OpenAI", input: 0.4, output: 1.6, cached: 0.1 },
  "openai-o3": { provider: "OpenAI", input: 10.0, output: 40.0, cached: 2.5 },
  "gemini-2.5-pro": {
    provider: "Google",
    input: 1.25,
    output: 10.0,
    cached: 0.31,
  },
  "gemini-2.5-flash": {
    provider: "Google",
    input: 0.15,
    output: 0.6,
    cached: 0.04,
  },
  "deepseek-v3": {
    provider: "DeepSeek",
    input: 0.27,
    output: 1.1,
    cached: 0.07,
  },
};

/** Estimates monthly LLM agent token spend and computes per-card FinOps circuit-breaker caps. */
export function estimateAgentSpendCap(
  input: AgentSpendCapInput,
): AgentSpendCapResult {
  const key = (input.model || "claude-sonnet").trim().toLowerCase();
  const preset = BUILTIN_LLM_RATES[key] ?? BUILTIN_LLM_RATES["claude-sonnet"]!;
  const inputRate =
    typeof input.customInputPer1MUsd === "number" &&
    Number.isFinite(input.customInputPer1MUsd) &&
    input.customInputPer1MUsd >= 0
      ? input.customInputPer1MUsd
      : preset.input;
  const outputRate =
    typeof input.customOutputPer1MUsd === "number" &&
    Number.isFinite(input.customOutputPer1MUsd) &&
    input.customOutputPer1MUsd >= 0
      ? input.customOutputPer1MUsd
      : preset.output;
  const cachedRate = Math.min(inputRate, preset.cached);
  const dailyRuns = Math.max(
    1,
    Math.min(10_000_000, Number(input.dailyRuns) || 1),
  );
  const avgIn = Math.max(
    1,
    Math.min(10_000_000, Number(input.avgInputTokens) || 1000),
  );
  const avgOut = Math.max(
    1,
    Math.min(10_000_000, Number(input.avgOutputTokens) || 500),
  );
  const cacheHit = Math.max(
    0,
    Math.min(0.95, Number(input.cacheHitRatio ?? 0.25) || 0),
  );
  const burst = Math.max(
    1.1,
    Math.min(3.0, Number(input.burstMultiplier ?? 1.35) || 1.35),
  );

  const monthlyInputTokens = dailyRuns * 30 * avgIn;
  const monthlyOutputTokens = dailyRuns * 30 * avgOut;
  const effectiveInputCost =
    (monthlyInputTokens * (1 - cacheHit) * inputRate +
      monthlyInputTokens * cacheHit * cachedRate) /
    1_000_000;
  const outputCost = (monthlyOutputTokens * outputRate) / 1_000_000;
  const monthlyUsd = Math.round((effectiveInputCost + outputCost) * 100) / 100;

  const rawCap = Math.max(25, monthlyUsd * burst);
  const step = rawCap >= 5000 ? 500 : rawCap >= 500 ? 50 : 25;
  const recommendedCardHardCapUsd = Math.ceil(rawCap / step) * step;
  const recommendedDailyAlertUsd =
    Math.round(Math.max(5, (monthlyUsd / 30) * 2.2) * 100) / 100;
  // Retail non-USD bank FX markup averages ~3.5% vs 0% USD corporate spend
  const annualFxSavingsVsRetailBankUsd =
    Math.round(monthlyUsd * 12 * 0.035 * 100) / 100;

  return {
    model: key in BUILTIN_LLM_RATES ? key : `${key} (custom)`,
    provider: key in BUILTIN_LLM_RATES ? preset.provider : "Custom",
    inputPer1MUsd: inputRate,
    outputPer1MUsd: outputRate,
    estimatedMonthlyUsd: monthlyUsd,
    recommendedCardHardCapUsd,
    recommendedDailyAlertUsd,
    annualFxSavingsVsRetailBankUsd,
    isolationAdvice:
      "Bind 1 dedicated commercial virtual card per AI provider/environment with the monthly hard cap enforced at the issuer level (not just provider dashboard soft limits).",
  };
}

export interface FxCardRouteInput {
  entityType: "company" | "individual";
  country: string;
  spendCurrency?: string;
  monthlyUsd: number;
  primaryUseCase?: "ai_api" | "cloud" | "ads" | "saas" | "travel";
}

export interface FxCardRouteRecommendation {
  primarySlug: "wise-business" | "airwallex" | "wise-personal" | "roogoo";
  backupSlug: "wise-business" | "airwallex" | "wise-personal" | "roogoo";
  cardCategory:
    | "corporate_commercial_bin"
    | "regulated_personal_multicurrency"
    | "crypto_virtual_card";
  expectedFxFeePct: number;
  rationale: string;
  complianceChecklist: string[];
}

/** Routes a team or individual to a compliant virtual card & FX stack by entity, residency, and spend profile. */
export function routeFxCardPolicy(
  input: FxCardRouteInput,
): FxCardRouteRecommendation {
  const country = (input.country || "US").trim().toUpperCase();
  const monthlyUsd = Math.max(0, Number(input.monthlyUsd) || 0);
  const useCase = input.primaryUseCase ?? "ai_api";

  if (input.entityType === "company") {
    if (monthlyUsd >= 3000 || useCase === "ads" || useCase === "cloud") {
      return {
        primarySlug: "airwallex",
        backupSlug: "wise-business",
        cardCategory: "corporate_commercial_bin",
        expectedFxFeePct: 0,
        rationale:
          "Multi-card commercial Visa BINs with 0% same-currency USD spend, API/team per-card hard caps, and high approval rates on OpenAI API, AWS/GCP, and Meta/Google Ads.",
        complianceChecklist: [
          "Complete entity KYB (HK / SG / US / UK / AU / EU company docs + UBO verification).",
          "Issue 1 dedicated virtual card per merchant or AI workload to isolate billing blasts.",
          "Keep balance funded in USD to eliminate 1%–3.5% FX conversion markups.",
        ],
      };
    }
    return {
      primarySlug: "wise-business",
      backupSlug: "airwallex",
      cardCategory: "corporate_commercial_bin",
      expectedFxFeePct: 0,
      rationale:
        "Zero monthly fee ($0/mo), 9+ local receiving bank rails (USD ACH, GBP Faster Payments, EUR SEPA, SGD FAST), and 0% spend fee from matching currency balances (~0.45% mid-market FX when converting).",
      complianceChecklist: [
        "Verify corporate entity KYB (not available for mainland China registered entities; use HK/SG/US/UK/EU entity).",
        "Create separate digital team cards with monthly spend caps for OpenAI, Anthropic, and cloud billing.",
      ],
    };
  }

  // Individual path
  const wiseUnsupportedResidency = country === "CN";
  if (
    wiseUnsupportedResidency &&
    (useCase === "ai_api" || useCase === "saas")
  ) {
    return {
      primarySlug: "roogoo",
      backupSlug: "wise-personal",
      cardCategory: "crypto_virtual_card",
      expectedFxFeePct: 0,
      rationale:
        "Mainland China residency cannot directly order a Wise physical/digital card without overseas POA. For personal AI SaaS (ChatGPT/Claude/Cursor), a dedicated virtual card (e.g., Roogoo with code mgugfv) plus low-fee L2 top-up avoids reseller bans; move to Wise Personal once holding overseas address proof.",
      complianceChecklist: [
        "Keep at least USD 5 extra auth buffer above subscription price to prevent insufficient_funds declines.",
        "Never use fake addresses for bank/fintech KYC Proof of Address.",
      ],
    };
  }

  return {
    primarySlug: "wise-personal",
    backupSlug: "roogoo",
    cardCategory: "regulated_personal_multicurrency",
    expectedFxFeePct: 0.45,
    rationale:
      "Regulated multi-currency debit BIN with $0 monthly fee, ~0.45% true mid-market FX across 40+ currencies, Apple Pay / Google Pay support, and instant in-app digital card freeze/replacement.",
    complianceChecklist: [
      "Complete KYC with authentic government ID and genuine local proof of residence.",
      "Hold USD in your Wise balance before recurring OpenAI/Claude/AWS renewals for 0% FX spend.",
    ],
  };
}
