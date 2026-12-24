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
