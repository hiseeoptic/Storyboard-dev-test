// ============================================================
// 🔗 ĐỌC LINK SẢN PHẨM — pure helpers (no network) for "dán link, app tự lấy
// tên, ảnh, mô tả":
//   A) any product page: Open Graph / Twitter meta, JSON-LD Product, and the
//      public product JSON of Shopify / Haravan shops;
//   B) Shopee: the shop id + item id inside any Shopee link (short links are
//      resolved by the server action), the Affiliate Open API query and the
//      signature input.
// The server action does the fetching; everything here is testable offline.
// ============================================================

export interface PageProduct {
  title: string;
  description: string;
  brand: string;
  /** Human-readable price as the page states it (information only — never spoken). */
  price: string;
  siteName: string;
  /** Absolute http(s) image URLs, best first. */
  images: string[];
}

export type Marketplace = "shopee" | "tiktok" | "lazada" | "tiki";

// ---------- small text helpers ----------

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return NAMED[code.toLowerCase()] ?? m;
  });
}

export function stripHtml(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr)>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\f\v ]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

const clean = (s: unknown, max: number) => (typeof s === "string" ? decodeEntities(s).replace(/\s+/g, " ").trim().slice(0, max) : "");

/** "199000" → "199.000₫"; "149000"/"199000" → "149.000₫ – 199.000₫". */
export function formatVnd(min: unknown, max?: unknown): string {
  const f = (v: unknown) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) && n > 0 ? `${n.toLocaleString("vi-VN").replace(/,/g, ".")}₫` : "";
  };
  const a = f(min);
  const b = f(max);
  return a && b && a !== b ? `${a} – ${b}` : a || b;
}

// ---------- A) product pages ----------

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([\w:.-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tag))) out[m[1]!.toLowerCase()] = m[3] ?? m[4] ?? m[5] ?? "";
  return out;
}

function absolute(u: string, base: string): string | null {
  const raw = decodeEntities(u.trim());
  if (!raw || raw.startsWith("data:")) return null;
  try {
    const url = new URL(raw, base);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

const SKIP_IMAGE = /(^|[/_.-])(logo|favicon|icon|sprite|placeholder|blank|pixel|avatar)([/_.-]|$)|\.svg(\?|$)/i;

function imageList(v: unknown): string[] {
  if (!v) return [];
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(imageList);
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    return imageList(o.url ?? o.contentUrl ?? o.src ?? o["@id"]);
  }
  return [];
}

function ldTypes(node: Record<string, unknown>): string[] {
  const t = node["@type"];
  return (Array.isArray(t) ? t : [t]).filter((x): x is string => typeof x === "string").map((x) => x.toLowerCase());
}

/** Every JSON-LD node typed Product / ProductGroup on the page. */
export function jsonLdProducts(html: string): Array<Record<string, unknown>> {
  const found: Array<Record<string, unknown>> = [];
  const visit = (node: unknown, depth: number) => {
    if (!node || depth > 6) return;
    if (Array.isArray(node)) { node.forEach((n) => visit(n, depth + 1)); return; }
    if (typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    if (ldTypes(o).some((t) => t === "product" || t === "productgroup" || t === "individualproduct")) found.push(o);
    for (const key of ["@graph", "mainEntity", "itemListElement", "item", "hasVariant"]) if (o[key]) visit(o[key], depth + 1);
  };
  const re = /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const body = m[1]!.trim().replace(/^<!--|-->$/g, "");
    for (const text of [body, decodeEntities(body)]) {
      try { visit(JSON.parse(text), 0); break; } catch { /* malformed block — try the next form */ }
    }
  }
  return found;
}

function offerPrice(offers: unknown): string {
  const list = Array.isArray(offers) ? offers : offers ? [offers] : [];
  for (const o of list) {
    if (!o || typeof o !== "object") continue;
    const r = o as Record<string, unknown>;
    const cur = String(r.priceCurrency ?? "").toUpperCase();
    const low = r.lowPrice ?? r.price;
    const high = r.highPrice;
    if (low === undefined || low === null || low === "") continue;
    if (!cur || cur === "VND") return formatVnd(low, high);
    return `${low}${high && high !== low ? ` – ${high}` : ""} ${cur}`.trim();
  }
  return "";
}

/** Name, description, brand, price and images from a product page's HTML. */
export function parseProductPage(html: string, baseUrl: string): PageProduct {
  const meta: Record<string, string[]> = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const a = attrs(tag);
    const key = (a.property || a.name || a.itemprop || "").toLowerCase();
    const content = a.content ?? "";
    if (!key || !content) continue;
    (meta[key] ??= []).push(content);
  }
  const first = (...keys: string[]) => {
    for (const k of keys) {
      const v = meta[k]?.find((x) => x.trim());
      if (v) return v;
    }
    return "";
  };
  const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const ld = jsonLdProducts(html)[0];
  const brandLd = ld?.brand;
  const brand = typeof brandLd === "string" ? brandLd : brandLd && typeof brandLd === "object" ? String((brandLd as Record<string, unknown>).name ?? "") : "";

  const images: string[] = [];
  const push = (u: string) => {
    const abs = absolute(u, baseUrl);
    if (abs && !SKIP_IMAGE.test(abs) && !images.includes(abs)) images.push(abs);
  };
  imageList(ld?.image).forEach(push);
  for (const k of ["og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src", "image"]) (meta[k] ?? []).forEach(push);
  for (const tag of html.match(/<link\b[^>]*rel\s*=\s*["']?image_src["']?[^>]*>/gi) ?? []) push(attrs(tag).href ?? "");

  const metaPrice = first("product:price:amount", "og:price:amount");
  const metaCurrency = first("product:price:currency", "og:price:currency").toUpperCase();
  return {
    title: clean(ld?.name, 200) || clean(first("og:title", "twitter:title"), 200) || clean(titleTag, 200),
    description: clean(typeof ld?.description === "string" ? stripHtml(ld.description) : "", 1500) || clean(first("og:description", "description", "twitter:description"), 1500),
    brand: clean(brand, 80),
    price: offerPrice(ld?.offers) || (metaPrice ? (!metaCurrency || metaCurrency === "VND" ? formatVnd(metaPrice) : `${metaPrice} ${metaCurrency}`) : ""),
    siteName: clean(first("og:site_name", "application-name"), 80),
    images: images.slice(0, 12),
  };
}

/** Shopify / Haravan shops expose every product photo at /products/<handle>.js. */
export function shopProductJsonUrl(pageUrl: string, html: string): string | null {
  if (!/cdn\.shopify\.com|Shopify\.theme|myshopify\.com|haravan|hstatic\.net/i.test(html)) return null;
  try {
    const url = new URL(pageUrl);
    const m = url.pathname.match(/\/products\/([^/?#.]+)/);
    return m ? `${url.origin}/products/${m[1]}.js` : null;
  } catch {
    return null;
  }
}

export function parseShopProductJson(json: unknown, baseUrl: string): Partial<PageProduct> {
  if (!json || typeof json !== "object") return {};
  const r = json as Record<string, unknown>;
  const images: string[] = [];
  for (const u of [...imageList(r.featured_image), ...imageList(r.images), ...imageList(Array.isArray(r.media) ? (r.media as unknown[]).map((m) => (m as Record<string, unknown>)?.src) : [])]) {
    const abs = absolute(u, baseUrl);
    if (abs && !images.includes(abs)) images.push(abs);
  }
  return {
    title: clean(r.title, 200),
    description: clean(typeof r.description === "string" ? stripHtml(r.description) : "", 1500),
    brand: clean(r.vendor, 80),
    images: images.slice(0, 12),
  };
}

/** Merge two readings: the first non-empty text wins; images keep order without duplicates. */
export function mergeProduct(a: Partial<PageProduct>, b: Partial<PageProduct>): PageProduct {
  const images: string[] = [];
  for (const u of [...(a.images ?? []), ...(b.images ?? [])]) if (!images.includes(u)) images.push(u);
  return {
    title: a.title || b.title || "",
    description: a.description || b.description || "",
    brand: a.brand || b.brand || "",
    price: a.price || b.price || "",
    siteName: a.siteName || b.siteName || "",
    images: images.slice(0, 12),
  };
}

/** Signs that the page is a bot check, not the product. */
export function looksBlocked(status: number, html: string): boolean {
  if ([401, 403, 429, 503].includes(status)) return true;
  return /captcha|verify you are human|access denied|robot check|cf-challenge|challenge-platform|anti-?bot/i.test(html.slice(0, 20000));
}

// ---------- marketplaces ----------

export function marketplaceOf(host: string): Marketplace | null {
  const h = host.toLowerCase().replace(/^www\./, "");
  if (isShopeeHost(h)) return "shopee";
  if (h === "tiktok.com" || h.endsWith(".tiktok.com")) return "tiktok";
  if (h === "lazada.vn" || h.endsWith(".lazada.vn") || h.endsWith(".lazada.com")) return "lazada";
  if (h === "tiki.vn" || h.endsWith(".tiki.vn") || h === "ti.ki") return "tiki";
  return null;
}

export const MARKET_LABEL: Record<Marketplace, string> = { shopee: "Shopee", tiktok: "TikTok Shop", lazada: "Lazada", tiki: "Tiki" };

// ---------- B) Shopee ----------

export function isShopeeHost(host: string): boolean {
  const h = host.toLowerCase();
  return h === "shopee.vn" || h.endsWith(".shopee.vn") || h === "shope.ee" || h.endsWith(".shope.ee") || h === "shp.ee" || h.endsWith(".shp.ee");
}

export interface ShopeeIds { shopId: string; itemId: string }

/** Shop id + item id from any Shopee product URL (or text holding one, e.g. a redirect page). */
export function shopeeIds(text: string): ShopeeIds | null {
  const tries = [text];
  try { tries.push(decodeURIComponent(text)); } catch { /* not encoded */ }
  try { tries.push(decodeURIComponent(decodeURIComponent(text))); } catch { /* not double-encoded */ }
  for (const t of tries) {
    const a = t.match(/-i\.(\d{3,15})\.(\d{3,20})(?!\d)/);
    if (a) return { shopId: a[1]!, itemId: a[2]! };
    const b = t.match(/shopee\.vn\/product\/(\d{3,15})\/(\d{3,20})(?!\d)/i);
    if (b) return { shopId: b[1]!, itemId: b[2]! };
    const shop = t.match(/[?&]shop_?id=(\d{3,15})(?!\d)/i);
    const item = t.match(/[?&]item_?id=(\d{3,20})(?!\d)/i);
    if (shop && item) return { shopId: shop[1]!, itemId: item[1]! };
  }
  return null;
}

export const SHOPEE_AFFILIATE_ENDPOINT = "https://open-api.affiliate.shopee.vn/graphql";

export function shopeeOfferQuery(ids: ShopeeIds): string {
  if (!/^\d+$/.test(ids.shopId) || !/^\d+$/.test(ids.itemId)) throw new Error("bad ids");
  return `{productOfferV2(itemId:${ids.itemId},shopId:${ids.shopId},limit:1){nodes{itemId shopId productName imageUrl priceMin priceMax shopName productLink offerLink commissionRate ratingStar sales}}}`;
}

export function shopeeShortLinkMutation(originUrl: string): string {
  return `mutation{generateShortLink(input:{originUrl:${JSON.stringify(originUrl)},subIds:["storyboard"]}){shortLink}}`;
}

/** The exact string Shopee hashes (SHA-256, hex): app id + timestamp + request body + secret. */
export function shopeeSignatureBase(appId: string, timestamp: number, payload: string, secret: string): string {
  return `${appId}${timestamp}${payload}${secret}`;
}

export function shopeeAuthHeader(appId: string, timestamp: number, signatureHex: string): string {
  return `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${signatureHex}`;
}

export interface ShopeeOffer {
  name: string;
  imageUrl: string;
  price: string;
  shopName: string;
  productLink: string;
  offerLink: string;
  commissionRate: string;
  rating: string;
  sales: number | null;
}

const SHOPEE_ERRORS: Record<string, string> = {
  "10020": "Khóa API Shopee Affiliate không đúng hoặc đã hết hạn (kiểm tra App ID / Secret và giờ máy chủ).",
  "10030": "Shopee đang giới hạn số lần gọi API — thử lại sau ít phút.",
  "10031": "Shopee từ chối truy cập API với tài khoản này.",
  "10032": "Mã affiliate không hợp lệ.",
  "10033": "Tài khoản affiliate đang bị khóa.",
  "10034": "Tài khoản affiliate nằm trong danh sách hạn chế.",
  "10035": "Tài khoản chưa được Shopee cấp quyền Open API — cần gửi yêu cầu trong trang Shopee Affiliate.",
  "11001": "Shopee báo tham số không hợp lệ (link có thể không phải trang sản phẩm).",
};

export function shopeeErrorMessage(json: unknown): string | null {
  const errors = (json as { errors?: Array<{ message?: string; extensions?: { code?: number | string; message?: string } }> })?.errors;
  if (!Array.isArray(errors) || !errors.length) return null;
  const e = errors[0]!;
  const code = String(e.extensions?.code ?? "");
  return SHOPEE_ERRORS[code] ?? `Shopee báo lỗi${code ? ` ${code}` : ""}: ${clean(e.extensions?.message ?? e.message ?? "không rõ", 200)}`;
}

export function parseShopeeOffer(json: unknown): ShopeeOffer | null {
  const nodes = (json as { data?: { productOfferV2?: { nodes?: unknown[] } } })?.data?.productOfferV2?.nodes;
  const n = Array.isArray(nodes) ? (nodes[0] as Record<string, unknown> | undefined) : undefined;
  if (!n) return null;
  const rate = Number(n.commissionRate);
  return {
    name: clean(n.productName, 200),
    imageUrl: typeof n.imageUrl === "string" && /^https?:\/\//.test(n.imageUrl) ? n.imageUrl : "",
    price: formatVnd(n.priceMin, n.priceMax),
    shopName: clean(n.shopName, 120),
    productLink: typeof n.productLink === "string" ? n.productLink : "",
    offerLink: typeof n.offerLink === "string" && /^https?:\/\//.test(n.offerLink) ? n.offerLink : "",
    commissionRate: Number.isFinite(rate) && rate > 0 ? `${Math.round(rate * 1000) / 10}%` : "",
    rating: clean(n.ratingStar, 10),
    sales: Number.isFinite(Number(n.sales)) ? Number(n.sales) : null,
  };
}

// ---------- safety: never fetch private addresses ----------

/** True for loopback, private, link-local, CGNAT, multicast and reserved addresses (IPv4 and IPv6). */
export function isPrivateAddress(ip: string): boolean {
  const s = ip.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const v4 = s.match(/^(?:::ffff:)?(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19));
  }
  if (s.includes(":")) {
    if (s === "::" || s === "::1") return true;
    if (/^f[cd]/.test(s) || /^fe[89ab]/.test(s) || /^ff/.test(s)) return true;
    const mapped = s.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (mapped) {
      const hi = parseInt(mapped[1]!, 16);
      const lo = parseInt(mapped[2]!, 16);
      return isPrivateAddress(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    return false;
  }
  return true; // not an address we understand — refuse
}

/** Adds https:// when the creator pasted a bare domain; null when it is not a web link. */
export function normalizeInputUrl(raw: string): URL | null {
  const text = raw.trim().match(/https?:\/\/\S+|(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?/i)?.[0] ?? "";
  if (!text) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}
