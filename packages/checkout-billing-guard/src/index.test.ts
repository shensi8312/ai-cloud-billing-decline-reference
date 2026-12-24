import assert from "node:assert/strict";
import test from "node:test";
import {
  BinPrefixTrie,
  classifyDeclineCode,
  computeRetryBackoffMs,
  detectCardNetwork,
  isValidLuhn,
  readCloudflareEdgeSignals,
  scoreCheckoutEnvironment,
  validateIban,
  validateSwiftBic,
  validateUsAbaRouting,
  validateUsTaxFreeZip,
} from "./index.ts";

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
