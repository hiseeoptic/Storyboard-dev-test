import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import {
  decodeEntities,
  formatVnd,
  isPrivateAddress,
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
  stripHtml,
} from "./link-reader.ts";

const PAGE = `<!doctype html><html><head>
<title>Camera 4G – Shop ABC</title>
<meta property="og:title" content="Camera 4G năng lượng mặt trời &amp; pin 10000mAh">
<meta property="og:description" content='Xem từ xa qua điện thoại, dùng SIM 4G'>
<meta property="og:image" content="/images/cam-front.jpg">
<meta property="og:image" content="https://cdn.shop.vn/cam-side.jpg">
<meta property="og:image" content="https://cdn.shop.vn/logo.png">
<meta name="twitter:image" content="https://cdn.shop.vn/cam-front-2.jpg">
<meta property="og:site_name" content="Shop ABC">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"Shop ABC"},
{"@type":"Product","name":"Camera 4G Solar X1","description":"<p>Camera <b>4G</b> lắp ngoài trời</p>","brand":{"@type":"Brand","name":"Vision"},
"image":["https://cdn.shop.vn/x1-1.jpg",{"@type":"ImageObject","url":"//cdn.shop.vn/x1-2.jpg"}],
"offers":{"@type":"AggregateOffer","lowPrice":"890000","highPrice":"1190000","priceCurrency":"VND"}}]}</script>
</head><body>…</body></html>`;

test("product pages: JSON-LD first, then Open Graph; logos skipped; relative URLs resolved", () => {
  const p = parseProductPage(PAGE, "https://shop.vn/products/camera-x1?ref=1");
  assert.equal(p.title, "Camera 4G Solar X1");
  assert.equal(p.description, "Camera 4G lắp ngoài trời");
  assert.equal(p.brand, "Vision");
  assert.equal(p.price, "890.000₫ – 1.190.000₫");
  assert.equal(p.siteName, "Shop ABC");
  assert.deepEqual(p.images, [
    "https://cdn.shop.vn/x1-1.jpg",
    "https://cdn.shop.vn/x1-2.jpg",
    "https://shop.vn/images/cam-front.jpg",
    "https://cdn.shop.vn/cam-side.jpg",
    "https://cdn.shop.vn/cam-front-2.jpg",
  ]);
});

test("pages without JSON-LD fall back to meta tags and <title>", () => {
  const p = parseProductPage(`<title>Chảo chống dính 28cm</title><meta name="description" content="Chảo đáy từ">`, "https://a.vn/x");
  assert.equal(p.title, "Chảo chống dính 28cm");
  assert.equal(p.description, "Chảo đáy từ");
  assert.deepEqual(p.images, []);
  assert.equal(p.price, "");
});

test("Shopify / Haravan product JSON gives every photo", () => {
  assert.equal(shopProductJsonUrl("https://shop.vn/products/chao-28?variant=1", "<script src='https://cdn.shopify.com/x.js'>"), "https://shop.vn/products/chao-28.js");
  assert.equal(shopProductJsonUrl("https://shop.vn/products/chao-28", "<html>plain</html>"), null);
  assert.equal(shopProductJsonUrl("https://shop.vn/collections/all", "hstatic.net"), null);
  const j = parseShopProductJson({ title: "Chảo 28cm", vendor: "Sun", description: "<p>Đáy từ</p>", images: ["//cdn.shopify.com/a.jpg", "//cdn.shopify.com/b.jpg"], featured_image: "//cdn.shopify.com/a.jpg" }, "https://shop.vn/");
  assert.deepEqual(j.images, ["https://cdn.shopify.com/a.jpg", "https://cdn.shopify.com/b.jpg"]);
  assert.equal(j.description, "Đáy từ");
  const merged = mergeProduct({ title: "", images: ["https://x/1.jpg"] }, { title: "B", images: ["https://x/1.jpg", "https://x/2.jpg"] });
  assert.equal(merged.title, "B");
  assert.deepEqual(merged.images, ["https://x/1.jpg", "https://x/2.jpg"]);
});

test("Shopee ids from long links, /product/ links, query links and encoded redirect pages", () => {
  assert.deepEqual(shopeeIds("https://shopee.vn/Camera-4G-Solar-i.52377417.6309028319?sp_atk=abc"), { shopId: "52377417", itemId: "6309028319" });
  assert.deepEqual(shopeeIds("https://shopee.vn/product/52377417/6309028319"), { shopId: "52377417", itemId: "6309028319" });
  assert.deepEqual(shopeeIds("https://shopee.vn/universal-link?redir=https%3A%2F%2Fshopee.vn%2Fabc-i.111222.333444555"), { shopId: "111222", itemId: "333444555" });
  assert.deepEqual(shopeeIds("https://shopee.vn/x?shopid=1234&itemid=56789"), { shopId: "1234", itemId: "56789" });
  assert.equal(shopeeIds("https://shopee.vn/flash_sale"), null);
});

test("Shopee API: query, signature input, header, offer and errors", () => {
  const q = shopeeOfferQuery({ shopId: "52377417", itemId: "6309028319" });
  assert.match(q, /productOfferV2\(itemId:6309028319,shopId:52377417,limit:1\)/);
  assert.match(q, /offerLink/);
  assert.throws(() => shopeeOfferQuery({ shopId: "1) { x }", itemId: "2" }));
  assert.equal(shopeeShortLinkMutation('https://shopee.vn/a"b'), 'mutation{generateShortLink(input:{originUrl:"https://shopee.vn/a\\"b",subIds:["storyboard"]}){shortLink}}');
  const payload = JSON.stringify({ query: q });
  const base = shopeeSignatureBase("123456", 1577836800, payload, "secret");
  assert.ok(base.startsWith("1234561577836800{") && base.endsWith("}secret"));
  const sig = createHash("sha256").update(base).digest("hex");
  assert.equal(shopeeAuthHeader("123456", 1577836800, sig), `SHA256 Credential=123456, Timestamp=1577836800, Signature=${sig}`);
  const offer = parseShopeeOffer({ data: { productOfferV2: { nodes: [{ productName: "Camera X1", imageUrl: "https://cf.shopee.vn/file/abc", priceMin: "890000", priceMax: "890000", shopName: "Shop", offerLink: "https://s.shopee.vn/AbC", commissionRate: "0.12", ratingStar: "4.8", sales: 321 }] } } });
  assert.deepEqual(offer, { name: "Camera X1", imageUrl: "https://cf.shopee.vn/file/abc", price: "890.000₫", shopName: "Shop", productLink: "", offerLink: "https://s.shopee.vn/AbC", commissionRate: "12%", rating: "4.8", sales: 321 });
  assert.equal(parseShopeeOffer({ data: { productOfferV2: { nodes: [] } } }), null);
  assert.match(shopeeErrorMessage({ errors: [{ message: "x", extensions: { code: 10035 } }] })!, /chưa được Shopee cấp quyền/);
  assert.match(shopeeErrorMessage({ errors: [{ message: "boom", extensions: { code: 99 } }] })!, /Shopee báo lỗi 99: boom/);
  assert.equal(shopeeErrorMessage({ data: {} }), null);
});

test("never fetch private or reserved addresses", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "localhost"]) {
    assert.equal(isPrivateAddress(ip), true, ip);
  }
  for (const ip of ["8.8.8.8", "203.113.131.1", "172.32.0.1", "2404:6800:4005:80a::200e"]) assert.equal(isPrivateAddress(ip), false, ip);
});

test("pasted text, marketplaces, bot walls and text helpers", () => {
  assert.equal(normalizeInputUrl("Mua ở đây nè: https://s.shopee.vn/AbC123 nhé")?.href, "https://s.shopee.vn/AbC123");
  assert.equal(normalizeInputUrl("shop.vn/products/chao")?.href, "https://shop.vn/products/chao");
  assert.equal(normalizeInputUrl("không có link"), null);
  assert.equal(normalizeInputUrl("javascript:alert(1)"), null);
  assert.equal(marketplaceOf("s.shopee.vn"), "shopee");
  assert.equal(marketplaceOf("shope.ee"), "shopee");
  assert.equal(marketplaceOf("vt.tiktok.com"), "tiktok");
  assert.equal(marketplaceOf("www.lazada.vn"), "lazada");
  assert.equal(marketplaceOf("tiki.vn"), "tiki");
  assert.equal(marketplaceOf("shop.vn"), null);
  assert.equal(looksBlocked(403, ""), true);
  assert.equal(looksBlocked(200, "<div>Please complete the captcha</div>"), true);
  assert.equal(looksBlocked(200, PAGE), false);
  assert.equal(decodeEntities("&#7863;&amp;&#x1EA1;&quot;"), "ặ&ạ\"");
  assert.equal(stripHtml("<p>Một</p><p>Hai&nbsp;ba</p><script>x()</script>"), "Một\nHai ba");
  assert.equal(formatVnd("150000"), "150.000₫");
  assert.equal(formatVnd("abc"), "");
});
