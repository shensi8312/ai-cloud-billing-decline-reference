#!/usr/bin/env node
/**
 * YunviaCard AI Agent FinOps MCP Server (Zero-Dependency Stdio & JSON-RPC 2.0)
 *
 * Strictly read-only, stateless, zero-PII, and zero-financial-custody.
 * Rejects raw 13–19 digit card PANs and API secret keys before processing.
 */
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import {
  BinPrefixTrie,
  detectSensitivePaymentSecret,
  estimateAgentSpendCap,
  parseRawDeclineLog,
  routeFxCardPolicy,
  validateIban,
  validateSwiftBic,
  validateUsAbaRouting,
} from "./index.ts";

export const MCP_SUPPORTED_PROTOCOL_VERSIONS = [
  "2025-03-26",
  "2024-11-05",
] as const;

export const MCP_SERVER_INFO = {
  name: "yunviacard-finops-mcp",
  version: "0.2.0",
  homepage: "https://yunviacard.com/en/mcp",
} as const;

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export const MCP_TOOLS: readonly McpToolDefinition[] = [
  {
    name: "diagnose_payment_decline",
    description:
      "Parse a Stripe/ISO/OpenAI/AWS/Meta payment decline code or raw error log and return safe retry policy, agent circuit-breaker JSON, and compliant card route. Never pass full card numbers or API keys.",
    inputSchema: {
      type: "object",
      properties: {
        error_text: {
          type: "string",
          description:
            "Decline code (e.g. prepaid_not_accepted, do_not_honor, 05, 51) or redacted gateway error log.",
        },
        merchant: {
          type: "string",
          description:
            "Optional merchant hint (e.g. openai, anthropic, aws, gcp, meta_ads, stripe, apple).",
        },
      },
      required: ["error_text"],
    },
  },
  {
    name: "calculate_agent_spend_cap",
    description:
      "Estimate monthly LLM agent token spend and compute recommended per-card hard monthly caps, daily anomaly alert thresholds, and 0% FX corporate card savings.",
    inputSchema: {
      type: "object",
      properties: {
        model: {
          type: "string",
          description:
            "Model id (claude-sonnet, claude-opus, claude-haiku, gpt-4.1, gpt-4.1-mini, openai-o3, gemini-2.5-pro, gemini-2.5-flash, deepseek-v3) or custom.",
        },
        daily_runs: {
          type: "number",
          description: "Average agent invocations per day.",
        },
        avg_input_tokens: {
          type: "number",
          description: "Average input tokens per run.",
        },
        avg_output_tokens: {
          type: "number",
          description: "Average output tokens per run.",
        },
        cache_hit_ratio: {
          type: "number",
          description:
            "Optional prompt cache hit ratio between 0 and 0.95 (default 0.25).",
        },
        burst_multiplier: {
          type: "number",
          description:
            "Optional safety headroom multiplier between 1.1 and 3.0 (default 1.35).",
        },
      },
      required: [
        "model",
        "daily_runs",
        "avg_input_tokens",
        "avg_output_tokens",
      ],
    },
  },
  {
    name: "check_bin_merchant_fit",
    description:
      "Lookup a 6–8 digit card BIN (strictly rejects >8 digits to block PAN exposure) and evaluate compatibility with strict AI/cloud/ads merchants.",
    inputSchema: {
      type: "object",
      properties: {
        bin: {
          type: "string",
          description:
            "First 6 to 8 numeric digits of a card (NEVER a full PAN).",
        },
        merchant: {
          type: "string",
          description:
            "Optional merchant (openai, anthropic, aws, gcp, meta_ads, stripe, apple).",
        },
      },
      required: ["bin"],
    },
  },
  {
    name: "validate_payout_rail",
    description:
      "Validate an international bank payout identifier: ISO 13616 IBAN (Mod-97), 9-digit US ABA Routing Number, or ISO 9362 SWIFT/BIC code.",
    inputSchema: {
      type: "object",
      properties: {
        rail_type: {
          type: "string",
          enum: ["iban", "us_aba", "swift_bic"],
          description: "Identifier type to validate.",
        },
        value: {
          type: "string",
          description:
            "IBAN, 9-digit US ABA routing number, or 8/11-char SWIFT/BIC.",
        },
      },
      required: ["rail_type", "value"],
    },
  },
  {
    name: "route_fx_card_policy",
    description:
      "Recommend a compliant corporate or personal virtual card & FX route based on entity type, residency country, monthly USD spend, and primary workload.",
    inputSchema: {
      type: "object",
      properties: {
        entity_type: {
          type: "string",
          enum: ["company", "individual"],
          description:
            "Whether spend is under a registered company or individual.",
        },
        country: {
          type: "string",
          description:
            "ISO-2 entity or residency country code (e.g. US, SG, HK, GB, AU, CN).",
        },
        spend_currency: {
          type: "string",
          description: "Primary billing currency (default USD).",
        },
        monthly_usd: {
          type: "number",
          description: "Estimated monthly spend in USD.",
        },
        primary_use_case: {
          type: "string",
          enum: ["ai_api", "cloud", "ads", "saas", "travel"],
          description: "Primary billing workload.",
        },
      },
      required: ["entity_type", "country", "monthly_usd"],
    },
  },
];

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const defaultBinTrie = new BinPrefixTrie();

function okResponse(id: string | number | null, result: unknown) {
  return { jsonrpc: "2.0" as const, id, result };
}

function errorResponse(
  id: string | number | null,
  code: number,
  message: string,
) {
  return { jsonrpc: "2.0" as const, id, error: { code, message } };
}

function toolResult(payload: Record<string, unknown>, isError = false) {
  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
    ...(isError ? { isError: true } : {}),
  };
}

function executeTool(name: string, args: Record<string, unknown>) {
  if (name === "diagnose_payment_decline") {
    const errorText = String(args.error_text ?? "").trim();
    if (!errorText) {
      return toolResult(
        { error: "MISSING_ARGUMENT", message: "error_text is required." },
        true,
      );
    }
    const secretCheck = detectSensitivePaymentSecret(errorText);
    if (secretCheck.blocked) {
      return toolResult(
        {
          error: "PAN_OR_SECRET_BLOCKED",
          reason: secretCheck.reason,
          message:
            "Blocked for security: never pass raw 13–19 digit card numbers or API secret keys (sk-/rk_/Bearer) to an MCP tool. Pass only the decline code or redacted error text.",
        },
        true,
      );
    }
    const merchant =
      typeof args.merchant === "string" ? args.merchant : undefined;
    const parsed = parseRawDeclineLog(errorText, merchant);
    return toolResult({
      ...parsed,
      referenceUrl: "https://yunviacard.com/en/tools/decline-decoder",
      privacyNote:
        "Stateless read-only FinOps evaluation. Zero PANs, secrets, or logs stored.",
    });
  }

  if (name === "calculate_agent_spend_cap") {
    const res = estimateAgentSpendCap({
      model: String(args.model ?? "claude-sonnet"),
      dailyRuns: Number(args.daily_runs ?? 100),
      avgInputTokens: Number(args.avg_input_tokens ?? 2500),
      avgOutputTokens: Number(args.avg_output_tokens ?? 800),
      cacheHitRatio:
        args.cache_hit_ratio !== undefined
          ? Number(args.cache_hit_ratio)
          : undefined,
      burstMultiplier:
        args.burst_multiplier !== undefined
          ? Number(args.burst_multiplier)
          : undefined,
    });
    return toolResult({
      ...res,
      referenceUrl: "https://yunviacard.com/en/tools/ai-cost-calculator",
      privacyNote: "Stateless read-only FinOps calculation.",
    });
  }

  if (name === "check_bin_merchant_fit") {
    const rawBin = String(args.bin ?? "").trim();
    const digits = rawBin.replace(/[\s-]+/g, "");
    if (!/^\d+$/.test(digits) || digits.length < 6) {
      return toolResult(
        {
          error: "BIN_INVALID_SHORT",
          message: "Provide 6 to 8 numeric BIN digits only.",
        },
        true,
      );
    }
    if (digits.length > 8) {
      return toolResult(
        {
          error: "PAN_SAFETY_BLOCK",
          message:
            "Blocked for PCI/PAN safety: input exceeds 8 digits. Only pass the first 6–8 BIN digits, never a full card number.",
        },
        true,
      );
    }
    const looked = defaultBinTrie.lookup(digits);
    const merchant = String(args.merchant ?? "openai")
      .trim()
      .toLowerCase();
    const isPrepaid = looked.matched?.funding === "prepaid";
    const strictMerchants = new Set([
      "openai",
      "anthropic",
      "aws",
      "gcp",
      "meta_ads",
      "google_ads",
    ]);
    const merchantFit =
      isPrepaid && strictMerchants.has(merchant)
        ? "high_decline_risk"
        : looked.matched?.commercial
          ? "recommended_commercial"
          : "verify_avs_3ds";
    return toolResult({
      bin: digits,
      network: looked.network,
      matchedProfile: looked.matched,
      merchant,
      merchantFit,
      recommendation:
        merchantFit === "high_decline_risk"
          ? "Prepaid BINs are frequently rejected (prepaid_not_accepted / fraudulent) by AI APIs and cloud consoles. Switch to a regulated commercial virtual card (Wise Business / Airwallex)."
          : "Ensure AVS postal code matches card billing state and keep 3DS 2.0 notifications enabled.",
      referenceUrl: "https://yunviacard.com/en/tools/bin-lookup",
      privacyNote: "Zero-storage 6–8 digit BIN lookup only.",
    });
  }

  if (name === "validate_payout_rail") {
    const railType = String(args.rail_type ?? "")
      .trim()
      .toLowerCase();
    const value = String(args.value ?? "").trim();
    if (!value) {
      return toolResult(
        { error: "MISSING_ARGUMENT", message: "value is required." },
        true,
      );
    }
    if (railType === "iban") {
      const res = validateIban(value);
      return toolResult({
        railType: "iban",
        ...res,
        fxGuidance: res.valid
          ? "Use SEPA Credit Transfer (EUR) or Faster Payments (GBP) instead of SWIFT wire whenever both ends support local rails."
          : "Do not initiate wire before correcting IBAN checksum/length.",
        referenceUrl: "https://yunviacard.com/en/tools/iban-swift-validator",
      });
    }
    if (railType === "us_aba") {
      const res = validateUsAbaRouting(value);
      return toolResult({
        railType: "us_aba",
        ...res,
        fxGuidance: res.valid
          ? "Confirm whether recipient bank separates ACH vs Fedwire routing numbers."
          : "Invalid 9-digit US ABA checksum or Fed prefix.",
        referenceUrl: "https://yunviacard.com/en/tools/iban-swift-validator",
      });
    }
    if (railType === "swift_bic") {
      const res = validateSwiftBic(value);
      return toolResult({
        railType: "swift_bic",
        ...res,
        fxGuidance: res.valid
          ? "SWIFT wires typically incur $15–$45 correspondent fees; check if Wise Business / Airwallex local receiving accounts avoid SWIFT."
          : "Invalid ISO 9362 SWIFT/BIC format (must be 8 or 11 characters).",
        referenceUrl: "https://yunviacard.com/en/tools/iban-swift-validator",
      });
    }
    return toolResult(
      {
        error: "INVALID_RAIL_TYPE",
        message: "rail_type must be one of: iban, us_aba, swift_bic.",
      },
      true,
    );
  }

  if (name === "route_fx_card_policy") {
    const entityType =
      args.entity_type === "company" ? "company" : "individual";
    const country = String(args.country ?? "US")
      .trim()
      .toUpperCase();
    const monthlyUsd = Number(args.monthly_usd ?? 200);
    const spendCurrency = String(args.spend_currency ?? "USD")
      .trim()
      .toUpperCase();
    const useCaseRaw = String(args.primary_use_case ?? "ai_api");
    const primaryUseCase = (
      ["ai_api", "cloud", "ads", "saas", "travel"].includes(useCaseRaw)
        ? useCaseRaw
        : "ai_api"
    ) as "ai_api" | "cloud" | "ads" | "saas" | "travel";
    const rec = routeFxCardPolicy({
      entityType,
      country,
      spendCurrency,
      monthlyUsd,
      primaryUseCase,
    });
    return toolResult({
      ...rec,
      primaryUrl: `https://yunviacard.com/en/cards/${rec.primarySlug}`,
      backupUrl: `https://yunviacard.com/en/cards/${rec.backupSlug}`,
      cardFinderUrl: "https://yunviacard.com/en/tools/card-finder",
      privacyNote: "Stateless read-only card & FX routing advice.",
    });
  }

  return toolResult(
    { error: "UNKNOWN_TOOL", message: `Tool not found: ${name}` },
    true,
  );
}

/** Handles a single JSON-RPC 2.0 MCP message; returns null for notifications. */
export function handleMcpJsonRpc(
  payload: unknown,
): Record<string, unknown> | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return errorResponse(null, -32600, "Invalid Request");
  }
  const req = payload as JsonRpcRequest;
  const id = req.id === undefined ? null : req.id;
  if (req.jsonrpc !== "2.0" || typeof req.method !== "string") {
    return errorResponse(id, -32600, "Invalid JSON-RPC 2.0 Request");
  }

  if (
    req.method === "notifications/initialized" ||
    req.method === "notifications/cancelled"
  ) {
    return null;
  }

  if (req.method === "initialize") {
    const requestedVersion =
      typeof req.params?.protocolVersion === "string"
        ? req.params.protocolVersion
        : MCP_SUPPORTED_PROTOCOL_VERSIONS[0];
    const protocolVersion = (
      MCP_SUPPORTED_PROTOCOL_VERSIONS as readonly string[]
    ).includes(requestedVersion)
      ? requestedVersion
      : MCP_SUPPORTED_PROTOCOL_VERSIONS[0];
    return okResponse(id, {
      protocolVersion,
      capabilities: { tools: { listChanged: false } },
      serverInfo: {
        name: MCP_SERVER_INFO.name,
        version: MCP_SERVER_INFO.version,
      },
      instructions:
        "Read-only AI Agent FinOps toolkit by YunviaCard. Never submit raw 13-19 digit PANs or API secret keys.",
    });
  }

  if (req.method === "ping") {
    return okResponse(id, {});
  }

  if (req.method === "tools/list") {
    return okResponse(id, { tools: MCP_TOOLS });
  }

  if (req.method === "tools/call") {
    const toolName =
      typeof req.params?.name === "string" ? req.params.name : "";
    const toolArgs =
      req.params?.arguments &&
      typeof req.params.arguments === "object" &&
      !Array.isArray(req.params.arguments)
        ? (req.params.arguments as Record<string, unknown>)
        : {};
    if (!toolName) {
      return errorResponse(id, -32602, "Missing tools/call params.name");
    }
    return okResponse(id, executeTool(toolName, toolArgs));
  }

  return errorResponse(id, -32601, `Method not found: ${req.method}`);
}

/** Runs the newline-delimited JSON-RPC 2.0 MCP server over stdin/stdout. */
export function startStdioMcpServer(): void {
  const rl = createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      process.stdout.write(
        `${JSON.stringify(errorResponse(null, -32700, "Parse error"))}\n`,
      );
      return;
    }
    const response = handleMcpJsonRpc(parsed);
    if (response !== null) {
      process.stdout.write(`${JSON.stringify(response)}\n`);
    }
  });
}

const isMainEntry =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  fileURLToPath(import.meta.url) === process.argv[1];

if (isMainEntry) {
  startStdioMcpServer();
}
