import assert from "node:assert/strict";
import test from "node:test";
import {
  BinPrefixTrie,
  classifyDeclineCode,
  computeRetryBackoffMs,
  detectCardNetwork,
  detectSensitivePaymentSecret,
  estimateAgentSpendCap,
  isValidLuhn,
  parseRawDeclineLog,
  readCloudflareEdgeSignals,
  redactSensitivePaymentText,
  routeFxCardPolicy,
  scoreCheckoutEnvironment,
  validateIban,
  validateSwiftBic,
  validateUsAbaRouting,
  validateUsTaxFreeZip,
} from "./index.ts";
import { MCP_TOOLS, handleMcpJsonRpc } from "./mcp.ts";

test("Luhn Mod-10 and card network detection (incl. Mastercard 2-series)", () => {
  assert.equal(isValidLuhn("4242 4242 4242 4242"), true);
  assert.equal(isValidLuhn("4242 4242 4242 4243"), false);
  assert.equal(isValidLuhn("12345"), false);

  assert.equal(detectCardNetwork("424242"), "visa");
  assert.equal(detectCardNetwork("531993"), "mastercard");
  assert.equal(detectCardNetwork("223367"), "mastercard");
  assert.equal(detectCardNetwork("378282"), "amex");
  assert.equal(detectCardNetwork("622202"), "unionpay");
  assert.equal(detectCardNetwork("352800"), "jcb");
  assert.equal(detectCardNetwork("601100"), "discover");
});

test("BinPrefixTrie enforces PAN safety guard and prefers 8-digit sub-BIN over 6-digit parent", () => {
  const trie = new BinPrefixTrie();
  trie.insert({
    prefix: "53199311",
    network: "mastercard",
    funding: "prepaid",
    commercial: false,
    issuerCountry: "US",
    supports3ds2: false,
    label: "Specific 8-digit Prepaid Sub-BIN",
  });

  const parent = trie.lookup("53199300");
  assert.equal(parent.network, "mastercard");
  assert.equal(parent.matched?.prefix, "531993");

  const child = trie.lookup("53199311");
  assert.equal(child.matched?.prefix, "53199311");
  assert.equal(child.matched?.funding, "prepaid");

  assert.throws(() => trie.lookup("4242424242424242"), /PAN_SAFETY_BLOCK/);
  assert.equal(
    trie.lookup("4242424242424242", { allowPanSlice: true }).matched?.prefix,
    "424242",
  );
});

test("ISO 13616 IBAN Mod-97, US ABA Routing, and ISO 9362 SWIFT/BIC validators", () => {
  assert.equal(validateIban("GB29 NWBK 6016 1331 9268 19").valid, true);
  assert.equal(validateIban("DE89 3704 0044 0532 0130 00").valid, true);
  assert.equal(validateIban("GB29 NWBK 6016 1331 9268 18").valid, false);

  assert.equal(validateUsAbaRouting("021000021").valid, true);
  assert.equal(validateUsAbaRouting("021000022").valid, false);

  const swift = validateSwiftBic("DBSSSGSG");
  assert.equal(swift.valid, true);
  assert.equal(swift.countryCode, "SG");
  assert.equal(swift.branchCode, "XXX");
  assert.equal(validateSwiftBic("BAD").valid, false);
});

test("Decline retry state machine, US tax-free ZIP checks, and stateless Edge/TZ scorer", () => {
  assert.equal(
    classifyDeclineCode("prepaid_not_accepted").policy,
    "stop_switch",
  );
  assert.equal(classifyDeclineCode("do_not_honor").maxSafeRetries, 0);
  assert.equal(
    classifyDeclineCode("authentication_required").policy,
    "action_required",
  );
  assert.equal(
    classifyDeclineCode("issuer_not_available").policy,
    "retry_backoff",
  );
  assert.equal(computeRetryBackoffMs(2, 500, 10_000, 0), 2000);

  assert.equal(validateUsTaxFreeZip("OR", "97205").valid, true);
  assert.equal(validateUsTaxFreeZip("NH", "03101").valid, true);
  assert.equal(validateUsTaxFreeZip("NH", "3101").valid, false);
  assert.equal(validateUsTaxFreeZip("CA", "90210").valid, false);

  const edge = readCloudflareEdgeSignals(
    new Headers({ "cf-ipcountry": "SG", "cf-ray": "9abc123-SIN" }),
  );
  assert.equal(edge.country, "SG");
  assert.equal(edge.edgePop, "SIN");
  assert.equal(
    scoreCheckoutEnvironment(edge, "Asia/Singapore", false).score,
    100,
  );
  assert.equal(
    scoreCheckoutEnvironment(edge, "America/New_York", false).score,
    70,
  );
  assert.equal(
    scoreCheckoutEnvironment(edge, "Asia/Singapore", true).score,
    60,
  );
});

test("AI Agent FinOps helpers: local PAN/key redaction, raw log parsing, spend cap, and FX card routing", () => {
  const red = redactSensitivePaymentText(
    "Meta error on card 4242-4242-4242-4242 with key sk-proj-demo1234567890abcdef and Bearer tok_1234567890abcdefghij",
  );
  assert.equal(red.redactedPanCount, 1);
  assert.equal(red.redactedKeyCount, 2);
  assert.doesNotMatch(red.sanitized, /4242-4242/);
  assert.doesNotMatch(red.sanitized, /sk-proj-/);
  assert.equal(
    detectSensitivePaymentSecret("card 4242424242424242 failed").reason,
    "pan_detected",
  );
  assert.equal(
    detectSensitivePaymentSecret("using sk-ant-secret1234567890abc").reason,
    "api_key_detected",
  );
  assert.equal(
    detectSensitivePaymentSecret("prepaid_not_accepted on openai").blocked,
    false,
  );

  const parsed = parseRawDeclineLog(
    '{"error":{"code":"card_declined","decline_code":"prepaid_not_accepted","message":"OpenAI API rejected prepaid card"}}',
  );
  assert.equal(parsed.detectedCode, "prepaid_not_accepted");
  assert.equal(parsed.detectedMerchant, "openai");
  assert.equal(parsed.circuitBreakerPolicy.action, "trip_breaker_switch_bin");
  assert.equal(parsed.circuitBreakerPolicy.maxSafeRetries, 0);

  const cap = estimateAgentSpendCap({
    model: "claude-sonnet",
    dailyRuns: 500,
    avgInputTokens: 4000,
    avgOutputTokens: 1200,
  });
  assert.ok(cap.estimatedMonthlyUsd > 200);
  assert.ok(cap.recommendedCardHardCapUsd >= cap.estimatedMonthlyUsd);
  assert.ok(cap.annualFxSavingsVsRetailBankUsd > 0);

  const coRoute = routeFxCardPolicy({
    entityType: "company",
    country: "SG",
    monthlyUsd: 4500,
    primaryUseCase: "ai_api",
  });
  assert.equal(coRoute.primarySlug, "airwallex");

  const cnInd = routeFxCardPolicy({
    entityType: "individual",
    country: "CN",
    monthlyUsd: 40,
    primaryUseCase: "ai_api",
  });
  assert.equal(cnInd.primarySlug, "roogoo");
});

test("Zero-dep MCP JSON-RPC 2.0 server handles initialize, tools/list, all 5 tools, and PAN/key rejection", () => {
  assert.equal(MCP_TOOLS.length, 5);

  const init = handleMcpJsonRpc({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-03-26" },
  }) as { result: { protocolVersion: string; serverInfo: { name: string } } };
  assert.equal(init.result.protocolVersion, "2025-03-26");
  assert.equal(init.result.serverInfo.name, "yunviacard-finops-mcp");

  assert.equal(
    handleMcpJsonRpc({ jsonrpc: "2.0", method: "notifications/initialized" }),
    null,
  );

  const toolsList = handleMcpJsonRpc({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list",
  }) as { result: { tools: unknown[] } };
  assert.equal(toolsList.result.tools.length, 5);

  const diag = handleMcpJsonRpc({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: {
      name: "diagnose_payment_decline",
      arguments: { error_text: "prepaid_not_accepted", merchant: "openai" },
    },
  }) as {
    result: { isError?: boolean; structuredContent: { detectedCode: string } };
  };
  assert.equal(diag.result.isError, undefined);
  assert.equal(
    diag.result.structuredContent.detectedCode,
    "prepaid_not_accepted",
  );

  const panBlocked = handleMcpJsonRpc({
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: {
      name: "diagnose_payment_decline",
      arguments: { error_text: "Card 4242 4242 4242 4242 declined" },
    },
  }) as { result: { isError?: boolean; structuredContent: { error: string } } };
  assert.equal(panBlocked.result.isError, true);
  assert.equal(
    panBlocked.result.structuredContent.error,
    "PAN_OR_SECRET_BLOCKED",
  );

  const binBlocked = handleMcpJsonRpc({
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: {
      name: "check_bin_merchant_fit",
      arguments: { bin: "4242424242424242", merchant: "openai" },
    },
  }) as { result: { isError?: boolean; structuredContent: { error: string } } };
  assert.equal(binBlocked.result.isError, true);
  assert.equal(binBlocked.result.structuredContent.error, "PAN_SAFETY_BLOCK");

  const ibanRes = handleMcpJsonRpc({
    jsonrpc: "2.0",
    id: 6,
    method: "tools/call",
    params: {
      name: "validate_payout_rail",
      arguments: { rail_type: "iban", value: "GB29 NWBK 6016 1331 9268 19" },
    },
  }) as { result: { structuredContent: { valid: boolean } } };
  assert.equal(ibanRes.result.structuredContent.valid, true);
});
