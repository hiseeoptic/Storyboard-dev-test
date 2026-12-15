"use server";

// ============================================================
// 🔗 "Dán link → app tự lấy tên, ảnh, mô tả" for the product story card.
//   B) Shopee links (also s.shopee.vn / shope.ee short links): when the
//      Shopee Affiliate Open API keys are set (SHOPEE_AFFILIATE_APP_ID,
//      SHOPEE_AFFILIATE_SECRET), the official API gives the name, main photo,
//      price, shop and the creator's own affiliate link.
//   A) Any other page (and Shopee without keys): the page's public product
//      data (JSON-LD, Open Graph, Shopify / Haravan product JSON).
// Safety: http(s) only, standard ports, every redirect hop re-checked, never
// a private / loopback / metadata address, size and time limits, images
// re-encoded server-side. No AI call here (free); the creator then runs
// "AI đọc sản phẩm" on the photos as usual.
// ============================================================
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { createHash } from "node:crypto";
import {
  MARKET_LABEL,
  SHOPEE_AFFILIATE_ENDPOINT,
  looksBlocked,
  marketplaceOf,
  mergeProduct,
  normalizeInputUrl,
  parseProductPage,
  parseShopProductJson,
  parseShopeeOffer,
  shopProductJsonUrl,
  shopeeAuthHeader,
  shopeeErrorMessage,
  shopeeIds,
  shopeeOfferQuery,
  shopeeShortLinkMutation,
  shopeeSignatureBase,
  isPrivateAddress,
  type PageProduct,
  type ShopeeIds,
} from "@/lib/product-story/link-reader";
import type { ActionResult } from "@/types";

export interface ProductLinkImage {
  base64: string;
  source: string;
}

export interface ProductLinkResult {
  source: "shopee_api" | "page";
  url: string;
  title: string;
  description: string;
  brand: string;
  price: string;
  shopName: string;
  images: ProductLinkImage[];
  /** Shopee only: the affiliate link Shopee made for these API keys. */
  affiliateLink: string;
  commissionRate: string;
  notes: string[];
}

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
const MAX_IMAGES = 6;
const IMAGE_BUDGET = 3_000_000; // base64 chars returned to the browser

class LinkError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

async function assertPublic(url: URL): Promise<void> {
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new LinkError("BAD_URL", "Chỉ đọc được link http:// hoặc https://.");
  if (url.username || url.password) throw new LinkError("BAD_URL", "Link có kèm tài khoản/mật khẩu — không đọc.");
  if (url.port && url.port !== "80" && url.port !== "443") throw new LinkError("BAD_URL", "Link dùng cổng lạ — không đọc.");
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host || host === "localhost" || /\.(local|localhost|internal|lan|home)$/.test(host)) throw new LinkError("PRIVATE", "Không đọc địa chỉ nội bộ.");
  let addresses: string[];
  if (isIP(host)) addresses = [host];
  else {
    try {
      addresses = (await lookup(host, { all: true, verbatim: true })).map((a) => a.address);
    } catch {
      throw new LinkError("DNS", "Không tìm thấy trang web này — kiểm tra lại link.");
    }
  }
  if (!addresses.length || addresses.some(isPrivateAddress)) throw new LinkError("PRIVATE", "Không đọc địa chỉ nội bộ.");
}

async function readLimited(res: Response, maxBytes: number): Promise<Buffer> {
  const reader = res.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new LinkError("TOO_BIG", "Trang hoặc ảnh quá lớn.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

interface Fetched {
  url: string;
  chain: string[];
  status: number;
  contentType: string;
  body: Buffer;
}

/** GET with manual redirects (each hop checked), a time limit and a size limit. */
async function safeGet(start: URL, opts: { accept: string; maxBytes: number; timeoutMs: number; readBody?: boolean }): Promise<Fetched> {
  let url = start;
  const chain = [url.href];
  for (let hop = 0; hop < 7; hop++) {
    await assertPublic(url);
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: "manual",
        headers: { "user-agent": UA, accept: opts.accept, "accept-language": "vi-VN,vi;q=0.9,en;q=0.6" },
        signal: AbortSignal.timeout(opts.timeoutMs),
      });
    } catch (err) {
      const timeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
      throw new LinkError(timeout ? "TIMEOUT" : "FETCH", timeout ? "Trang phản hồi quá chậm." : "Không mở được trang này.");
    }
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      await res.body?.cancel().catch(() => undefined);
      if (!location) break;
      let next: URL;
      try { next = new URL(location, url); } catch { break; }
      chain.push(next.href);
      if (next.protocol !== "http:" && next.protocol !== "https:") {
        // An app deep link (shopee://…): stop here, the chain still holds the ids.
        return { url: url.href, chain, status: res.status, contentType: "", body: Buffer.alloc(0) };
      }
      url = next;
      continue;
    }
    const body = opts.readBody === false ? Buffer.alloc(0) : await readLimited(res, opts.maxBytes);
    if (opts.readBody === false) await res.body?.cancel().catch(() => undefined);
    return { url: url.href, chain, status: res.status, contentType: res.headers.get("content-type") ?? "", body };
  }
  throw new LinkError("REDIRECTS", "Link chuyển hướng quá nhiều lần.");
}

async function toJpegBase64(buf: Buffer): Promise<string | null> {
  try {
    const sharp = (await import("sharp")).default;
    const img = sharp(buf, { failOn: "none" }).rotate();
    const meta = await img.metadata();
    if ((meta.width ?? 0) < 200 && (meta.height ?? 0) < 200) return null; // icons, tracking pixels
    const out = await img
      .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 84, mozjpeg: true })
      .toBuffer();
    return out.toString("base64");
  } catch {
    return null;
  }
}

async function downloadImages(urls: string[]): Promise<ProductLinkImage[]> {
  const settled = await Promise.allSettled(
    urls.slice(0, 10).map(async (u) => {
      const res = await safeGet(new URL(u), { accept: "image/avif,image/webp,image/*;q=0.9", maxBytes: 12_000_000, timeoutMs: 10_000 });
      if (res.status !== 200 || !/^image\//i.test(res.contentType)) return null;
      const base64 = await toJpegBase64(res.body);
      return base64 ? { base64, source: u } : null;
    }),
  );
  const out: ProductLinkImage[] = [];
  let used = 0;
  for (const s of settled) {
    if (s.status !== "fulfilled" || !s.value) continue;
    if (out.length >= MAX_IMAGES || used + s.value.base64.length > IMAGE_BUDGET) break;
    out.push(s.value);
    used += s.value.base64.length;
  }
  return out;
}

/** A) the product page itself (+ the Shopify / Haravan product JSON when the shop has one). */
async function readPage(url: URL): Promise<{ product: PageProduct; finalUrl: string; blocked: boolean }> {
  const page = await safeGet(url, { accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", maxBytes: 3_000_000, timeoutMs: 12_000 });
  const html = page.body.toString("utf8");
  if (looksBlocked(page.status, html)) return { product: mergeProduct({}, {}), finalUrl: page.url, blocked: true };
  if (page.status >= 400) throw new LinkError("HTTP", `Trang trả lỗi ${page.status}.`);
  let product = parseProductPage(html, page.url);
  const jsonUrl = shopProductJsonUrl(page.url, html);
  if (jsonUrl) {
    try {
      const j = await safeGet(new URL(jsonUrl), { accept: "application/json", maxBytes: 2_000_000, timeoutMs: 8_000 });
      if (j.status === 200) product = mergeProduct(parseShopProductJson(JSON.parse(j.body.toString("utf8")), page.url), product);
    } catch { /* the page data is enough */ }
  }
  return { product, finalUrl: page.url, blocked: false };
}

async function shopeeGraphql(appId: string, secret: string, query: string): Promise<unknown> {
  const payload = JSON.stringify({ query });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha256").update(shopeeSignatureBase(appId, timestamp, payload, secret)).digest("hex");
  const res = await fetch(process.env.SHOPEE_AFFILIATE_ENDPOINT || SHOPEE_AFFILIATE_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: shopeeAuthHeader(appId, timestamp, signature) },
    body: payload,
    signal: AbortSignal.timeout(12_000),
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new LinkError("SHOPEE_API", `API Shopee trả về dữ liệu lạ (mã ${res.status}).`);
  }
}

/** Shop id + item id: from the link itself, its redirect chain, or the redirect page's text. */
async function resolveShopeeIds(url: URL): Promise<{ ids: ShopeeIds | null; resolved: string }> {
  const direct = shopeeIds(url.href);
  if (direct) return { ids: direct, resolved: url.href };
  try {
    const hop = await safeGet(url, { accept: "text/html,*/*;q=0.5", maxBytes: 600_000, timeoutMs: 10_000 });
    for (const u of [...hop.chain].reverse()) {
      const ids = shopeeIds(u);
      if (ids) return { ids, resolved: u };
    }
    const ids = shopeeIds(hop.body.toString("utf8"));
    return { ids, resolved: hop.url };
  } catch {
    return { ids: null, resolved: url.href };
  }
}

const BLOCKED_HINT = "Hãy lưu 2–4 ảnh sản phẩm từ app (giữ vào ảnh → Lưu, hoặc chụp màn hình) rồi tải lên ở ô \"Ảnh sản phẩm\"; có thể dán mô tả của người bán vào mục \"Thông tin người bán\".";

export async function readProductLink(raw: string): Promise<ActionResult<ProductLinkResult>> {
  const url = normalizeInputUrl(typeof raw === "string" ? raw.slice(0, 2000) : "");
  if (!url) return { success: false, error: "Chưa thấy link hợp lệ — dán link bắt đầu bằng https://", code: "BAD_URL" };
  const notes: string[] = [];
  try {
    const market = marketplaceOf(url.hostname);

    // B) Shopee through the official Affiliate Open API.
    if (market === "shopee") {
      const appId = process.env.SHOPEE_AFFILIATE_APP_ID?.trim();
      const secret = process.env.SHOPEE_AFFILIATE_SECRET?.trim();
      const { ids, resolved } = await resolveShopeeIds(url);
      if (appId && secret) {
        if (!ids) {
          notes.push("Không tìm thấy mã sản phẩm trong link Shopee (có thể là link shop, link video hoặc link khuyến mãi).");
        } else {
          const json = await shopeeGraphql(appId, secret, shopeeOfferQuery(ids));
          const apiError = shopeeErrorMessage(json);
          const offer = apiError ? null : parseShopeeOffer(json);
          if (apiError) notes.push(apiError);
          else if (!offer) notes.push("API Shopee không trả về sản phẩm này (có thể sản phẩm không nằm trong chương trình affiliate).");
          if (offer) {
            let affiliateLink = offer.offerLink;
            if (!affiliateLink) {
              try {
                const short = await shopeeGraphql(appId, secret, shopeeShortLinkMutation(offer.productLink || resolved));
                const link = (short as { data?: { generateShortLink?: { shortLink?: string } } })?.data?.generateShortLink?.shortLink;
                if (typeof link === "string" && /^https?:\/\//.test(link)) affiliateLink = link;
              } catch { /* the creator keeps their own link */ }
            }
            // Best effort: the public page sometimes has more photos; Shopee often blocks it — that is fine.
            let extra: string[] = [];
            try {
              const page = await readPage(new URL(offer.productLink || resolved));
              extra = page.product.images;
            } catch { /* main photo only */ }
            const images = await downloadImages([offer.imageUrl, ...extra].filter(Boolean));
            if (images.length < 2) notes.push("Shopee chỉ cho lấy ảnh chính — nên tải thêm ảnh chi tiết (khe, cổng, nút) để AI đọc và vẽ khung hướng dẫn chính xác.");
            return {
              success: true,
              data: {
                source: "shopee_api",
                url: offer.productLink || resolved,
                title: offer.name,
                description: "",
                brand: "",
                price: offer.price,
                shopName: offer.shopName,
                images,
                affiliateLink,
                commissionRate: offer.commissionRate,
                notes,
              },
            };
          }
        }
      } else {
        notes.push("Chưa cài khóa API Shopee Affiliate trên máy chủ — đang thử đọc trang Shopee trực tiếp (hay bị chặn).");
      }
      // Fall through to the page reading below with the resolved product URL.
      if (resolved !== url.href) {
        try { url.href = new URL(resolved).href; } catch { /* keep the pasted link */ }
      }
    }

    // A) the page itself.
    const page = await readPage(url);
    const label = market ? MARKET_LABEL[market] : "Trang này";
    if (page.blocked) {
      return { success: false, error: `${label} chặn đọc tự động.${notes.length ? ` ${notes.join(" ")}` : ""} ${BLOCKED_HINT}`, code: "BLOCKED" };
    }
    const p = page.product;
    if (!p.title && !p.images.length) {
      return {
        success: false,
        error: `${label} không có sẵn thông tin sản phẩm để đọc (trang cần chạy JavaScript hoặc không phải trang sản phẩm). ${BLOCKED_HINT}`,
        code: "NOT_FOUND",
      };
    }
    const images = await downloadImages(p.images);
    if (!images.length) notes.push("Không tải được ảnh từ trang — hãy tải ảnh lên bằng tay.");
    else if (images.length < 3) notes.push("Trang chỉ có ít ảnh — nên chụp thêm ảnh chi tiết (khe, cổng, nút) để AI đọc và vẽ khung hướng dẫn chính xác.");
    return {
      success: true,
      data: {
        source: "page",
        url: page.finalUrl,
        title: p.title,
        description: p.description,
        brand: p.brand,
        price: p.price,
        shopName: p.siteName,
        images,
        affiliateLink: "",
        commissionRate: "",
        notes,
      },
    };
  } catch (err) {
    const before = notes.length ? `${notes.join(" ")} ` : "";
    if (err instanceof LinkError) return { success: false, error: `${before}${err.message}${err.code === "TIMEOUT" || err.code === "FETCH" || err.code === "DNS" ? ` ${BLOCKED_HINT}` : ""}`, code: `LINK_${err.code}` };
    return { success: false, error: `${before}Không đọc được link này. ${BLOCKED_HINT}`, code: "LINK_FAILED" };
  }
}

/** Whether the Shopee Affiliate keys are set on the server (the card shows a hint when they are not). */
export async function productLinkCapabilities(): Promise<{ shopeeApi: boolean }> {
  return { shopeeApi: Boolean(process.env.SHOPEE_AFFILIATE_APP_ID?.trim() && process.env.SHOPEE_AFFILIATE_SECRET?.trim()) };
}
