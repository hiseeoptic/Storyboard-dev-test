// ============================================================
// CÂU CHUYỆN SẢN PHẨM — shared types and labels.
// One real product → an honest affiliate story built on
//   NỖI ĐAU (a real, recognisable problem) → GIẢI PHÁP (the product doing what
//   it really does) → KẾT QUẢ (an observable result the real product can give),
// plus a 5-video series for the same product ("1 sản phẩm → 5 video").
// ============================================================
import type { ProductCategoryId } from "../product-shoot/catalog.ts";

export type StoryTemplateId =
  // story templates (people on screen)
  | "su_co_hai"      // a small funny mishap → the product saves the day
  | "ket_qua_truoc"  // result first, then "3 ngày trước…"
  | "noi_lo"         // a quiet worry → peace of mind (feelings, not features)
  | "so_sanh"        // old way vs the product, side by side
  | "hoai_nghi"      // the sceptic who is won over
  | "tra_loi"        // answering a viewer's question
  // special episode templates
  | "mo_hop"         // unboxing & close-up (hands only)
  | "huong_dan"      // quick how-to (hands only, photo guide overlay)
  | "mot_ngay";      // one real day with the product

export type StoryBeat =
  | "hook_pain" | "agitate" | "discovery" | "demo" | "result" | "cta"
  | "result_tease" | "flashback_pain"
  | "worry" | "stakes" | "decision" | "peace"
  | "old_way" | "new_way" | "side_by_side"
  | "skeptic" | "try" | "surprise"
  | "question" | "answer"
  | "package" | "open" | "reveal" | "detail" | "first_use"
  | "goal" | "step" | "check"
  | "morning" | "midday" | "evening";

export type EpisodeKind = "story" | "unbox" | "guide" | "compare" | "faq" | "skeptic" | "day";
export type StoryPresence = "people" | "hands";
export type StoryPlatform = "tiktok" | "shopee" | "facebook" | "youtube" | "zalo";
export type StoryVoice = "dialogue" | "narrator" | "both";
export type StoryDialect = "north" | "south";
export type StoryFilming = "phone" | "cinematic";

export interface StoryTemplate {
  id: StoryTemplateId;
  emoji: string;
  vi: string;
  desc_vi: string;
  en: string;
  beats: StoryBeat[];
  /** Beats that may take an extra clip when the video is longer (first = first to grow). */
  grow: StoryBeat[];
  /** How many people the template wants (people mode). */
  cast: 1 | 2;
}

export const STORY_TEMPLATES: StoryTemplate[] = [
  { id: "su_co_hai", emoji: "😅", vi: "Sự cố nhỏ hài hước", en: "A small funny mishap",
    desc_vi: "Một tai nạn vặt đời thường → sản phẩm cứu nguy → kết quả khiến cả nhà bật cười.",
    beats: ["hook_pain", "agitate", "discovery", "demo", "result", "cta"], grow: ["demo", "result", "agitate"], cast: 2 },
  { id: "ket_qua_truoc", emoji: "✨", vi: "Cho xem kết quả trước", en: "Result first",
    desc_vi: "Mở bằng thành quả đẹp → \"mấy hôm trước mình còn…\" → cách làm ra kết quả ấy.",
    beats: ["result_tease", "flashback_pain", "discovery", "demo", "result", "cta"], grow: ["demo", "result"], cast: 1 },
  { id: "noi_lo", emoji: "🫶", vi: "Nỗi lo thầm kín", en: "A quiet worry",
    desc_vi: "Kể bằng cảm xúc: một nỗi lo có thật → quyết định → sự yên tâm. Hợp camera, đồ cho mẹ, cho con.",
    beats: ["worry", "stakes", "decision", "demo", "peace", "cta"], grow: ["demo", "peace", "stakes"], cast: 2 },
  { id: "so_sanh", emoji: "⚖️", vi: "So sánh song song", en: "Side by side",
    desc_vi: "Cách cũ và sản phẩm làm cùng một việc — người xem tự thấy khác biệt.",
    beats: ["side_by_side", "old_way", "new_way", "result", "cta"], grow: ["new_way", "result"], cast: 1 },
  { id: "hoai_nghi", emoji: "🤨", vi: "Người hoài nghi đổi ý", en: "The sceptic won over",
    desc_vi: "\"Lại mua đồ linh tinh à?\" → thử dùng → bất ngờ → chịu thua.",
    beats: ["skeptic", "try", "demo", "surprise", "result", "cta"], grow: ["demo", "result"], cast: 2 },
  { id: "tra_loi", emoji: "💬", vi: "Trả lời câu hỏi người xem", en: "Answering a viewer",
    desc_vi: "Nhân vật đọc to một câu hỏi hay gặp → trả lời bằng thao tác thật → kết quả.",
    beats: ["question", "answer", "demo", "result", "cta"], grow: ["demo", "answer"], cast: 1 },
  { id: "mo_hop", emoji: "📦", vi: "Mở hộp & cận cảnh", en: "Unboxing & close-up",
    desc_vi: "Chỉ thấy tay: hộp → mở → lộ diện → chi tiết thật → dùng thử lần đầu.",
    beats: ["package", "open", "reveal", "detail", "first_use", "cta"], grow: ["detail", "first_use"], cast: 1 },
  { id: "huong_dan", emoji: "🧭", vi: "Hướng dẫn dùng nhanh", en: "Quick how-to",
    desc_vi: "Tay thao tác từng bước (lắp, bật, cài) — chữ và khung chỉ dẫn do app vẽ lên ảnh thật.",
    beats: ["goal", "step", "step", "check", "cta"], grow: ["step"], cast: 1 },
  { id: "mot_ngay", emoji: "🌤️", vi: "Một ngày dùng thật", en: "One real day",
    desc_vi: "Sáng – trưa – tối với sản phẩm trong đời sống thật, không phô trương.",
    beats: ["morning", "midday", "evening", "result", "cta"], grow: ["midday"], cast: 1 },
];

export const TEMPLATE_BY_ID: Record<StoryTemplateId, StoryTemplate> =
  Object.fromEntries(STORY_TEMPLATES.map((t) => [t.id, t])) as Record<StoryTemplateId, StoryTemplate>;

/** The six templates offered for the main story video. */
export const STORY_TEMPLATE_IDS: readonly StoryTemplateId[] = ["su_co_hai", "ket_qua_truoc", "noi_lo", "so_sanh", "hoai_nghi", "tra_loi"];
export const ALL_TEMPLATE_IDS: readonly StoryTemplateId[] = STORY_TEMPLATES.map((t) => t.id);

export const BEAT_LABEL: Record<StoryBeat, { vi: string; en: string }> = {
  hook_pain: { vi: "Hook – nỗi đau", en: "the problem hits in the first 3 seconds — a recognisable everyday moment" },
  agitate: { vi: "Đẩy nỗi đau", en: "the problem gets a little worse or more personal; a real reaction" },
  discovery: { vi: "Giải pháp xuất hiện", en: "the product enters naturally (handed over, taken from a shelf or a delivery box) — clearly visible" },
  demo: { vi: "Dùng thật", en: "the product is used for real: one exact operation the real product performs" },
  result: { vi: "Kết quả", en: "the observable result the real product gives, shown in real time, with a genuine reaction" },
  cta: { vi: "Kêu gọi", en: "a warm closing image with the product in frame and one spoken call to action" },
  result_tease: { vi: "Kết quả trước", en: "open on the finished, satisfying result with the product in frame" },
  flashback_pain: { vi: "Quay lại nỗi đau", en: "\"a few days ago…\" — the same person struggling with the old way" },
  worry: { vi: "Nỗi lo", en: "a quiet, real worry shown on a face (a call not answered, a glance at the door) — no drama, no danger on screen" },
  stakes: { vi: "Vì sao quan trọng", en: "why it matters: the person or thing they care about, in one tender detail" },
  decision: { vi: "Quyết định", en: "the decision: the product arrives and is chosen for a clear reason" },
  peace: { vi: "Yên tâm", en: "peace of mind: the worry is answered by what the product really does — a smile, a breath out" },
  old_way: { vi: "Cách cũ", en: "the old way, honestly: the usual tool or habit and its real limit" },
  new_way: { vi: "Cách mới", en: "the same task with the product, same conditions, shown honestly" },
  side_by_side: { vi: "Đặt cạnh nhau", en: "both ways set up side by side so the viewer wants to see which wins" },
  skeptic: { vi: "Người hoài nghi", en: "someone doubts it (\"lại mua đồ linh tinh à?\") — light, affectionate teasing" },
  try: { vi: "Thử xem", en: "the sceptic agrees to try it themselves" },
  surprise: { vi: "Bất ngờ", en: "a genuine, small surprise at what they see — no exaggerated shock" },
  question: { vi: "Câu hỏi", en: "a character reads a common viewer question aloud (no text on screen)" },
  answer: { vi: "Trả lời", en: "the answer, shown with the product rather than told" },
  package: { vi: "Hộp hàng", en: "the closed package on a clean table; hands enter" },
  open: { vi: "Mở hộp", en: "hands open it in the real physical order" },
  reveal: { vi: "Lộ diện", en: "the product is lifted out and fully revealed, matching the photos exactly" },
  detail: { vi: "Chi tiết thật", en: "close-ups of the real details visible in the photos (material, buttons, ports, finish)" },
  first_use: { vi: "Dùng thử", en: "a first simple use that proves what it is for" },
  goal: { vi: "Mục tiêu", en: "what we will set up or do, with the product held steady and large in frame" },
  step: { vi: "Bước", en: "one setup/use step by hands, framed large, front-on and steady so the app can label it" },
  check: { vi: "Kiểm tra", en: "the result of the setup: it works (light on, it fits, it runs)" },
  morning: { vi: "Buổi sáng", en: "morning routine with the product in natural use" },
  midday: { vi: "Giữa ngày", en: "midday: the moment the product helps the most" },
  evening: { vi: "Buổi tối", en: "evening: the small difference it made today" },
};

export interface EpisodeSpec {
  kind: EpisodeKind;
  emoji: string;
  vi: string;
  desc_vi: string;
  template: StoryTemplateId | "pick";
  presence: StoryPresence;
  shots: number;
  /** The advertising sub-type the generator should use for this episode. */
  subtype: "problem_solution" | "ugc_unboxing" | "product_demonstration" | "direct_response" | "product_lifestyle";
  /** Part of the default "5 video" series. */
  core: boolean;
}

export const EPISODES: EpisodeSpec[] = [
  { kind: "story", emoji: "🎬", vi: "Câu chuyện nỗi đau → giải pháp → kết quả", desc_vi: "Video chính, có nhân vật, kể chuyện cuốn hút.", template: "pick", presence: "people", shots: 5, subtype: "problem_solution", core: true },
  { kind: "unbox", emoji: "📦", vi: "Mở hộp & cận cảnh", desc_vi: "Chỉ thấy tay, cho xem sản phẩm thật từng chi tiết.", template: "mo_hop", presence: "hands", shots: 3, subtype: "ugc_unboxing", core: true },
  { kind: "guide", emoji: "🧭", vi: "Hướng dẫn dùng nhanh", desc_vi: "Lắp đặt / cách dùng từng bước, kèm khung chỉ dẫn trên ảnh thật.", template: "huong_dan", presence: "hands", shots: 4, subtype: "product_demonstration", core: true },
  { kind: "compare", emoji: "⚖️", vi: "So sánh cách cũ – cách mới", desc_vi: "Cùng một việc, hai cách làm, thấy ngay khác biệt.", template: "so_sanh", presence: "people", shots: 3, subtype: "problem_solution", core: true },
  { kind: "faq", emoji: "💬", vi: "Hỏi nhanh – đáp gọn", desc_vi: "Trả lời câu hỏi người mua hay hỏi, bằng thao tác thật.", template: "tra_loi", presence: "people", shots: 3, subtype: "direct_response", core: true },
  { kind: "skeptic", emoji: "🤨", vi: "Người hoài nghi đổi ý", desc_vi: "Video phụ: người thân chê → thử → chịu.", template: "hoai_nghi", presence: "people", shots: 4, subtype: "problem_solution", core: false },
  { kind: "day", emoji: "🌤️", vi: "Một ngày dùng thật", desc_vi: "Video phụ: sản phẩm trong đời sống thường ngày.", template: "mot_ngay", presence: "people", shots: 4, subtype: "product_lifestyle", core: false },
];

export const EPISODE_BY_KIND: Record<EpisodeKind, EpisodeSpec> =
  Object.fromEntries(EPISODES.map((e) => [e.kind, e])) as Record<EpisodeKind, EpisodeSpec>;
export const EPISODE_KINDS: readonly EpisodeKind[] = EPISODES.map((e) => e.kind);

export const PLATFORMS: Array<{ id: StoryPlatform; vi: string; cta_vi: string; aspect: "9:16" | "16:9" }> = [
  { id: "tiktok", vi: "TikTok Shop", cta_vi: "Bấm vào giỏ hàng ngay dưới video để xem sản phẩm nhé.", aspect: "9:16" },
  { id: "shopee", vi: "Shopee Video", cta_vi: "Bấm vào sản phẩm gắn trong video để xem chi tiết nhé.", aspect: "9:16" },
  { id: "facebook", vi: "Facebook Reels", cta_vi: "Link sản phẩm mình để ở bình luận đầu tiên nhé.", aspect: "9:16" },
  { id: "youtube", vi: "YouTube", cta_vi: "Link sản phẩm mình để ở phần mô tả nhé.", aspect: "16:9" },
  { id: "zalo", vi: "Zalo", cta_vi: "Nhắn tin cho mình để được tư vấn thêm nhé.", aspect: "9:16" },
];
export const PLATFORM_BY_ID: Record<StoryPlatform, (typeof PLATFORMS)[number]> =
  Object.fromEntries(PLATFORMS.map((p) => [p.id, p])) as Record<StoryPlatform, (typeof PLATFORMS)[number]>;
export const PLATFORM_IDS: readonly StoryPlatform[] = PLATFORMS.map((p) => p.id);

/** A product part the guide can point at (a slot, a button, a port…). */
export interface GuidePart {
  name: string;
  purpose?: string;
  /** Which uploaded photo (0-based) shows it. */
  image: number;
  /** Normalised box on that photo (0..1). Missing = the creator draws it. */
  box?: { x: number; y: number; w: number; h: number };
}

export interface GuideStep {
  title: string;
  action: string;
  part?: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

/** The approved facts about the product (from the AI reading of the photos, reviewed by the creator). */
export interface ProductFacts {
  name: string;
  category: ProductCategoryId;
  /** "What it is", one line in Vietnamese. */
  oneLine: string;
  uses: string[];
  claims: string[];
  prohibited: string[];
  features: string[];
  handling: string[];
  demos: string[];
  environments: string[];
  safety: string[];
  lock: string;
  parts: GuidePart[];
  steps: GuideStep[];
  faq: FaqItem[];
}

/** One pain → solution → result angle for this product. */
export interface StoryAngle {
  id: string;
  title: string;
  audience: string;
  pain: string;
  agitate?: string;
  solution: string;
  result: string;
  hook?: string;
  template?: StoryTemplateId;
  emotion?: string;
}

export interface ProductStoryConfig {
  product: ProductFacts;
  /** The creator ticked "I checked the uses and claims". */
  approved: boolean;
  angle?: StoryAngle;
  episode: EpisodeKind;
  template: StoryTemplateId;
  presence: StoryPresence;
  shots: number;
  platform: StoryPlatform;
  /** Custom spoken CTA (empty = the platform's default). */
  cta: string;
  /** Price / offer exactly as the seller states it (optional) and until when it applies. */
  promo: string;
  promoUntil: string;
  /** The affiliate link — only for the post caption, never spoken or shown in the video. */
  link: string;
  dialect: StoryDialect;
  filming: StoryFilming;
  voice: StoryVoice;
  names: { main?: string; partner?: string };
  disclosure: string;
  /** Extra notes from the creator. */
  request: string;
}

export const STORY_MIN_SHOTS = 2;
export const STORY_MAX_SHOTS = 8;
export const STORY_DEFAULT_SHOTS = 5;

export const DEFAULT_DISCLOSURE = "Video quảng cáo · có liên kết tiếp thị (affiliate).";
