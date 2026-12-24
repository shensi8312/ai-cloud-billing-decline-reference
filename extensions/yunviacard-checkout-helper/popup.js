"use strict";

const STATE_DATA = {
  OR: {
    nameEn: "Oregon",
    nameZh: "俄勒冈州 (OR)",
    cities: [
      { city: "Portland", zip: "97205", area: "503" },
      { city: "Beaverton", zip: "97005", area: "503" },
      { city: "Eugene", zip: "97401", area: "541" },
      { city: "Salem", zip: "97301", area: "503" },
    ],
    streets: ["SW Morrison St", "NW 23rd Ave", "NE Broadway St", "SW Oak St"],
  },
  DE: {
    nameEn: "Delaware",
    nameZh: "特拉华州 (DE)",
    cities: [
      { city: "Wilmington", zip: "19801", area: "302" },
      { city: "Newark", zip: "19711", area: "302" },
      { city: "Dover", zip: "19901", area: "302" },
    ],
    streets: ["N Market St", "E Main St", "S State St", "W 9th St"],
  },
  MT: {
    nameEn: "Montana",
    nameZh: "蒙大拿州 (MT)",
    cities: [
      { city: "Billings", zip: "59101", area: "406" },
      { city: "Missoula", zip: "59802", area: "406" },
      { city: "Bozeman", zip: "59715", area: "406" },
    ],
    streets: ["N Broadway", "W Main St", "E Babcock St", "Higgins Ave"],
  },
  NH: {
    nameEn: "New Hampshire",
    nameZh: "新罕布什尔州 (NH)",
    cities: [
      { city: "Manchester", zip: "03101", area: "603" },
      { city: "Nashua", zip: "03060", area: "603" },
      { city: "Concord", zip: "03301", area: "603" },
    ],
    streets: ["Elm St", "Main St", "Hanover St", "Bridge St"],
  },
  AK: {
    nameEn: "Alaska",
    nameZh: "阿拉斯加州 (AK)",
    cities: [
      { city: "Anchorage", zip: "99501", area: "907" },
      { city: "Fairbanks", zip: "99701", area: "907" },
      { city: "Juneau", zip: "99801", area: "907" },
    ],
    streets: ["W 4th Ave", "Cushman St", "Franklin St", "G St"],
  },
};

const BIN_PREFIXES = [
  { prefix: "531993", network: "Mastercard", funding: "Commercial / Virtual", country: "US", noteEn: "Common multi-currency / virtual issuer range; check 3DS2 support.", noteZh: "常见海外多币种/虚拟发卡段，建议确认商户 3DS2 要求。" },
  { prefix: "485997", network: "Visa", funding: "Prepaid / Virtual", country: "US", noteEn: "Retail virtual prepaid range; works on many SaaS plans but may hit prepaid_not_accepted on GCP/AWS.", noteZh: "常见虚拟预付段，适合普通订阅，但 GCP/AWS 可能报 prepaid_not_accepted。" },
  { prefix: "223367", network: "Mastercard (2-series)", funding: "Debit / Prepaid", country: "Global", noteEn: "Mastercard 2221–2720 2-series BIN; verify issuing region & 3DS2 before cloud billing.", noteZh: "万事达 2-series（2221–2720）新号段，绑定云账单前建议核对发卡地区与 3DS2。" },
  { prefix: "424242", network: "Visa", funding: "Stripe Sandbox Test BIN", country: "Test", noteEn: "Official Stripe developer test BIN — never accepted on live merchants.", noteZh: "Stripe 官方开发测试卡头，仅用于沙箱调试，不能在真实商户扣款。" },
  { prefix: "416598", network: "Visa", funding: "Regulated Multi-Currency Debit", country: "SG/UK/US", noteEn: "Regulated multi-currency debit range; high pass rate on OpenAI, AWS, and travel.", noteZh: "持牌多币种借记卡段，OpenAI / AWS / 出境消费通过率极高。" },
  { prefix: "529365", network: "Mastercard", funding: "Commercial Corporate", country: "SG/HK/AU", noteEn: "Commercial corporate card range; passes post-pay cloud and ad accounts cleanly.", noteZh: "正规商业企业卡段，适配云账单与广告后付费结算。" },
];

const DECLINE_ENTRIES = [
  {
    code: "prepaid_not_accepted",
    verdict: "stop",
    verdictEn: "STOP · Switch Card",
    verdictZh: "停刷 · 需换非预付卡",
    titleEn: "Merchant Hard-Blocks Retail Prepaid BINs",
    titleZh: "OpenAI API / AWS / GCP 硬拒零售预付卡",
    fixEn: "Changing ZIP or retrying never works. Switch to a Commercial or Regulated Debit BIN (e.g. Wise Business / Wise Personal).",
    fixZh: "改邮编或重试 100% 无效。请换 BIN 库登记为 Commercial 商业卡或正规 Debit 借记卡的卡片。",
    slug: "fix-prepaid-not-accepted-openai-api-aws-gcp-2027",
  },
  {
    code: "card_not_supported",
    verdict: "stop",
    verdictEn: "STOP · Unsupported BIN",
    verdictZh: "停刷 · 卡种/地区不支持",
    titleEn: "Your card does not support this type of purchase",
    titleZh: "ChatGPT 报卡不支持此类周期订阅",
    fixEn: "Domestic debit or flagged prepaid BIN rejected for recurring USD billing. Stop after 1 fail to avoid a 24h lock.",
    fixZh: "常见于国内卡或受限预付卡段。失败 1 次立刻停手防锁 24 小时，改换海外持牌卡或高通过率虚拟卡。",
    slug: "fix-your-card-does-not-support-this-type-of-purchase-chatgpt-2027",
  },
  {
    code: "do_not_honor (ISO 05)",
    verdict: "warn",
    verdictEn: "CHECK ISSUER · Retry ≤1",
    verdictZh: "查发卡行 · 最多重试 1 次",
    titleEn: "Issuing Bank Generic Risk Refusal",
    titleZh: "发卡行风控拦截（ISO 05）",
    fixEn: "Check your bank app for an approve popup or cross-border toggle. If zero record appears in the app, switch issuers.",
    fixZh: "先看发卡行 App 有无确认弹窗或跨境开关；若 App 内完全无记录，说明静默拦截，需直接换卡。",
    slug: "fix-stripe-do-not-honor-05-card-declined-2027",
  },
  {
    code: "authentication_required (3DS)",
    verdict: "warn",
    verdictEn: "ACTION · Fix 3DS2",
    verdictZh: "需操作 · 修复 3DS2 弹窗",
    titleEn: "We are unable to authenticate your payment method",
    titleZh: "Claude / Stripe 3DS2 验证失败",
    fixEn: "Disable ad/popup blockers in a clean Chrome window and keep your bank app open, or switch to a 3DS2-enabled card.",
    fixZh: "关闭广告拦截插件换干净窗口，提前打开银行 App 准备点批准；若卡本身无 3DS2 须换卡。",
    slug: "fix-we-are-unable-to-authenticate-payment-method-claude-2027",
  },
  {
    code: "incorrect_zip (AVS)",
    verdict: "warn",
    verdictEn: "ACTION · Match ZIP",
    verdictZh: "需操作 · 核对账单邮编",
    titleEn: "AVS Postal Code Mismatch",
    titleZh: "账单邮编与发卡行档案不匹配",
    fixEn: "Copy the exact postal code saved inside your card app. Avoid NH leading-zero bugs by using Oregon (97205) or Delaware (19801).",
    fixZh: "100% 照抄卡后台登记的邮编；如需免税州优先选 9 开头的俄勒冈 OR 或 1 开头的特拉华 DE。",
    slug: "fix-incorrect-zip-avs-mismatch-stripe-apple-id-2027",
  },
  {
    code: "insufficient_funds (ISO 51)",
    verdict: "ok",
    verdictEn: "TOP UP BUFFER",
    verdictZh: "补足缓冲余额",
    titleEn: "Balance Fails After Tax + $1–$5 Auth Hold",
    titleZh: "充 20 美元却报余额不足（含税与预授权）",
    fixEn: "Load $26–$30 for a $20 AI plan to absorb verification holds & fees, and set an OR/DE 0% tax ZIP.",
    fixZh: "20 美元订阅建议卡内留 26–30 美元覆盖 1–5 美元预授权及费率，并搭配 OR/DE 0 税州。",
    slug: "fix-insufficient-funds-51-auth-hold-buffer-2027",
  },
  {
    code: "fraudulent / velocity",
    verdict: "stop",
    verdictEn: "COOLDOWN 24H",
    verdictZh: "强制冷却 24 小时",
    titleEn: "Stripe Radar Risk Score / 24h Lock",
    titleZh: "触发 Stripe Radar 24 小时频次锁",
    fixEn: "Stop retrying immediately! Wait 24h, align egress IP with browser timezone, and switch to a clean card or iOS Apple Pay.",
    fixZh: "立刻停手冷却 24 小时！核对出口 IP 与时区一致性，再用无痕窗口换干净卡或走 Apple Pay。",
    slug: "fix-stripe-fraudulent-high-risk-velocity-lock-2027",
  },
];

let locale = (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
let currentAddress = null;

function randInt(min, max) {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return min + (arr[0] % (max - min + 1));
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 1600);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(locale === "zh" ? "已复制到剪贴板" : "Copied to clipboard");
  } catch {
    showToast(locale === "zh" ? "复制失败，请手动选中" : "Copy failed");
  }
}

function generateAddress(stateCode) {
  const st = STATE_DATA[stateCode] || STATE_DATA.OR;
  const loc = st.cities[randInt(0, st.cities.length - 1)];
  const street = `${randInt(120, 4890)} ${st.streets[randInt(0, st.streets.length - 1)]}`;
  const phone = `+1 (${loc.area}) 555-${String(randInt(1000, 9999))}`;
  currentAddress = {
    street,
    city: loc.city,
    state: stateCode,
    zip: loc.zip,
    country: "United States",
    phone,
  };
  renderAddressFields();
}

function renderAddressFields() {
  const box = document.getElementById("zip-fields");
  box.textContent = "";
  const isZh = locale === "zh";
  const rows = [
    [isZh ? "街道地址 (Street)" : "Street Address", currentAddress.street],
    [isZh ? "城市 (City)" : "City", currentAddress.city],
    [isZh ? "州代码 (State)" : "State", currentAddress.state],
    [isZh ? "5 位邮编 (ZIP · 0% 税)" : "5-Digit ZIP (0% Tax)", currentAddress.zip],
    [isZh ? "参考区号格式 (Phone)" : "Area Code Format", currentAddress.phone],
  ];
  for (const [label, value] of rows) {
    const div = document.createElement("div");
    div.className = "kv";
    const left = document.createElement("div");
    const sm = document.createElement("small");
    sm.textContent = label;
    const st = document.createElement("strong");
    st.textContent = value;
    left.append(sm, st);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy-mini";
    btn.textContent = isZh ? "复制" : "Copy";
    btn.addEventListener("click", () => copyText(value));
    div.append(left, btn);
    box.appendChild(div);
  }
}

function detectNetwork(digits) {
  if (digits.startsWith("4")) return "Visa";
  if (/^3[47]/.test(digits)) return "American Express";
  if (/^62/.test(digits)) return "UnionPay";
  const p2 = Number(digits.slice(0, 2));
  const p4 = Number(digits.slice(0, 4));
  if ((p2 >= 51 && p2 <= 55) || (p4 >= 2221 && p4 <= 2720)) return "Mastercard";
  if (p4 >= 3528 && p4 <= 3589) return "JCB";
  if (/^(6011|65|64[4-9])/.test(digits)) return "Discover";
  return locale === "zh" ? "未知卡组织" : "Unknown Network";
}

function runBinLookup() {
  const raw = document.getElementById("bin-input").value.replace(/\D+/g, "");
  const out = document.getElementById("bin-output");
  out.textContent = "";
  const isZh = locale === "zh";

  if (!raw) {
    out.textContent = isZh
      ? "请输入前 6–8 位数字卡头（例如 531993 或 223367），全程在浏览器本地计算，不上传任何数据。"
      : "Enter the first 6–8 digits (e.g. 531993 or 223367). Evaluated 100% locally with zero network requests.";
    return;
  }
  if (raw.length >= 12) {
    const warn = document.createElement("strong");
    warn.style.color = "#b91c1c";
    warn.textContent = isZh
      ? "安全拦截：请勿输入完整卡号！仅保留前 6–8 位卡头 BIN。"
      : "Safety Guard: Never paste a full card number! Enter only the first 6–8 digits.";
    out.appendChild(warn);
    return;
  }
  if (raw.length < 6) {
    out.textContent = isZh ? "请至少输入 6 位数字卡头。" : "Please enter at least 6 digits.";
    return;
  }

  const key = raw.slice(0, 8);
  let matched = null;
  for (const item of BIN_PREFIXES) {
    if (key.startsWith(item.prefix) && (!matched || item.prefix.length > matched.prefix.length)) {
      matched = item;
    }
  }
  const network = matched ? matched.network : detectNetwork(key);
  const funding = matched
    ? matched.funding
    : isZh
      ? "标准卡段（完整细分类请点下方 Web 库查询）"
      : "Standard range (check full web directory below)";
  const note = matched
    ? isZh
      ? matched.noteZh
      : matched.noteEn
    : isZh
      ? `已本地识别前 ${key.length} 位归属 ${network}；未命中内置高频库，可点击下方链接查在线扩展 BIN 指南。`
      : `Locally detected ${network} (${key.length}-digit prefix). Open the full web tool below for issuer-level details.`;

  const h = document.createElement("div");
  h.innerHTML = `<span class="pill pill-ok">BIN ${key}</span><span class="pill pill-warn">${network}</span>`;
  const p1 = document.createElement("div");
  p1.style.marginTop = "6px";
  p1.style.fontWeight = "700";
  p1.textContent = (isZh ? "属性分类：" : "Classification: ") + funding;
  const p2 = document.createElement("div");
  p2.style.marginTop = "4px";
  p2.style.color = "#475569";
  p2.textContent = note;
  out.append(h, p1, p2);
}

function renderDeclines(query) {
  const q = (query || "").trim().toLowerCase();
  const list = document.getElementById("dec-list");
  list.textContent = "";
  const isZh = locale === "zh";
  const prefix = isZh ? "" : "/en";

  const filtered = DECLINE_ENTRIES.filter((d) => {
    if (!q) return true;
    return [d.code, d.titleEn, d.titleZh, d.fixEn, d.fixZh]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "dec-item";
    empty.textContent = isZh
      ? "未匹配到该报错，请点底部「16-Code Decoder」查看完整拒付库。"
      : "No match in quick index — open the full 16-Code Decoder below.";
    list.appendChild(empty);
    return;
  }

  for (const d of filtered) {
    const card = document.createElement("div");
    card.className = "dec-item";
    const pillClass =
      d.verdict === "stop" ? "pill-stop" : d.verdict === "ok" ? "pill-ok" : "pill-warn";
    const top = document.createElement("div");
    const cSpan = document.createElement("span");
    cSpan.className = "pill pill-warn";
    cSpan.textContent = d.code;
    const vSpan = document.createElement("span");
    vSpan.className = `pill ${pillClass}`;
    vSpan.textContent = isZh ? d.verdictZh : d.verdictEn;
    top.append(cSpan, vSpan);

    const h4 = document.createElement("h4");
    h4.textContent = isZh ? d.titleZh : d.titleEn;

    const p = document.createElement("p");
    p.textContent = isZh ? d.fixZh : d.fixEn;

    const a = document.createElement("a");
    a.href = `https://yunviacard.com${prefix}/guides/${d.slug}`;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = isZh ? "查看 2027 完整修复方案 →" : "Open 2027 Full Fix Playbook →";

    card.append(top, h4, p, a);
    list.appendChild(card);
  }
}

function applyLocale() {
  const isZh = locale === "zh";
  const prefix = isZh ? "" : "/en";
  document.documentElement.lang = isZh ? "zh-CN" : "en";
  document.getElementById("lang-toggle").textContent = isZh ? "EN" : "中文";
  document.getElementById("hdr-sub").textContent = isZh
    ? "100% 本地离线 · 零权限不采集数据"
    : "100% Offline · Zero Data Collected";
  document.getElementById("tab-zip").textContent = isZh ? "免税州地址" : "0% Tax ZIP";
  document.getElementById("tab-bin").textContent = isZh ? "BIN 卡头查" : "BIN Lookup";
  document.getElementById("tab-decline").textContent = isZh ? "拒付码排障" : "Decline Fix";
  document.getElementById("lbl-state").textContent = isZh
    ? "选择美国 0% 消费税州"
    : "US 0% Sales-Tax State";
  document.getElementById("btn-gen-zip").textContent = isZh ? "换一条" : "Refresh";
  document.getElementById("btn-copy-all").textContent = isZh
    ? "一键复制整套格式"
    : "Copy Full Format";
  document.getElementById("zip-disclaimer").textContent = isZh
    ? "仅用于 AVS 账单格式核对与开发测试，严禁用于伪造银行 KYC 或居住证明。"
    : "Format reference for AVS & QA testing only. Never use generated addresses to falsify KYC or bank residency.";
  document.getElementById("lbl-bin").textContent = isZh
    ? "仅输入前 6–8 位数字卡头（严禁填完整卡号）"
    : "Enter First 6–8 Digits Only (Never Full Card)";
  document.getElementById("btn-check-bin").textContent = isZh ? "本地查询" : "Check";
  document.getElementById("lbl-dec").textContent = isZh
    ? "搜索 Stripe / OpenAI / Claude / 云报错原文"
    : "Search Stripe / OpenAI / Claude / Cloud Error";

  document.getElementById("link-addr-web").href = `https://yunviacard.com${prefix}/tools/address-generator`;
  document.getElementById("link-addr-web").textContent = isZh ? "打开 7 国完整生成器 →" : "Full 7-Country Tool →";
  document.getElementById("link-bin-web").href = `https://yunviacard.com${prefix}/tools/bin-lookup`;
  document.getElementById("link-bin-web").textContent = isZh ? "打开网页完整 BIN 库 →" : "Open Full Web BIN Tool →";
  document.getElementById("link-chatgpt-guide").href = `https://yunviacard.com${prefix}/guides/how-to-pay-chatgpt-plus-claude-cursor-2027-guide`;
  document.getElementById("link-chatgpt-guide").textContent = isZh ? "2027 AI 付款教程" : "2027 AI Pay Guide";
  document.getElementById("link-esim-finder").href = `https://yunviacard.com${prefix}/tools/travel-esim-finder`;
  document.getElementById("link-esim-finder").textContent = isZh ? "出境 eSIM 选卡器" : "Travel eSIM Finder";
  document.getElementById("link-decline-web").href = `https://yunviacard.com${prefix}/tools/decline-decoder`;
  document.getElementById("link-decline-web").textContent = isZh ? "完整拒付诊断器" : "16-Code Decoder";

  if (currentAddress) renderAddressFields();
  runBinLookup();
  renderDeclines(document.getElementById("dec-input").value);
}

document.getElementById("lang-toggle").addEventListener("click", () => {
  locale = locale === "zh" ? "en" : "zh";
  applyLocale();
});

for (const tabBtn of document.querySelectorAll(".tab")) {
  tabBtn.addEventListener("click", () => {
    const key = tabBtn.getAttribute("data-tab");
    for (const b of document.querySelectorAll(".tab")) b.classList.toggle("active", b === tabBtn);
    for (const p of document.querySelectorAll(".panel")) {
      p.classList.toggle("active", p.id === `panel-${key}`);
    }
  });
}

document.getElementById("state-select").addEventListener("change", (e) => {
  generateAddress(e.target.value);
});
document.getElementById("btn-gen-zip").addEventListener("click", () => {
  generateAddress(document.getElementById("state-select").value);
});
document.getElementById("btn-copy-all").addEventListener("click", () => {
  if (!currentAddress) return;
  const full = `${currentAddress.street}, ${currentAddress.city}, ${currentAddress.state} ${currentAddress.zip}, ${currentAddress.country}`;
  copyText(full);
});

document.getElementById("btn-check-bin").addEventListener("click", runBinLookup);
document.getElementById("bin-input").addEventListener("input", runBinLookup);
for (const chip of document.querySelectorAll("[data-bin-sample]")) {
  chip.addEventListener("click", () => {
    document.getElementById("bin-input").value = chip.getAttribute("data-bin-sample");
    runBinLookup();
  });
}

document.getElementById("dec-input").addEventListener("input", (e) => {
  renderDeclines(e.target.value);
});
for (const chip of document.querySelectorAll("[data-dec-q]")) {
  chip.addEventListener("click", () => {
    const q = chip.getAttribute("data-dec-q");
    document.getElementById("dec-input").value = q;
    renderDeclines(q);
  });
}

generateAddress("OR");
applyLocale();
