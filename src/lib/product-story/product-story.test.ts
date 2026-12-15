import test from "node:test";
import assert from "node:assert/strict";
import {
  EPISODES,
  PAIN_LIBRARY,
  STORY_TEMPLATES,
  SUPPLEMENT_NOTICE,
  defaultProductStory,
  emptyFacts,
  episodeConfig,
  normalizeProductStory,
  normalizeProductStoryAnalysis,
  painLibraryCount,
  productStoryCast,
  productStoryClaimWarnings,
  productStoryDirective,
  productStoryIdea,
  labelProductStoryPosts,
  seriesPlan,
  storyPlan,
  type ProductStoryConfig,
} from "./product-story.ts";
import { PRODUCT_CATEGORIES } from "../product-shoot/catalog.ts";

const camera = (): ProductStoryConfig =>
  normalizeProductStory({
    ...defaultProductStory({
      ...emptyFacts("Camera an ninh 4G ngoài trời"),
      uses: ["Quan sát từ xa qua điện thoại", "Ghi hình vào thẻ nhớ"],
      parts: [{ name: "Khe SIM", image: 0, box: { x: 0.1, y: 0.2, w: 0.2, h: 0.1 } }, { name: "Khe thẻ nhớ", image: 0 }],
      steps: [{ title: "Lắp SIM", action: "Mở nắp, đẩy SIM vào khe SIM" }, { title: "Lắp thẻ nhớ", action: "Đẩy thẻ nhớ vào khe đến khi nghe tách" }],
    }),
    approved: true,
    template: "noi_lo",
    angle: { title: "Mẹ ở quê một mình", audience: "Con gái đi làm xa, mẹ già ở quê", pain: "Gọi mẹ không ai nghe máy", solution: "Lắp camera ở hiên nhà", result: "Mở điện thoại thấy mẹ đang tưới cây" },
    link: "https://example.com/san-pham",
  })!;

test("every clip count from 2 to 8 keeps the hook first and the CTA last, with no gaps", () => {
  for (const t of STORY_TEMPLATES) {
    for (let n = 2; n <= 8; n++) {
      const plan = storyPlan(t.id, n);
      assert.equal(plan[0]!.from, 1, `${t.id} ${n}`);
      assert.equal(plan[plan.length - 1]!.to, n, `${t.id} ${n}`);
      for (let i = 1; i < plan.length; i++) assert.equal(plan[i]!.from, plan[i - 1]!.to + 1, `${t.id} ${n} gap`);
      assert.equal(plan[0]!.beats[0], t.beats[0], `${t.id} ${n} first beat`);
      assert.ok(plan[plan.length - 1]!.beats.includes("cta"), `${t.id} ${n} cta`);
      const beatsSeen = new Set(plan.flatMap((s) => s.beats));
      for (const b of t.beats) assert.ok(beatsSeen.has(b), `${t.id} ${n} keeps ${b}`);
    }
  }
});

test("a longer how-to numbers its steps", () => {
  const plan = storyPlan("huong_dan", 6);
  assert.deepEqual(plan.filter((s) => s.beats[0] === "step").map((s) => s.label_vi), ["Bước 1", "Bước 2", "Bước 3"]);
});

test("the contract carries the approved facts, the angle, honesty rules and the CTA", () => {
  const d = productStoryDirective(camera());
  assert.match(d, /PRODUCT STORY \(HARD\)/);
  assert.match(d, /Quan sát từ xa qua điện thoại/);
  assert.match(d, /Gọi mẹ không ai nghe máy/);
  assert.match(d, /NO FAKE TESTIMONIAL/);
  assert.match(d, /never depict a crime/);
  assert.match(d, /Bấm vào giỏ hàng/);
  assert.match(d, /do not mention any price/);
  assert.doesNotMatch(d, /example\.com/, "the link never goes into the script");
});

test("an offer is only spoken with its end date", () => {
  const withDate = productStoryDirective({ ...camera(), promo: "Giảm 50.000đ", promoUntil: "31/12/2026" });
  assert.match(withDate, /«Giảm 50\.000đ» together with its end date «31\/12\/2026»/);
  const noDate = productStoryDirective({ ...camera(), promo: "Giảm 50.000đ", promoUntil: "" });
  assert.doesNotMatch(noDate, /Giảm 50\.000đ/);
});

test("supplements and cosmetics get their legal guard rails", () => {
  const base = camera();
  const supp = productStoryDirective({ ...base, product: { ...base.product, category: "supplement", name: "Viên uống bổ sung" } });
  assert.ok(supp.includes(SUPPLEMENT_NOTICE));
  const cos = productStoryDirective({ ...base, product: { ...base.product, category: "skincare", name: "Kem dưỡng" } });
  assert.match(cos, /COSMETIC \(HARD\)/);
});

test("hands-only episodes have no cast and say so", () => {
  const guide = episodeConfig(camera(), "guide");
  assert.equal(guide.presence, "hands");
  assert.equal(guide.template, "huong_dan");
  assert.deepEqual(productStoryCast(guide), []);
  const d = productStoryDirective(guide);
  assert.match(d, /HANDS ONLY \(HARD\)/);
  assert.match(d, /Lắp SIM — Mở nắp/);
  assert.match(d, /FRAMING FOR LABELS/);
});

test("the story cast follows the angle (worried daughter + her mother)", () => {
  const cast = productStoryCast(camera());
  assert.equal(cast.length, 2);
  assert.equal(cast[1]!.label, "mẹ");
  assert.ok(cast.every((c) => !c.isChild));
});

test("the series makes 5 core videos (+2 extras) for the same product", () => {
  const series = seriesPlan(camera());
  assert.equal(series.filter((s) => s.core).length, 5);
  assert.equal(series.length, EPISODES.length);
  assert.ok(series.every((s) => s.config.product.name === "Camera an ninh 4G ngoài trời" && s.config.link === "https://example.com/san-pham"));
  assert.equal(series.find((s) => s.kind === "story")!.config.template, "noi_lo");
});

test("normalisation clamps values and rejects a config without a product", () => {
  assert.equal(normalizeProductStory({}), undefined);
  const c = normalizeProductStory({ product: { name: "Chảo chống dính 26cm" }, shots: 99, platform: "myspace", link: "javascript:alert(1)", template: "nope" })!;
  assert.equal(c.shots, 8);
  assert.equal(c.platform, "tiktok");
  assert.equal(c.link, "");
  assert.equal(c.template, "su_co_hai");
  assert.equal(c.product.category, "kitchenware");
  assert.equal(c.approved, false);
});

test("the AI reading is normalised: boxes clamped, angles kept, bad ones dropped", () => {
  const a = normalizeProductStoryAnalysis({
    name: "Camera 4G",
    category: "phone_gadget",
    uses: ["Xem từ xa"],
    parts: [{ name: "Khe SIM", image: 1, box: { x: 0.9, y: 0.5, w: 0.5, h: 0.2 } }, { name: "", image: 0 }],
    angles: [{ title: "A", audience: "B", pain: "C", solution: "D", result: "E", template: "noi_lo" }, { title: "thiếu" }],
  })!;
  assert.equal(a.facts.parts.length, 1);
  assert.ok(Math.abs(a.facts.parts[0]!.box!.w - 0.1) < 1e-9);
  assert.equal(a.angles.length, 1);
  assert.equal(a.angles[0]!.template, "noi_lo");
});

test("posts carry the link, the disclosure and the AI label once", () => {
  const posts = { tiktok: { caption: "Mẹ ở quê có camera rồi." }, youtube_shorts: { description: "" }, facebook_reel: { caption: "x" } };
  labelProductStoryPosts(posts, camera());
  labelProductStoryPosts(posts, camera());
  assert.match(posts.tiktok.caption, /🛒 Link sản phẩm: https:\/\/example\.com\/san-pham/);
  assert.equal(posts.tiktok.caption.match(/affiliate/g)?.length, 1);
  assert.match(posts.tiktok.caption, /AI/);
});

test("risky lines are flagged for the creator", () => {
  const w = productStoryClaimWarnings(["Camera tốt nhất thị trường", "Mình dùng 3 năm rồi", "Trị mụn sau 3 ngày", "Nhìn rõ ghê"]);
  assert.equal(w.length, 3);
});

test("the idea library covers every product category", () => {
  for (const c of PRODUCT_CATEGORIES) assert.ok((PAIN_LIBRARY[c.value]?.length ?? 0) >= 4, c.value);
  assert.ok(painLibraryCount() >= 90);
  assert.ok(productStoryIdea(camera()).includes("🛒 Câu chuyện sản phẩm"));
});
