// ============================================================
// 🛒 CÂU CHUYỆN SẢN PHẨM — one real product → an honest, gripping affiliate
// story (NỖI ĐAU → GIẢI PHÁP → KẾT QUẢ) and a 5-video series for it.
//
// Flow: the creator uploads product photos → the AI reads them (uses, allowed
// and forbidden claims, visible parts, story angles) → the creator reviews and
// approves → a card config → a HARD contract for the planner (this file) →
// the existing storyboard pipeline (product photos lock the look).
// The video never renders text: labels, steps and prices are drawn by the app
// on the real photos (photo guide) or added in editing.
// ============================================================
import { labelAiSocialPosts } from "../kids/cute-kids.ts";
import {
  CATEGORY_BY_ID,
  detectProductCategory,
  isProductCategoryId,
  type ProductCategoryId,
} from "../product-shoot/catalog.ts";
import {
  ALL_TEMPLATE_IDS,
  BEAT_LABEL,
  DEFAULT_DISCLOSURE,
  EPISODES,
  EPISODE_BY_KIND,
  EPISODE_KINDS,
  PLATFORM_BY_ID,
  PLATFORM_IDS,
  STORY_DEFAULT_SHOTS,
  STORY_MAX_SHOTS,
  STORY_MIN_SHOTS,
  STORY_TEMPLATE_IDS,
  TEMPLATE_BY_ID,
  type EpisodeKind,
  type FaqItem,
  type GuidePart,
  type GuideStep,
  type ProductFacts,
  type ProductStoryConfig,
  type StoryAngle,
  type StoryBeat,
  type StoryTemplateId,
} from "./story-types.ts";

export * from "./story-types.ts";
export { PAIN_LIBRARY, painIdeas, painLibraryCount, searchPainIdeas } from "./pain-library.ts";

// ---------- small helpers ----------

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const list = (v: unknown, max: number, each = 240): string[] =>
  Array.isArray(v) ? [...new Set(v.map((x) => clip(x, each)).filter(Boolean))].slice(0, max) : [];
const num01 = (v: unknown): number | undefined => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : undefined;
};
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

// ---------- the clip plan ----------

export interface StorySlot {
  from: number;
  to: number;
  beats: StoryBeat[];
  label_vi: string;
  purpose_en: string;
}

/**
 * Spread a template's beats over N clips. Fewer clips than beats → neighbouring
 * beats share a clip (the hook stays in clip 1, the CTA in the last clip);
 * more clips than beats → the template's "grow" beats get extra clips.
 */
export function storyPlan(template: StoryTemplateId, shots: number): StorySlot[] {
  const t = TEMPLATE_BY_ID[template] ?? TEMPLATE_BY_ID.su_co_hai;
  const n = Math.max(STORY_MIN_SHOTS, Math.min(STORY_MAX_SHOTS, Math.round(shots) || STORY_DEFAULT_SHOTS));
  const beats = t.beats;
  const groups: StoryBeat[][] = [];
  if (n <= beats.length) {
    for (let i = 0; i < n; i++) {
      const a = Math.floor((i * beats.length) / n);
      const b = Math.floor(((i + 1) * beats.length) / n);
      groups.push(beats.slice(a, Math.max(b, a + 1)));
    }
  } else {
    const extra: Partial<Record<number, number>> = {};
    let left = n - beats.length;
    let round = 0;
    while (left > 0 && round < 8) {
      for (const g of t.grow) {
        if (left <= 0) break;
        const idx = beats.indexOf(g);
        if (idx < 0) continue;
        extra[idx] = (extra[idx] ?? 0) + 1;
        left--;
      }
      round++;
    }
    beats.forEach((beat, i) => {
      groups.push([beat]);
      for (let k = 0; k < (extra[i] ?? 0); k++) groups.push([beat]);
    });
  }
  // Merge consecutive identical single-beat groups into one slot range.
  const slots: StorySlot[] = [];
  groups.forEach((g, i) => {
    const clipNo = i + 1;
    const last = slots[slots.length - 1];
    if (last && last.beats.length === 1 && g.length === 1 && last.beats[0] === g[0] && g[0] !== "step") {
      last.to = clipNo;
      return;
    }
    slots.push({
      from: clipNo,
      to: clipNo,
      beats: g,
      label_vi: g.map((b) => BEAT_LABEL[b].vi).join(" + "),
      purpose_en: g.map((b) => BEAT_LABEL[b].en).join("; then "),
    });
  });
  // Number repeated "step" beats so the guide reads 1, 2, 3…
  let stepNo = 0;
  for (const s of slots) {
    if (s.beats.length === 1 && s.beats[0] === "step") {
      stepNo++;
      s.label_vi = `Bước ${stepNo}`;
      s.purpose_en = `setup/use STEP ${stepNo}: ${BEAT_LABEL.step.en}`;
    }
  }
  return slots;
}

const range = (s: StorySlot) => (s.from === s.to ? `clip ${s.from}` : `clips ${s.from}–${s.to}`);
const rangeVi = (s: StorySlot) => (s.from === s.to ? `shot ${s.from}` : `shot ${s.from}–${s.to}`);

// ---------- the cast ----------

export interface StoryCastMember {
  role: "main" | "partner";
  name: string;
  label: string;
  appearance: string;
  voice: string;
  isChild: boolean;
}

type Gender = "female" | "male";
type PartnerKind = "spouse" | "elder" | "friend" | "child";

const FEMALE_CUE = /\b(me|vo|chi|phu nu|co gai|ban gai|nu|mẹ bỉm|me bim|nang dau|ba bau)\b/;
const MALE_CUE = /\b(bo|ba ay|chong|anh|nam gioi|dan ong|ban trai|ong bo)\b/;
const FEMALE_CATEGORIES: ProductCategoryId[] = ["skincare", "makeup", "fragrance", "jewelry_eyewear", "bags_leather", "kitchenware", "baby_toys", "home_decor", "personal_care"];
const MALE_CATEGORIES: ProductCategoryId[] = ["auto_tools", "watch"];

function mainGender(config: Pick<ProductStoryConfig, "angle" | "product">): Gender {
  const text = ` ${fold(`${config.angle?.audience ?? ""} ${config.angle?.title ?? ""}`)} `;
  if (FEMALE_CUE.test(text) && !MALE_CUE.test(text)) return "female";
  if (MALE_CUE.test(text) && !FEMALE_CUE.test(text)) return "male";
  if (MALE_CATEGORIES.includes(config.product.category)) return "male";
  if (FEMALE_CATEGORIES.includes(config.product.category)) return "female";
  return "female";
}

function partnerKind(config: Pick<ProductStoryConfig, "angle" | "template">): PartnerKind {
  const text = ` ${fold(`${config.angle?.audience ?? ""} ${config.angle?.title ?? ""} ${config.angle?.pain ?? ""}`)} `;
  if (/\b(me gia|bo me|ong ba|nguoi gia|lon tuoi|me o que|bo me o que)\b/.test(text)) return "elder";
  if (/\b(con nho|be |con em|con kén|con ken|tre nho|phu huynh)\b/.test(text) && config.template !== "hoai_nghi") return "child";
  if (/\b(ban be|nhom ban|ban than|dong nghiep|ban minh)\b/.test(text)) return "friend";
  return "spouse";
}

const LOOK: Record<"main" | PartnerKind, Record<Gender, { name: string; label: string; look: string; voice: string; age: string; child?: boolean }>> = {
  main: {
    female: { name: "Lan", label: "nhân vật chính", look: "Vietnamese woman about 30, shoulder-length dark hair, simple everyday clothes that suit the setting", voice: "natural warm adult female voice", age: "about 30" },
    male: { name: "Minh", label: "nhân vật chính", look: "Vietnamese man about 32, short dark hair, simple everyday shirt", voice: "natural friendly adult male voice", age: "about 32" },
  },
  spouse: {
    female: { name: "Hà", label: "vợ", look: "Vietnamese woman about 30, hair tied back, comfortable home clothes", voice: "bright adult female voice", age: "about 30" },
    male: { name: "Tuấn", label: "chồng", look: "Vietnamese man about 33, short hair, t-shirt or home clothes", voice: "easy-going adult male voice", age: "about 33" },
  },
  elder: {
    female: { name: "Bà Hạnh", label: "mẹ", look: "Vietnamese woman about 65, grey hair in a low bun, simple blouse", voice: "warm, slow older female voice", age: "about 65" },
    male: { name: "Ông Sơn", label: "bố", look: "Vietnamese man about 67, white hair, simple shirt", voice: "warm, slow older male voice", age: "about 67" },
  },
  friend: {
    female: { name: "Vy", label: "bạn thân", look: "Vietnamese woman about 28, casual modern clothes", voice: "lively young female voice", age: "about 28" },
    male: { name: "Nam", label: "bạn thân", look: "Vietnamese man about 28, casual modern clothes", voice: "lively young male voice", age: "about 28" },
  },
  child: {
    female: { name: "Bé Na", label: "con gái", look: "Vietnamese girl about 6, short hair, home clothes", voice: "a real 6-year-old girl's voice", age: "about 6", child: true },
    male: { name: "Bé Bin", label: "con trai", look: "Vietnamese boy about 6, short hair, home clothes", voice: "a real 6-year-old boy's voice", age: "about 6", child: true },
  },
};

/** The people on screen (empty in hands-only videos). */
export function productStoryCast(config: Pick<ProductStoryConfig, "presence" | "template" | "angle" | "product" | "names">): StoryCastMember[] {
  if (config.presence !== "people") return [];
  const g = mainGender(config);
  const main = LOOK.main[g];
  const cast: StoryCastMember[] = [{
    role: "main",
    name: clip(config.names?.main, 30) || main.name,
    label: main.label,
    appearance: main.look,
    voice: main.voice,
    isChild: false,
  }];
  const t = TEMPLATE_BY_ID[config.template] ?? TEMPLATE_BY_ID.su_co_hai;
  if (t.cast === 2) {
    const kind = partnerKind(config);
    const pg: Gender = kind === "spouse" ? (g === "female" ? "male" : "female") : kind === "elder" ? "female" : g;
    const p = LOOK[kind][pg];
    cast.push({
      role: "partner",
      name: clip(config.names?.partner, 30) || p.name,
      label: p.label,
      appearance: p.look,
      voice: p.voice,
      isChild: !!p.child,
    });
  }
  return cast;
}

// ---------- CTA, rules ----------

export function spokenCta(config: Pick<ProductStoryConfig, "cta" | "platform">): string {
  return clip(config.cta, 200) || PLATFORM_BY_ID[config.platform]?.cta_vi || PLATFORM_BY_ID.tiktok.cta_vi;
}

export const SUPPLEMENT_NOTICE = "Thực phẩm này không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.";
const COSMETIC_CATEGORIES: ProductCategoryId[] = ["skincare", "makeup", "personal_care", "fragrance"];

function categoryRules(category: ProductCategoryId): string[] {
  const rules: string[] = [];
  if (category === "supplement") {
    rules.push(`- HEALTH SUPPLEMENT (HARD): never say or imply that it prevents, treats or cures any disease, never compare it with medicine, never show a sick person getting well. The last clip's voice says exactly: «${SUPPLEMENT_NOTICE}»`);
  }
  if (COSMETIC_CATEGORIES.includes(category)) {
    rules.push("- COSMETIC (HARD): no treatment words (trị, chữa, điều trị, khỏi, đặc trị, hết mụn/nám vĩnh viễn); no medical results; skin and body changes are subtle, gradual and never shown as an instant before/after.");
  }
  if (category === "baby_toys") {
    rules.push("- BABY & TOYS (HARD): a child is always supervised by an adult, never in danger, never with small parts near the mouth; state an age suitability only if it is printed on the package or given by the seller.");
  }
  if (category === "food" || category === "beverage") {
    rules.push("- FOOD & DRINK: no health or medical claims; hygienic, realistic food handling; the food looks appetising but real (no impossible steam, gloss or portion).");
  }
  return rules;
}

// ---------- brief (Vietnamese, for the form) ----------

const EPISODE_LINE: Record<EpisodeKind, string> = {
  story: "Video câu chuyện: nỗi đau → giải pháp → kết quả",
  unbox: "Video mở hộp & cận cảnh (chỉ thấy tay)",
  guide: "Video hướng dẫn dùng nhanh (chỉ thấy tay, khung chỉ dẫn do app vẽ lên ảnh thật)",
  compare: "Video so sánh cách cũ – cách mới",
  faq: "Video hỏi nhanh – đáp gọn",
  skeptic: "Video người hoài nghi đổi ý",
  day: "Video một ngày dùng thật",
};

const durationVi = (shots: number) => `${shots * 10} giây`;

export function productStoryIdea(config: ProductStoryConfig): string {
  const p = config.product;
  const t = TEMPLATE_BY_ID[config.template];
  const plan = storyPlan(config.template, config.shots);
  const cast = productStoryCast(config);
  const a = config.angle;
  return [
    `🛒 Câu chuyện sản phẩm — ${EPISODE_LINE[config.episode]}.`,
    `Sản phẩm: ${p.name}${p.oneLine ? ` — ${p.oneLine}` : ""}.`,
    p.uses.length ? `Công dụng đã duyệt: ${p.uses.join("; ")}.` : "",
    p.claims.length ? `Được phép nói: ${p.claims.join("; ")}.` : "Không có câu quảng cáo nào được duyệt thêm — chỉ cho thấy công dụng bằng hình ảnh.",
    p.prohibited.length ? `Không được nói: ${p.prohibited.join("; ")}.` : "",
    a ? `Góc kể: ${a.title} — người xem: ${a.audience}.` : "",
    a ? `😣 Nỗi đau: ${a.pain}${a.agitate ? ` (${a.agitate})` : ""}. 💡 Giải pháp: ${a.solution}. 🎉 Kết quả: ${a.result}.${a.hook ? ` Hook: ${a.hook}` : ""}` : "",
    `Kiểu kể: ${t.emoji} ${t.vi}. ${config.shots} shot × 10 giây = ${durationVi(config.shots)}.`,
    `Cấu trúc: ${plan.map((s) => `${s.label_vi} (${rangeVi(s)})`).join(" → ")}.`,
    cast.length ? `Nhân vật: ${cast.map((c) => `${c.name} (${c.label})`).join(", ")}.` : "Chỉ thấy tay thao tác, không lộ mặt; lời dẫn kể chuyện.",
    config.episode === "guide" && p.steps.length ? `Các bước: ${p.steps.map((s, i) => `${i + 1}) ${s.title}: ${s.action}`).join(" ")}` : "",
    config.episode === "faq" && p.faq.length ? `Câu hỏi: ${p.faq.slice(0, 2).map((f) => `“${f.q}” → ${f.a}`).join(" | ")}` : "",
    `Kêu gọi cuối video: “${spokenCta(config)}”`,
    config.promo && config.promoUntil ? `Ưu đãi (nói đúng nguyên văn, kèm hạn): ${config.promo} — đến ${config.promoUntil}.` : "",
    config.request.trim() ? `Ghi chú thêm: ${config.request.trim()}` : "",
    `Giọng ${config.dialect === "south" ? "miền Nam" : "miền Bắc"}; quay ${config.filming === "phone" ? "kiểu điện thoại, gần gũi" : "kiểu điện ảnh"}; không viết chữ lên hình; bài đăng gắn nhãn quảng cáo + nhãn AI.`,
  ].filter(Boolean).join("\n");
}

// ---------- the hard contract (English, like the other directives) ----------

function factsBlock(p: ProductFacts): string[] {
  const line = (label: string, values: string[], empty = "none supplied") => `  · ${label}: ${values.length ? values.join("; ") : empty}`;
  return [
    `- THE REAL PRODUCT (creator-approved facts — the ONLY authority): ${p.name}${p.oneLine ? ` — ${p.oneLine}` : ""} (category: ${CATEGORY_BY_ID[p.category]?.label_en ?? "product"}).`,
    line("Real uses", p.uses),
    line("Claims allowed to be said", p.claims, "none — show the use, do not state benefits in words beyond the real uses"),
    line("Claims that must NOT be said or implied", p.prohibited),
    line("Visible identity", p.features),
    line("Physical handling", p.handling),
    line("Filmable demo actions", p.demos),
    line("Real-use places", p.environments),
    line("Safety / uncertainty", p.safety),
    `  · Reference lock: ${p.lock || "match the attached product photos exactly — shape, colour, logo, parts, packaging and scale"}`,
  ];
}

function episodeRules(config: ProductStoryConfig): string[] {
  const p = config.product;
  switch (config.episode) {
    case "unbox":
      return ["- UNBOXING: follow the real physical order (closed package → opening → lifting out → details → a first simple use). Only items visible in the photos may come out of the box — never invent accessories, manuals, gifts or extra colours. Genuine, calm first reactions; no scripted fake amazement."];
    case "guide":
      return [
        p.steps.length
          ? `- HOW-TO STEPS (in this order, one per step clip): ${p.steps.map((s, i) => `${i + 1}) ${s.title} — ${s.action}${s.part ? ` [part: ${s.part}]` : ""}`).join(" ")}`
          : "- HOW-TO STEPS: derive 2–3 simple steps ONLY from the visible parts and the approved uses; never invent settings, apps, menus, passwords or specifications.",
        p.parts.length ? `- PARTS TO SHOW CLEARLY: ${p.parts.map((x) => `${x.name}${x.purpose ? ` (${x.purpose})` : ""}`).join("; ")}.` : "",
        "- FRAMING FOR LABELS: in every step clip the relevant part is large, front-on, sharp and well lit, and the hands hold still for about 2 seconds after the action, so the app can draw a highlight box and a label on that frame. Keep plain negative space on one side.",
        "- The narrator says each step in one short sentence (\"Bước 1: …\"). No phone-app screens with readable text are shown — if an app is needed, the phone screen faces away or is out of focus.",
      ].filter(Boolean);
    case "faq":
      return [
        p.faq.length
          ? `- QUESTIONS TO ANSWER (read the question aloud, then SHOW the answer): ${p.faq.slice(0, 3).map((f) => `«${f.q}» → ${f.a}`).join(" | ")}`
          : "- QUESTION: pick the most common practical question about this product and answer it ONLY from the approved facts; if the facts do not answer it, say to check the seller's specifications.",
        "- The question is spoken by a character (\"Nhiều bạn hỏi…\"); never shown as on-screen text.",
      ];
    case "compare":
      return ["- FAIR COMPARISON: the old way is shown honestly (no sabotage, no exaggerated failure), same task, same conditions; never name or show another brand; the difference is what the real product does."];
    case "skeptic":
      return ["- THE SCEPTIC: affectionate, light teasing — never humiliating; the change of mind comes from seeing the real use, not from a speech."];
    case "day":
      return ["- ONE REAL DAY: the product appears in natural moments of an ordinary day; it is part of life, not the centre of every frame; one moment where it clearly helps."];
    default:
      return [];
  }
}

export function productStoryDirective(raw: ProductStoryConfig | null | undefined): string {
  const config = normalizeProductStory(raw);
  if (!config) return "";
  const p = config.product;
  const t = TEMPLATE_BY_ID[config.template];
  const plan = storyPlan(config.template, config.shots);
  const cast = productStoryCast(config);
  const seconds = config.shots * 10;
  const a = config.angle;
  const hands = config.presence === "hands";
  const firstProduct = config.template === "ket_qua_truoc" || config.template === "mo_hop" || config.template === "huong_dan" || config.template === "so_sanh"
    ? "clip 1 (it opens on the product or its result)"
    : "the last 3 seconds of clip 1 at the latest (a clear glimpse — on the table, in a delivery box, in a hand) and fully in clip 2";
  const cta = spokenCta(config);
  return [
    `PRODUCT STORY (HARD): "Câu chuyện sản phẩm" — an honest affiliate video of ${config.shots} clips × 10 s = ${seconds} s for ONE real product. Episode: ${EPISODE_BY_KIND[config.episode].vi}. Story shape: ${t.en} — NỖI ĐAU (a real problem) → GIẢI PHÁP (the product doing what it really does) → KẾT QUẢ (an observable result the real product can give). The viewer must recognise themselves in the first 3 seconds and understand exactly what the product is and does.`,
    ...factsBlock(p),
    a
      ? `- THE ANGLE: audience — ${a.audience}. Pain — ${a.pain}${a.agitate ? `; it gets worse — ${a.agitate}` : ""}. Solution — ${a.solution}. Result — ${a.result}.${a.hook ? ` Opening line idea: ${a.hook}` : ""}${a.emotion ? ` Feeling: ${a.emotion}.` : ""} Keep every beat inside the approved uses above; if the angle says more than the facts, the facts win.`
      : "- THE ANGLE: choose the most relatable everyday problem this product really solves for its most likely buyer.",
    cast.length
      ? `- CAST (exact names, every clip): ${cast.map((c) => `${c.name} = ${c.label} (${c.isChild ? "child, " : ""}voice: ${c.voice})`).join("; ")}. Ordinary present-day Vietnamese people; restrained, real acting.`
      : "- HANDS ONLY (HARD): only hands, wrists and forearms appear — never a face, head or full body; one consistent pair of hands (same skin tone, nails, sleeves) in every clip; the voice is an off-screen narrator speaking like a friendly creator.",
    `- CLIP PLAN: ${plan.map((s) => `${range(s)} = ${s.label_vi.toUpperCase()} — ${s.purpose_en}`).join(" · ")}. One clear beat per clip; each clip ends on a state that leads into the next.`,
    `- PRODUCT ON SCREEN: visible by ${firstProduct}; it must match the attached photos EXACTLY (shape, colour, logo, buttons, slots, packaging, scale). Never redesign it, never add parts, colours, sizes, accessories or bundle items that are not in the photos.`,
    "- HONEST RESULTS (HARD): show only what the real product can do, in real time — no instant miracles, no time-compressed before/after, no impossible effect, steam, glow or transformation. No invented numbers (sales, ratings, percentages, durations, capacity, warranty, certifications) and no prices unless given below. No \"best / number one / 100% / guaranteed / forever\" words. Never name, show or disparage another brand.",
    "- NO FAKE TESTIMONIAL (HARD): this is a dramatised situation — nobody claims long personal experience (\"mình dùng 2 năm rồi\"), nobody guarantees results, no fake reviews or star ratings. Short genuine reactions to what we SEE on screen are fine (\"Ơ, được thật này!\").",
    "- RESPECTFUL PAIN: relatable and light; no humiliation, no body-shaming, no fear-mongering; never depict a crime, a burglar, violence, an accident or danger — a worry may only be implied (a look, a missed call, a quiet house).",
    ...categoryRules(p.category),
    ...episodeRules(config),
    hands
      ? `- VOICE: the narrator speaks short natural Vietnamese lines (${config.dialect === "south" ? "Southern accent" : "Northern accent"}), at most two short sentences per 10-second clip; say the product name at most twice in the whole video.`
      : `- DIALOGUE: natural spoken Vietnamese with the right address terms${config.dialect === "south" ? "; Southern accent and particles (\"dạ\", \"nha\", \"hông\")" : "; Northern accent"}; at most three short turns per 10-second clip; ${config.voice === "narrator" ? "a narrator carries the story with only a few on-camera lines" : config.voice === "both" ? "characters talk and a brief narrator voice-over opens or closes" : "characters carry the story — no narrator"}; say the product name at most twice in the whole video.`,
    `- CALL TO ACTION: once, in the last clip, warm and natural — «${cta}». Never read a link or a URL aloud.`,
    config.promo && config.promoUntil
      ? `- OFFER: if mentioned, say it exactly as «${config.promo}» together with its end date «${config.promoUntil}»; no other price, discount or urgency.`
      : "- OFFER: do not mention any price, discount, flash sale or deadline (none was given with an end date).",
    "- NO TEXT ON SCREEN: never render words, prices, labels, steps, logos you invent or subtitles as video text (AI text is unreliable). Keep clean negative space in the CTA clip; the app/editor adds the text and the photo guide.",
    "- PLACES: at most three real-use locations that suit the product; write each in location_blueprints and reuse it so it looks identical every time.",
    config.filming === "phone"
      ? "- FILMING: a creator's handheld smartphone look — natural light, close and steady, real home/street sound."
      : "- FILMING: clean, warm commercial-cinematic look — motivated light, medium and close shots, a crisp product hero frame before the CTA.",
    "- SOCIAL POSTS: the caption tells the story in one or two lines, names the product once, carries one question to the viewer, the advertising/affiliate disclosure and the AI-generated label.",
    clip(config.request, 600) ? `- CREATOR NOTES: ${clip(config.request, 600)}` : "",
  ].filter(Boolean).join("\n");
}

export function productStoryRoomSeed(config: ProductStoryConfig): string {
  return [
    productStoryIdea(config),
    `Yêu cầu: video đúng ${config.shots} shot × 10 giây, chia theo kế hoạch trên.`,
    "Chỉ nói đúng công dụng và câu quảng cáo đã duyệt; không bịa số liệu, giá, đánh giá, thời gian dùng; không lời chứng thực giả; không nêu tên hay chê thương hiệu khác.",
    "Kết quả phải là điều sản phẩm thật làm được, diễn ra trong thời gian thật. Không dựng cảnh tội phạm, tai nạn, bạo lực. Không viết chữ lên hình.",
  ].join("\n");
}

// ---------- the 5-video series ----------

/** The config for another episode of the same product (same facts, link, voice and platform). */
export function episodeConfig(base: ProductStoryConfig, kind: EpisodeKind, storyTemplate?: StoryTemplateId): ProductStoryConfig {
  const spec = EPISODE_BY_KIND[kind] ?? EPISODE_BY_KIND.story;
  const template: StoryTemplateId = spec.template === "pick"
    ? (storyTemplate && STORY_TEMPLATE_IDS.includes(storyTemplate) ? storyTemplate : base.angle?.template && STORY_TEMPLATE_IDS.includes(base.angle.template) ? base.angle.template : "su_co_hai")
    : spec.template;
  return { ...base, episode: kind, template, presence: spec.presence, shots: spec.shots };
}

export interface SeriesItem {
  kind: EpisodeKind;
  emoji: string;
  title: string;
  desc: string;
  core: boolean;
  config: ProductStoryConfig;
}

/** "1 sản phẩm → 5 video" (+2 optional extras). */
export function seriesPlan(base: ProductStoryConfig): SeriesItem[] {
  return EPISODES.map((e) => ({
    kind: e.kind,
    emoji: e.emoji,
    title: e.vi,
    desc: e.desc_vi,
    core: e.core,
    config: episodeConfig(base, e.kind, base.episode === "story" ? base.template : undefined),
  }));
}

/** The advertising sub-type the generator uses for an episode. */
export function episodeSubtype(kind: EpisodeKind): string {
  return (EPISODE_BY_KIND[kind] ?? EPISODE_BY_KIND.story).subtype;
}

// ---------- posts ----------

export function labelProductStoryPosts(
  posts: Parameters<typeof labelAiSocialPosts>[0],
  raw: ProductStoryConfig | null | undefined,
): void {
  if (!posts) return;
  const config = normalizeProductStory(raw);
  const extra = [
    config?.product.category === "supplement" ? SUPPLEMENT_NOTICE : "",
    config?.link ? `🛒 Link sản phẩm: ${config.link}` : "",
    config?.disclosure || DEFAULT_DISCLOSURE,
  ].filter(Boolean);
  const add = (s: string | undefined) => {
    let out = s?.trim() ?? "";
    for (const line of extra) if (!out.includes(line)) out = [out, line].filter(Boolean).join("\n");
    return out;
  };
  if (posts.tiktok) posts.tiktok.caption = add(posts.tiktok.caption);
  if (posts.youtube_shorts) posts.youtube_shorts.description = add(posts.youtube_shorts.description);
  if (posts.facebook_reel) posts.facebook_reel.caption = add(posts.facebook_reel.caption);
  labelAiSocialPosts(posts);
}

// ---------- risky words in what is said ----------

const RISKY: Array<[RegExp, string]> = [
  [/tốt nhất|số\s*1\b|số một|hàng đầu|duy nhất|nhất thị trường/i, "so sánh tuyệt đối (\"tốt nhất\", \"số 1\", \"duy nhất\") — cần có bằng chứng, nên bỏ"],
  [/100\s*%|cam kết|bảo đảm|đảm bảo|chắc chắn (sẽ|có)/i, "lời hứa tuyệt đối (\"100%\", \"cam kết\", \"đảm bảo\")"],
  [/vĩnh viễn|mãi mãi|trọn đời/i, "lời hứa vĩnh viễn"],
  [/(?:^|[^\p{L}])(trị|chữa|điều trị|khỏi bệnh|đặc trị|chữa khỏi)(?=[^\p{L}]|$)/iu, "từ ngữ điều trị bệnh — mỹ phẩm/thực phẩm không được nói"],
  [/dùng (được )?\d+\s*(năm|tháng)|mình dùng (lâu|mấy năm)/i, "lời chứng thực thời gian dùng — nhân vật AI không thể đã dùng thật"],
  [/giảm giá \d+|chỉ còn \d+|flash ?sale|hôm nay thôi|duy nhất hôm nay/i, "giá / khuyến mãi / hối thúc — chỉ nói khi người bán đưa và có ngày hết hạn"],
];

/** Lines the creator should look at before posting (Vietnamese notes). */
export function productStoryClaimWarnings(lines: Array<string | null | undefined>, raw?: ProductStoryConfig | null): string[] {
  const config = raw ? normalizeProductStory(raw) : undefined;
  const promo = config?.promo ? fold(config.promo) : "";
  const out: string[] = [];
  for (const line of lines) {
    const text = (line ?? "").trim();
    if (!text) continue;
    for (const [re, why] of RISKY) {
      if (!re.test(text)) continue;
      if (promo && /giảm giá|chỉ còn|flash|hôm nay/i.test(text) && fold(text).includes(promo.slice(0, 12))) continue;
      out.push(`⚠️ "${text.slice(0, 90)}" — ${why}.`);
      break;
    }
  }
  return [...new Set(out)].slice(0, 8);
}

// ---------- normalisation ----------

function partsOf(v: unknown): GuidePart[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 10).map((x) => {
    const r = (x ?? {}) as Record<string, unknown>;
    const b = (r.box ?? {}) as Record<string, unknown>;
    const bx = num01(b.x), by = num01(b.y), bw = num01(b.w), bh = num01(b.h);
    const box = bx !== undefined && by !== undefined && bw && bh ? { x: bx, y: by, w: Math.min(bw, 1 - bx), h: Math.min(bh, 1 - by) } : undefined;
    return {
      name: clip(r.name, 80),
      ...(clip(r.purpose, 160) ? { purpose: clip(r.purpose, 160) } : {}),
      image: Math.max(0, Math.min(5, Math.round(Number(r.image)) || 0)),
      ...(box && box.w > 0.01 && box.h > 0.01 ? { box } : {}),
    };
  }).filter((p) => p.name);
}

function stepsOf(v: unknown): GuideStep[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 6).map((x) => {
    const r = (x ?? {}) as Record<string, unknown>;
    return { title: clip(r.title, 80), action: clip(r.action, 240), ...(clip(r.part, 80) ? { part: clip(r.part, 80) } : {}) };
  }).filter((s) => s.title && s.action);
}

function faqOf(v: unknown): FaqItem[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 6).map((x) => {
    const r = (x ?? {}) as Record<string, unknown>;
    return { q: clip(r.q, 200), a: clip(r.a, 300) };
  }).filter((f) => f.q && f.a);
}

export function normalizeFacts(raw: unknown): ProductFacts | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const name = clip(r.name, 160);
  if (!name) return undefined;
  const category = isProductCategoryId(r.category) ? r.category : detectProductCategory(name, clip(r.oneLine, 300));
  return {
    name,
    category,
    oneLine: clip(r.oneLine, 300),
    uses: list(r.uses, 10),
    claims: list(r.claims, 10),
    prohibited: list(r.prohibited, 12),
    features: list(r.features, 12),
    handling: list(r.handling, 8),
    demos: list(r.demos, 8),
    environments: list(r.environments, 6),
    safety: list(r.safety, 6),
    lock: clip(r.lock, 500),
    parts: partsOf(r.parts),
    steps: stepsOf(r.steps),
    faq: faqOf(r.faq),
  };
}

export function normalizeAngle(raw: unknown, i = 0): StoryAngle | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const pain = clip(r.pain, 300);
  const solution = clip(r.solution, 300);
  const result = clip(r.result, 300);
  if (!pain || !solution || !result) return undefined;
  const template = ALL_TEMPLATE_IDS.includes(r.template as StoryTemplateId) ? (r.template as StoryTemplateId) : undefined;
  return {
    id: clip(r.id, 60) || `angle_${i + 1}`,
    title: clip(r.title, 120) || pain.slice(0, 60),
    audience: clip(r.audience, 160),
    pain,
    ...(clip(r.agitate, 300) ? { agitate: clip(r.agitate, 300) } : {}),
    solution,
    result,
    ...(clip(r.hook, 200) ? { hook: clip(r.hook, 200) } : {}),
    ...(template ? { template } : {}),
    ...(clip(r.emotion, 60) ? { emotion: clip(r.emotion, 60) } : {}),
  };
}

export function normalizeProductStory(raw: unknown): ProductStoryConfig | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const product = normalizeFacts(r.product);
  if (!product) return undefined;
  const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);
  const episode = pick(r.episode, EPISODE_KINDS, "story");
  const spec = EPISODE_BY_KIND[episode];
  const fallbackTemplate: StoryTemplateId = spec.template === "pick" ? "su_co_hai" : spec.template;
  const template = pick(r.template, ALL_TEMPLATE_IDS, fallbackTemplate);
  const names = (r.names && typeof r.names === "object" ? r.names : {}) as Record<string, unknown>;
  return {
    product,
    approved: r.approved === true,
    ...(normalizeAngle(r.angle) ? { angle: normalizeAngle(r.angle)! } : {}),
    episode,
    template,
    presence: pick(r.presence, ["people", "hands"] as const, spec.presence),
    shots: Math.max(STORY_MIN_SHOTS, Math.min(STORY_MAX_SHOTS, Math.round(Number(r.shots)) || spec.shots)),
    platform: pick(r.platform, PLATFORM_IDS, "tiktok"),
    cta: clip(r.cta, 200),
    promo: clip(r.promo, 160),
    promoUntil: clip(r.promoUntil, 40),
    link: /^https?:\/\/\S+$/i.test(clip(r.link, 500)) ? clip(r.link, 500) : "",
    dialect: pick(r.dialect, ["north", "south"] as const, "north"),
    filming: pick(r.filming, ["phone", "cinematic"] as const, "phone"),
    voice: pick(r.voice, ["dialogue", "narrator", "both"] as const, "dialogue"),
    names: { ...(clip(names.main, 30) ? { main: clip(names.main, 30) } : {}), ...(clip(names.partner, 30) ? { partner: clip(names.partner, 30) } : {}) },
    disclosure: clip(r.disclosure, 200) || DEFAULT_DISCLOSURE,
    request: clip(r.request, 2000),
  };
}

export function defaultProductStory(product: ProductFacts): ProductStoryConfig {
  return {
    product,
    approved: false,
    episode: "story",
    template: "su_co_hai",
    presence: "people",
    shots: STORY_DEFAULT_SHOTS,
    platform: "tiktok",
    cta: "",
    promo: "",
    promoUntil: "",
    link: "",
    dialect: "north",
    filming: "phone",
    voice: "dialogue",
    names: {},
    disclosure: DEFAULT_DISCLOSURE,
    request: "",
  };
}

export function emptyFacts(name = ""): ProductFacts {
  return {
    name,
    category: name ? detectProductCategory(name) : "general",
    oneLine: "",
    uses: [],
    claims: [],
    prohibited: [],
    features: [],
    handling: [],
    demos: [],
    environments: [],
    safety: [],
    lock: "",
    parts: [],
    steps: [],
    faq: [],
  };
}

// ---------- the AI reading of the product photos ----------

export interface ProductStoryAnalysisInput {
  product_name?: string;
  description?: string;
  verified_uses?: string;
  verified_claims?: string;
  seller_specs?: string;
  images?: string[];
}

export interface ProductStoryAnalysis {
  facts: ProductFacts;
  angles: StoryAngle[];
  confidence: number;
}

const CATEGORY_IDS = [
  "watch", "jewelry_eyewear", "fragrance", "skincare", "makeup", "personal_care", "fashion_apparel", "footwear", "bags_leather",
  "phone_gadget", "audio", "computer_accessory", "home_appliance", "kitchenware", "food", "beverage", "supplement", "home_decor",
  "baby_toys", "sports_outdoor", "auto_tools", "pet", "general",
];

export function buildProductStoryAnalysisPrompt(input: ProductStoryAnalysisInput): string {
  return `You read photos of ONE real product for a Vietnamese affiliate creator and return ONE compact JSON object only. Every human-readable value is written in natural Vietnamese.

CREATOR-PROVIDED AUTHORITY
- Product name: ${clip(input.product_name, 300) || "unspecified"}
- Description: ${clip(input.description, 3000) || "none"}
- Verified uses: ${clip(input.verified_uses, 3000) || "none"}
- Verified advertising claims: ${clip(input.verified_claims, 3000) || "none"}
- Seller specifications: ${clip(input.seller_specs, 3000) || "none"}

RULES
1. Describe only what is visible or supplied. Never invent capacity, size, ingredients, materials grade, battery life, resolution, range, warranty, certification, price or performance numbers.
2. "uses" = what this product is really for (visible design + supplied notes). Mark uncertainty in "safety" rather than guessing.
3. "claims" = ONLY claims the creator supplied or plainly visible facts. "prohibited" = tempting but unsupported claims (superlatives, health/medical, numbers, guarantees) the script must not say.
4. "parts" = visible functional parts a buyer must find (slots, ports, buttons, switches, lids, filters, reset holes, QR stickers, battery covers…). For each: Vietnamese name, purpose, the 0-based index of the photo that shows it best, and an approximate normalised box {x,y,w,h} (0..1, top-left origin) around it on that photo. Omit "box" if you are not reasonably sure where it is. Max 8.
5. "steps" = 2–5 short setup/use steps a buyer follows, ONLY when they follow from the visible parts or the supplied notes (e.g. insert the SIM card into the SIM slot). Otherwise return [].
6. "faq" = 3–5 questions buyers really ask about this kind of product; answers ONLY from the facts; when the facts do not answer, the answer says to check the seller's specifications.
7. "angles" = 6–8 DIFFERENT story angles for short videos: each a real, recognisable everyday problem of a specific Vietnamese audience that THIS product really solves (pain → solution → observable result). Vary the audience, the setting and the emotion (funny, warm, relief, pride). Each angle picks the best "template" from: su_co_hai (small funny mishap), ket_qua_truoc (result first), noi_lo (quiet worry → peace of mind), so_sanh (old way vs new way), hoai_nghi (sceptic won over), tra_loi (answer a viewer question). "hook" is a short spoken opening line in Vietnamese (no exaggeration). Never use fear of crime/violence/accidents as a hook; never promise health or medical results.
8. "category" is one of: ${CATEGORY_IDS.join(", ")}.
9. "lock" is one English sentence telling an image model to preserve the exact geometry, colour, logo, parts and packaging from the photos.

JSON SHAPE
{"name":"...","category":"...","oneLine":"...","confidence":0.0,"uses":["..."],"claims":["..."],"prohibited":["..."],"features":["..."],"handling":["..."],"demos":["..."],"environments":["..."],"safety":["..."],"lock":"...","parts":[{"name":"...","purpose":"...","image":0,"box":{"x":0.0,"y":0.0,"w":0.0,"h":0.0}}],"steps":[{"title":"...","action":"...","part":"..."}],"faq":[{"q":"...","a":"..."}],"angles":[{"title":"...","audience":"...","pain":"...","agitate":"...","solution":"...","result":"...","hook":"...","template":"...","emotion":"..."}]}`;
}

export function normalizeProductStoryAnalysis(raw: unknown, fallbackName = ""): ProductStoryAnalysis | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const facts = normalizeFacts({ ...r, name: clip(r.name, 160) || clip(fallbackName, 160) });
  if (!facts) return undefined;
  const angles = Array.isArray(r.angles)
    ? r.angles.map((a, i) => normalizeAngle(a, i)).filter((a): a is StoryAngle => !!a).slice(0, 8).map((a, i) => ({ ...a, id: `ai_${i + 1}` }))
    : [];
  return { facts, angles, confidence: num01(r.confidence) ?? 0.5 };
}
