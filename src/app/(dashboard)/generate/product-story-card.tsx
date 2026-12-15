"use client";

// ============================================================
// 🛒 CÂU CHUYỆN SẢN PHẨM (AFFILIATE) — any product, told honestly:
//   ① photos + name + affiliate link → "AI đọc sản phẩm" reads what it is
//     really for (uses, allowed / forbidden claims, visible parts, steps,
//     buyer questions) and proposes 6–8 story angles;
//   ② the creator checks and approves the facts;
//   ③ picks an angle (AI, ready-made library or their own) and a story shape:
//     NỖI ĐAU → GIẢI PHÁP → KẾT QUẢ;
//   ④ "1 sản phẩm → 5 video": story, unboxing, how-to, compare, FAQ (+2);
//   ⑤ the photo guide: boxes, labels and icons drawn on the real photos
//     (SIM slot, memory-card slot…) exported as step images + a guide clip.
// The link only goes in the post caption; the video never shows text.
// ============================================================
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Link2, Loader2, PenLine, ScanSearch, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { ImageUploader, type UploadedImage } from "@/components/ui/image-uploader";
import { cn } from "@/lib/utils";
import { analyzeProductStory } from "@/actions/product-story";
import { productLinkCapabilities, readProductLink, type ProductLinkResult } from "@/actions/product-link";
import { PRODUCT_CATEGORIES, detectProductCategory, isProductCategoryId } from "@/lib/product-shoot/catalog";
import {
  EPISODE_BY_KIND,
  PLATFORMS,
  PLATFORM_BY_ID,
  STORY_DEFAULT_SHOTS,
  STORY_MAX_SHOTS,
  STORY_MIN_SHOTS,
  STORY_TEMPLATE_IDS,
  TEMPLATE_BY_ID,
  defaultProductStory,
  emptyFacts,
  normalizeAngle,
  normalizeProductStory,
  painIdeas,
  painLibraryCount,
  productStoryCast,
  productStoryClaimWarnings,
  searchPainIdeas,
  seriesPlan,
  spokenCta,
  storyPlan,
  type EpisodeKind,
  type FaqItem,
  type GuideStep,
  type ProductFacts,
  type ProductStoryConfig,
  type StoryAngle,
} from "@/lib/product-story/product-story";
import { marksFromParts, type GuideMark } from "@/lib/product-story/photo-guide";

import { PhotoGuideComposer } from "./photo-guide-composer";
import { AdvancedOptions, StickyActions } from "./simple-launcher";

type Lang = "vi" | "en";
const STORAGE_KEY = "storyboard.productStory.v1";
const IMAGES_KEY = "storyboard.productStory.images.v1";
const DONE_KEY = "storyboard.productStory.done.v1";

interface Seller {
  description: string;
  uses: string;
  claims: string;
  specs: string;
}
const EMPTY_SELLER: Seller = { description: "", uses: "", claims: "", specs: "" };

interface Saved {
  config: ProductStoryConfig | null;
  name: string;
  link: string;
  seller: Seller;
  angles: StoryAngle[];
  confidence: number | null;
  marks: GuideMark[];
}

const EMPTY_SAVED: Saved = { config: null, name: "", link: "", seller: EMPTY_SELLER, angles: [], confidence: null, marks: [] };

function loadSaved(): Saved {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Saved> | null;
    if (!raw || typeof raw !== "object") return EMPTY_SAVED;
    return {
      config: raw.config ? normalizeProductStory(raw.config) ?? null : null,
      name: typeof raw.name === "string" ? raw.name : "",
      link: typeof raw.link === "string" ? raw.link : "",
      seller: { ...EMPTY_SELLER, ...(raw.seller && typeof raw.seller === "object" ? raw.seller : {}) },
      angles: Array.isArray(raw.angles) ? raw.angles.map((a, i) => normalizeAngle(a, i)).filter((a): a is StoryAngle => !!a) : [],
      confidence: typeof raw.confidence === "number" ? raw.confidence : null,
      marks: Array.isArray(raw.marks) ? (raw.marks as GuideMark[]).filter((m) => m && typeof m.id === "string" && m.box) : [],
    };
  } catch {
    return EMPTY_SAVED;
  }
}

function loadImages(): UploadedImage[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(IMAGES_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x) => x && typeof x.base64 === "string" && x.base64.length > 100)
      .slice(0, 6)
      .map((x, i) => ({ id: String(x.id ?? `p${i}`), base64: x.base64, fileName: String(x.fileName ?? `anh-${i + 1}.jpg`), preview: `data:image/jpeg;base64,${x.base64}` }));
  } catch {
    return [];
  }
}

function saveImages(images: UploadedImage[]) {
  try {
    const total = images.reduce((n, i) => n + i.base64.length, 0);
    if (total > 3_500_000) { window.localStorage.removeItem(IMAGES_KEY); return; }
    window.localStorage.setItem(IMAGES_KEY, JSON.stringify(images.map((i) => ({ id: i.id, base64: i.base64, fileName: i.fileName }))));
  } catch {
    /* quota / private mode — photos just are not remembered */
  }
}

function loadDone(): Record<string, EpisodeKind[]> {
  try {
    const raw = JSON.parse(window.localStorage.getItem(DONE_KEY) ?? "{}");
    return raw && typeof raw === "object" ? raw as Record<string, EpisodeKind[]> : {};
  } catch {
    return {};
  }
}

/** ~1024 px JPEG for the paid AI reading (keeps the request small). */
async function shrink(base64: string, max = 1024): Promise<string> {
  try {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${base64}`;
    await img.decode();
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    if (scale >= 1 && base64.length < 700_000) return base64;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return base64;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85).split(",")[1] ?? base64;
  } catch {
    return base64;
  }
}

function Chip(props: { active: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
  return (
    <button
      type="button"
      title={props.title}
      onClick={props.onClick}
      aria-pressed={props.active}
      className={cn(
        "rounded-full border px-3 py-1 text-xs transition-colors",
        props.active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary/60 hover:bg-primary/5"
      )}
    >
      {props.children}
    </button>
  );
}

function StepTitle(props: { n: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-sm font-semibold"><span className="mr-1 text-orange-600 dark:text-orange-400">{props.n}</span>{props.children}</p>
      {props.hint && <p className="text-[11px] text-muted-foreground">{props.hint}</p>}
    </div>
  );
}

const lines = (s: string) => s.split("\n");
const joinLines = (a: string[]) => a.join("\n");
const stepsToText = (steps: GuideStep[]) => steps.map((s) => `${s.title}: ${s.action}`).join("\n");
const faqToText = (faq: FaqItem[]) => faq.map((f) => `${f.q} | ${f.a}`).join("\n");
const parseSteps = (text: string): GuideStep[] =>
  text.split("\n").map((l) => l.trim()).filter(Boolean).map((l, i) => {
    const at = l.indexOf(":");
    return at > 0 ? { title: l.slice(0, at).trim(), action: l.slice(at + 1).trim() || l.slice(0, at).trim() } : { title: `Bước ${i + 1}`, action: l };
  });
const parseFaq = (text: string): FaqItem[] =>
  text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const at = l.indexOf("|");
    return at > 0 ? { q: l.slice(0, at).trim(), a: l.slice(at + 1).trim() } : { q: l, a: "" };
  }).filter((f) => f.q && f.a);

const duration = (shots: number) => `${shots * 10} giây`;

export function ProductStoryCard(props: {
  lang: Lang;
  onBuild: (config: ProductStoryConfig, images: UploadedImage[]) => void;
  onOpenRoom: (config: ProductStoryConfig, images: UploadedImage[]) => void;
  /** Simple layout: the card is the whole step — open, settings folded, build button pinned. */
  compact?: boolean;
}) {
  const { lang, onBuild, onOpenRoom } = props;
  const compact = props.compact === true;
  const vi = lang === "vi";
  const [open, setOpen] = useState(compact);
  const [loaded, setLoaded] = useState(false);
  const [images, setImagesState] = useState<UploadedImage[]>([]);
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [seller, setSeller] = useState<Seller>(EMPTY_SELLER);
  const [config, setConfig] = useState<ProductStoryConfig | null>(null);
  const [angles, setAngles] = useState<StoryAngle[]>([]);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [marks, setMarks] = useState<GuideMark[]>([]);
  const [stepsText, setStepsText] = useState("");
  const [faqText, setFaqText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [linkInfo, setLinkInfo] = useState<(Omit<ProductLinkResult, "images"> & { added: number; found: number }) | null>(null);
  const [shopeeApi, setShopeeApi] = useState<boolean | null>(null);
  const [libQuery, setLibQuery] = useState("");
  const [showLib, setShowLib] = useState(false);
  const [custom, setCustom] = useState({ title: "", audience: "", pain: "", solution: "", result: "" });
  const [done, setDone] = useState<Record<string, EpisodeKind[]>>({});

  useEffect(() => {
    const saved = loadSaved();
    setConfig(saved.config);
    setName(saved.name || saved.config?.product.name || "");
    setLink(saved.link || saved.config?.link || "");
    setSeller(saved.seller);
    setAngles(saved.angles);
    setConfidence(saved.confidence);
    setMarks(saved.marks);
    setStepsText(saved.config ? stepsToText(saved.config.product.steps) : "");
    setFaqText(saved.config ? faqToText(saved.config.product.faq) : "");
    setImagesState(loadImages());
    setDone(loadDone());
    productLinkCapabilities().then((c) => setShopeeApi(c.shopeeApi)).catch(() => setShopeeApi(null));
    setLoaded(true);
  }, []);

  // Remember the work in this browser (photos separately; they may not fit).
  useEffect(() => {
    if (!loaded) return;
    try {
      const saved: Saved = { config, name, link, seller, angles, confidence, marks };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch { /* quota */ }
  }, [loaded, config, name, link, seller, angles, confidence, marks]);

  const setImages = (next: UploadedImage[]) => {
    setImagesState(next);
    saveImages(next);
  };

  const update = (patch: Partial<ProductStoryConfig>) => setConfig((prev) => (prev ? { ...prev, ...patch } : prev));
  const updateFacts = (patch: Partial<ProductFacts>) =>
    setConfig((prev) => (prev ? { ...prev, approved: false, product: { ...prev.product, ...patch } } : prev));

  const linkOk = !link.trim() || /^https?:\/\/\S+$/i.test(link.trim());
  const facts = config?.product;
  const category = facts?.category ?? (name ? detectProductCategory(name, seller.description) : "general");
  const library = useMemo(() => (libQuery.trim() ? searchPainIdeas(libQuery).slice(0, 24) : painIdeas(category)), [libQuery, category]);
  const series = useMemo(() => (config ? seriesPlan(config) : []), [config]);
  const doneHere = useMemo(() => new Set(done[(facts?.name ?? "").toLowerCase()] ?? []), [done, facts?.name]);
  const cast = config ? productStoryCast(config) : [];
  const plan = config ? storyPlan(config.template, config.shots) : [];
  const platform = config ? PLATFORM_BY_ID[config.platform] : PLATFORM_BY_ID.tiktok;
  const aspect = platform.aspect;
  const episode = config ? EPISODE_BY_KIND[config.episode] : EPISODE_BY_KIND.story;
  const needsAngle = config?.episode === "story";
  const baseReady = !!config && !!facts?.name.trim() && config.approved && linkOk;
  const ready = baseReady && (!needsAngle || !!config?.angle);
  const reason = !config
    ? (vi ? "Tải ảnh và bấm \"AI đọc sản phẩm\" (hoặc \"Tự điền\") để bắt đầu." : "Upload photos and run the AI reading.")
    : !config.approved
      ? (vi ? "Đánh dấu \"Tôi đã kiểm tra công dụng\" ở bước ②." : "Approve the facts in step ②.")
      : needsAngle && !config.angle
        ? (vi ? "Chọn một góc kể chuyện ở bước ③." : "Pick a story angle in step ③.")
        : !linkOk
          ? (vi ? "Link affiliate phải bắt đầu bằng http:// hoặc https://" : "The link must start with http(s)://")
          : "";

  // The config that is actually sent (link from the input, lists cleaned).
  const finalConfig = (base: ProductStoryConfig): ProductStoryConfig =>
    normalizeProductStory({ ...base, link: link.trim(), product: { ...base.product, name: base.product.name || name.trim() } }) ?? base;

  const warnings = config
    ? productStoryClaimWarnings([
        config.angle?.hook, config.angle?.result, config.angle?.solution, config.cta, config.promo, config.request,
        ...config.product.claims, ...config.product.uses,
      ], { ...config, link: "" })
    : [];

  // A pasted message ("Mua ở đây: https://…") keeps only the link itself.
  const tidyLink = () => {
    const found = link.match(/https?:\/\/[^\s"'<>]+/i)?.[0];
    if (found && found !== link.trim()) setLink(found);
  };

  // "Dán link → app tự lấy tên, ảnh, mô tả" (Shopee via the official API when the keys are set).
  const fetchFromLink = async () => {
    if (!link.trim() || linkBusy) return;
    tidyLink();
    setLinkBusy(true);
    setLinkError("");
    setLinkInfo(null);
    try {
      const res = await readProductLink(link.trim());
      if (!res.success) {
        setLinkError(res.error);
        return;
      }
      const d = res.data;
      const have = new Set(images.map((i) => i.base64));
      const fresh = d.images.filter((i) => !have.has(i.base64));
      const stamp = Date.now().toString(36);
      const added: UploadedImage[] = fresh.slice(0, Math.max(0, 6 - images.length)).map((img, i) => ({
        id: `link-${stamp}-${i}`,
        base64: img.base64,
        fileName: `anh-tu-link-${i + 1}.jpg`,
        preview: `data:image/jpeg;base64,${img.base64}`,
      }));
      if (added.length) setImages([...images, ...added]);
      if (!name.trim() && d.title) {
        setName(d.title);
        if (config) updateFacts({ name: d.title });
      }
      const about = [d.description, d.brand ? `Thương hiệu: ${d.brand}` : "", d.shopName ? `Shop: ${d.shopName}` : ""].filter(Boolean).join("\n");
      if (!seller.description.trim() && about) setSeller({ ...seller, description: about.slice(0, 3000) });
      const { images: _found, ...rest } = d;
      setLinkInfo({ ...rest, added: added.length, found: d.images.length });
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : vi ? "Không đọc được link." : "Could not read the link.");
    } finally {
      setLinkBusy(false);
    }
  };

  const runAnalysis = async () => {
    if (!images.length) {
      setError(vi ? "Hãy tải ít nhất một ảnh sản phẩm rõ." : "Upload at least one photo.");
      return;
    }
    setAnalyzing(true);
    setError("");
    try {
      const small = await Promise.all(images.slice(0, 4).map((i) => shrink(i.base64)));
      const res = await analyzeProductStory({
        product_name: name.trim(),
        description: seller.description,
        verified_uses: seller.uses,
        verified_claims: seller.claims,
        seller_specs: seller.specs,
        images: small,
      });
      if (!res.success) {
        setError(res.error);
        return;
      }
      const { facts: read, angles: found, confidence: conf } = res.data;
      const base = config ?? defaultProductStory(read);
      const first = found[0];
      const next: ProductStoryConfig = {
        ...base,
        product: read,
        approved: false,
        link: link.trim(),
        ...(first ? { angle: first } : {}),
        ...(base.episode === "story" && first?.template && STORY_TEMPLATE_IDS.includes(first.template) ? { template: first.template } : {}),
      };
      if (!first) delete next.angle;
      setConfig(next);
      setAngles(found);
      setConfidence(conf);
      setStepsText(stepsToText(read.steps));
      setFaqText(faqToText(read.faq));
      if (!name.trim()) setName(read.name);
      if (!marks.length && read.parts.length) setMarks(marksFromParts(read.parts, read.steps, images.length));
    } catch (err) {
      setError(err instanceof Error ? err.message : vi ? "Không đọc được sản phẩm." : "Could not read the product.");
    } finally {
      setAnalyzing(false);
    }
  };

  const fillByHand = () => {
    const f = emptyFacts(name.trim() || (vi ? "Sản phẩm" : "Product"));
    const product: ProductFacts = {
      ...f,
      oneLine: seller.description.trim().slice(0, 300),
      uses: seller.uses.split(/\n|;/).map((s) => s.trim()).filter(Boolean),
      claims: seller.claims.split(/\n|;/).map((s) => s.trim()).filter(Boolean),
    };
    setConfig((prev) => (prev ? { ...prev, product, approved: false } : { ...defaultProductStory(product), link: link.trim() }));
    setStepsText("");
    setFaqText("");
  };

  const pickAngle = (angle: StoryAngle) => {
    if (!config) return;
    const t = angle.template && STORY_TEMPLATE_IDS.includes(angle.template) ? angle.template : undefined;
    update({ angle, ...(config.episode === "story" && t ? { template: t } : {}) });
  };

  const useCustomAngle = () => {
    if (!custom.pain.trim() || !custom.result.trim()) return;
    pickAngle({
      id: "custom",
      title: custom.title.trim() || custom.pain.trim().slice(0, 60),
      audience: custom.audience.trim(),
      pain: custom.pain.trim(),
      solution: custom.solution.trim() || (facts?.uses[0] ?? ""),
      result: custom.result.trim(),
    });
  };

  const markDone = (kind: EpisodeKind) => {
    const key = (facts?.name ?? "").toLowerCase();
    if (!key) return;
    setDone((prev) => {
      const next = { ...prev, [key]: [...new Set([...(prev[key] ?? []), kind])] };
      try { window.localStorage.setItem(DONE_KEY, JSON.stringify(next)); } catch { /* quota */ }
      return next;
    });
  };

  const build = (c: ProductStoryConfig, room = false) => {
    const sent = finalConfig(c);
    markDone(sent.episode);
    if (room) onOpenRoom(sent, images);
    else onBuild(sent, images);
  };

  const shotOptions = Array.from({ length: STORY_MAX_SHOTS - STORY_MIN_SHOTS + 1 }, (_, i) => STORY_MIN_SHOTS + i).map((n) => ({
    value: String(n),
    label: `${n} shot · ${duration(n)}${n === STORY_DEFAULT_SHOTS ? (vi ? " (gợi ý)" : " (recommended)") : ""}`,
  }));
  const categoryOptions = PRODUCT_CATEGORIES.map((c) => ({ value: c.value, label: vi ? c.label_vi : c.label_en }));

  const settingsSummary = config
    ? [
        platform.vi,
        config.presence === "hands" ? (vi ? "chỉ thấy tay" : "hands only") : (vi ? "có người diễn" : "people"),
        config.voice === "dialogue" ? (vi ? "lời thoại" : "dialogue") : config.voice === "narrator" ? (vi ? "giọng kể" : "narrator") : (vi ? "thoại + giọng kể" : "both"),
        config.dialect === "north" ? (vi ? "giọng Bắc" : "Northern") : (vi ? "giọng Nam" : "Southern"),
        config.filming === "phone" ? (vi ? "quay điện thoại" : "phone") : (vi ? "điện ảnh" : "cinematic"),
        aspect,
      ].join(" · ")
    : "";
  const buildSummary = config ? `${episode.emoji} ${episode.vi} · ${config.shots} shot · ${duration(config.shots)} · ${settingsSummary}` : "";

  const AngleButton = (a: StoryAngle, tag?: string) => (
    <button
      key={a.id}
      type="button"
      onClick={() => pickAngle(a)}
      className={cn(
        "rounded-md border bg-background p-2 text-left text-xs transition-colors hover:border-primary/60 hover:bg-primary/5",
        config?.angle?.id === a.id && config.angle.pain === a.pain && "border-primary bg-primary/5"
      )}
    >
      <span className="font-medium">{a.title}</span>
      {tag && <span className="ml-1 rounded bg-muted px-1 text-[10px] text-muted-foreground">{tag}</span>}
      {a.template && <span className="ml-1 text-[10px] text-orange-700 dark:text-orange-300">{TEMPLATE_BY_ID[a.template]?.emoji} {TEMPLATE_BY_ID[a.template]?.vi}</span>}
      {a.audience && <span className="mt-0.5 block text-[11px] text-muted-foreground">👥 {a.audience}</span>}
      <span className="mt-0.5 block text-[11px]"><b>😣</b> {a.pain}</span>
      <span className="block text-[11px]"><b>💡</b> {a.solution}</span>
      <span className="block text-[11px]"><b>✅</b> {a.result}</span>
      {a.hook && <span className="mt-0.5 block text-[11px] italic text-muted-foreground">🎬 “{a.hook}”</span>}
    </button>
  );

  return (
    <div className="space-y-3 rounded-lg border border-orange-400/50 bg-orange-500/[0.05] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-sm font-medium">🛒 {vi ? "Câu chuyện sản phẩm (affiliate) — nỗi đau → giải pháp → kết quả" : "Product story (affiliate) — pain → solution → result"}</p>
          <p className="text-xs text-muted-foreground">
            {vi
              ? "Sản phẩm bất kỳ: tải ảnh → AI đọc đúng công dụng thật → gợi ý các góc kể chuyện → bạn duyệt → tạo video. Kèm chuỗi 5 video cho cùng sản phẩm và khung hướng dẫn vẽ trên ảnh thật (khe SIM, khe thẻ nhớ, nút…). Link affiliate chỉ nằm trong bài đăng, video không hiện chữ."
              : "Any product: photos → AI reads its real uses → story angles → you approve → video. Plus a 5-video series and a photo guide."}
          </p>
        </div>
        {!compact && (
          <Button size="sm" variant={open ? "outline" : "default"} onClick={() => setOpen((v) => !v)}>
            {open ? (vi ? "Thu gọn" : "Close") : (vi ? "Mở" : "Open")}
          </Button>
        )}
      </div>

      {(open || compact) && (
        <div className="space-y-4">
          {/* ① Product */}
          <section className="space-y-2">
            <StepTitle n="①" hint={vi ? "2–6 ảnh rõ: toàn thân sản phẩm, mặt trước/sau, các khe, cổng, nút, hộp. Ảnh càng rõ, AI đọc càng đúng." : "2–6 clear photos."}>
              {vi ? "Sản phẩm" : "Product"}
            </StepTitle>
            <div className="space-y-1.5 rounded-md border border-orange-400/40 bg-background/60 p-2">
              <label className="block text-xs font-medium">
                🔗 {vi ? "Link sản phẩm / link affiliate — dán vào rồi bấm \"Lấy từ link\", app tự lấy tên, ảnh, mô tả" : "Product / affiliate link — paste and fetch"}
              </label>
              <div className="flex gap-2">
                <Input
                  className={cn("h-9 text-xs", !linkOk && "border-destructive")}
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  onBlur={tidyLink}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void fetchFromLink(); } }}
                  placeholder="https://s.shopee.vn/… · https://shop-cua-ban.vn/products/…"
                />
                <Button size="sm" className="h-9 shrink-0" onClick={fetchFromLink} disabled={!link.trim() || linkBusy}>
                  {linkBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
                  {linkBusy ? (vi ? "Đang lấy…" : "Fetching…") : (vi ? "Lấy từ link" : "Fetch")}
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {vi
                  ? `Link chỉ đưa vào bài đăng, video không đọc link. ${shopeeApi ? "✅ Link Shopee được đọc bằng API Shopee Affiliate chính thức." : "Trang shop riêng (web của hãng, Shopify, Haravan…) thường đọc được; Shopee, TikTok Shop, Lazada hay chặn — khi đó hãy tải ảnh lên bên dưới."}${shopeeApi === false ? " (Chưa cài khóa API Shopee Affiliate trên máy chủ.)" : ""}`
                  : "The link only goes in the post."}
              </p>
              {linkError && <p className="rounded-md border border-destructive/40 bg-destructive/5 p-2 text-[11px] text-destructive">{linkError}</p>}
              {linkInfo && (
                <div className="space-y-1 rounded-md border border-emerald-500/40 bg-emerald-500/5 p-2 text-[11px]">
                  <p>
                    <b>{linkInfo.source === "shopee_api" ? (vi ? "✅ Đọc bằng API Shopee Affiliate" : "Read via Shopee API") : (vi ? "✅ Đọc từ trang sản phẩm" : "Read from the page")}</b>
                    {linkInfo.title ? ` — ${linkInfo.title}` : ""}
                  </p>
                  <p>
                    {vi
                      ? linkInfo.added
                        ? `Đã thêm ${linkInfo.added} ảnh${linkInfo.found > linkInfo.added ? ` (tìm thấy ${linkInfo.found}, tối đa 6 ảnh)` : ""} — xóa ảnh không đúng bằng dấu × trên ảnh.`
                        : linkInfo.found
                          ? "Ảnh trên trang đã có sẵn ở dưới (hoặc đã đủ 6 ảnh)."
                          : "Chưa lấy được ảnh nào — hãy tải ảnh sản phẩm lên ở dưới."
                      : `Added ${linkInfo.added} photos.`}
                    {linkInfo.shopName ? ` ${vi ? "Shop" : "Shop"}: ${linkInfo.shopName}.` : ""}
                    {linkInfo.price ? ` ${vi ? "Giá trên trang" : "Price"}: ${linkInfo.price} ${vi ? "(chỉ để bạn tham khảo — video không tự nói giá)" : ""}.` : ""}
                    {linkInfo.commissionRate ? ` ${vi ? "Hoa hồng tối đa" : "Commission"}: ${linkInfo.commissionRate}.` : ""}
                  </p>
                  {linkInfo.notes.map((n) => <p key={n} className="text-amber-700 dark:text-amber-300">• {n}</p>)}
                  {linkInfo.affiliateLink && linkInfo.affiliateLink !== link.trim() && (
                    <p className="flex flex-wrap items-center gap-2">
                      <span>{vi ? "Link affiliate Shopee tạo cho bạn:" : "Your Shopee affiliate link:"} <code className="rounded bg-muted px-1">{linkInfo.affiliateLink}</code></span>
                      <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={() => setLink(linkInfo.affiliateLink)}>
                        {vi ? "Dùng link này" : "Use it"}
                      </Button>
                    </p>
                  )}
                  <p className="text-muted-foreground">{vi ? "Tiếp theo: kiểm tra ảnh, rồi bấm \"AI đọc sản phẩm\"." : "Next: check the photos, then run the AI reading."}</p>
                </div>
              )}
            </div>
            <ImageUploader images={images} onChange={setImages} maxImages={6} label={vi ? "Ảnh sản phẩm" : "Product photos"} hint={vi ? "Kéo thả hoặc bấm để chọn ảnh (hoặc lấy từ link ở trên)" : "Drop or click"} />
            <label className="block space-y-1 text-xs">
              <span className="font-medium">{vi ? "Tên sản phẩm" : "Product name"}</span>
              <Input className="h-8 text-xs" value={name} onChange={(e) => { setName(e.target.value); if (config) updateFacts({ name: e.target.value }); }} placeholder={vi ? "VD: Camera 4G năng lượng mặt trời" : "Product name"} />
            </label>
            <details className="rounded-md border bg-background/60 px-2 py-1.5 text-xs">
              <summary className="cursor-pointer font-medium">{vi ? "Thông tin người bán (không bắt buộc — giúp AI đọc đúng hơn)" : "Seller info (optional)"}</summary>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <Textarea rows={3} className="text-xs" value={seller.description} onChange={(e) => setSeller({ ...seller, description: e.target.value })} placeholder={vi ? "Mô tả ngắn của người bán" : "Seller description"} />
                <Textarea rows={3} className="text-xs" value={seller.uses} onChange={(e) => setSeller({ ...seller, uses: e.target.value })} placeholder={vi ? "Công dụng người bán công bố (mỗi dòng một ý)" : "Verified uses"} />
                <Textarea rows={3} className="text-xs" value={seller.claims} onChange={(e) => setSeller({ ...seller, claims: e.target.value })} placeholder={vi ? "Lời quảng cáo được phép nói (có căn cứ)" : "Verified claims"} />
                <Textarea rows={3} className="text-xs" value={seller.specs} onChange={(e) => setSeller({ ...seller, specs: e.target.value })} placeholder={vi ? "Thông số kỹ thuật (dung lượng, kích thước, pin…)" : "Specs"} />
              </div>
            </details>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={runAnalysis} disabled={analyzing || !images.length}>
                {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />}
                {analyzing ? (vi ? "AI đang đọc sản phẩm…" : "Reading…") : config ? (vi ? "AI đọc lại sản phẩm" : "Read again") : (vi ? "🔍 AI đọc sản phẩm" : "AI reading")}
              </Button>
              <Button size="sm" variant="outline" onClick={fillByHand} disabled={analyzing}>
                <PenLine className="h-4 w-4" />
                {vi ? "Tự điền (không dùng AI)" : "Fill in by hand"}
              </Button>
              <span className="text-[11px] text-muted-foreground">{vi ? "Một lượt gọi AI có tính phí, đọc tối đa 4 ảnh đầu." : "One paid AI call, first 4 photos."}</span>
            </div>
            {error && <p className="rounded-md border border-destructive/40 bg-destructive/5 p-2 text-[11px] text-destructive">{error}</p>}
          </section>

          {/* ② Facts */}
          {config && facts && (
            <section className="space-y-2">
              <StepTitle n="②" hint={vi ? "Sửa cho đúng sản phẩm thật. Kịch bản chỉ được nói những gì có ở đây; mục \"Không được nói\" sẽ bị cấm trong lời thoại." : "Fix anything wrong; the script only says what is here."}>
                {vi ? "Kiểm tra công dụng" : "Check the facts"}
                {confidence !== null && <span className="ml-2 text-[11px] font-normal text-muted-foreground">{vi ? `AI chắc chắn ~${Math.round(confidence * 100)}%` : `confidence ~${Math.round(confidence * 100)}%`}</span>}
              </StepTitle>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_220px]">
                <Input className="h-8 text-xs" value={facts.oneLine} onChange={(e) => updateFacts({ oneLine: e.target.value })} placeholder={vi ? "Sản phẩm này là gì (một câu)" : "What it is (one line)"} />
                <Select value={facts.category} onChange={(e) => updateFacts({ category: isProductCategoryId(e.target.value) ? e.target.value : "general" })} options={categoryOptions} className="h-8 text-xs" />
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <label className="space-y-1 text-xs">
                  <span className="font-medium">✅ {vi ? "Công dụng thật" : "Uses"}</span>
                  <Textarea rows={5} className="text-xs" value={joinLines(facts.uses)} onChange={(e) => updateFacts({ uses: lines(e.target.value) })} placeholder={vi ? "Mỗi dòng một công dụng" : "One per line"} />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium">🗣️ {vi ? "Được nói" : "Allowed claims"}</span>
                  <Textarea rows={5} className="text-xs" value={joinLines(facts.claims)} onChange={(e) => updateFacts({ claims: lines(e.target.value) })} placeholder={vi ? "Chỉ điều có căn cứ" : "Only supported claims"} />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium">🚫 {vi ? "Không được nói" : "Never say"}</span>
                  <Textarea rows={5} className="text-xs" value={joinLines(facts.prohibited)} onChange={(e) => updateFacts({ prohibited: lines(e.target.value) })} placeholder={vi ? "VD: tốt nhất, 100%, chữa bệnh…" : "e.g. best, 100%…"} />
                </label>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="font-medium">🧭 {vi ? "Các bước dùng / lắp đặt (Tiêu đề: thao tác)" : "Steps (Title: action)"}</span>
                  <Textarea rows={4} className="text-xs" value={stepsText} onChange={(e) => { setStepsText(e.target.value); updateFacts({ steps: parseSteps(e.target.value) }); }} placeholder={vi ? "Lắp SIM: Mở nắp sau, đặt SIM vào khe SIM\nLắp thẻ nhớ: Đẩy thẻ vào khe thẻ nhớ đến khi nghe tách" : "Title: action"} />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium">💬 {vi ? "Câu hỏi người mua (Hỏi | Đáp)" : "Buyer questions (Q | A)"}</span>
                  <Textarea rows={4} className="text-xs" value={faqText} onChange={(e) => { setFaqText(e.target.value); updateFacts({ faq: parseFaq(e.target.value) }); }} placeholder={vi ? "Có cần wifi không? | Dùng SIM 4G, không cần wifi" : "Question | Answer"} />
                </label>
              </div>
              {facts.parts.length > 0 && (
                <p className="text-[11px] text-muted-foreground">🔩 {vi ? "Bộ phận AI thấy trên ảnh:" : "Parts seen:"} {facts.parts.map((p) => p.name).join(" · ")}</p>
              )}
              <label className={cn("flex items-start gap-2 rounded-md border p-2 text-xs", config.approved ? "border-emerald-500/50 bg-emerald-500/5" : "border-amber-500/50 bg-amber-500/5")}>
                <input type="checkbox" className="mt-0.5" checked={config.approved} onChange={(e) => update({ approved: e.target.checked })} />
                <span>
                  <b>{vi ? "Tôi đã kiểm tra: công dụng và lời quảng cáo đúng với sản phẩm thật / thông tin người bán." : "I checked these facts against the real product."}</b>{" "}
                  <span className="text-muted-foreground">{vi ? "(Sửa bất kỳ dòng nào ở trên sẽ cần duyệt lại.)" : "(Any edit needs a new check.)"}</span>
                </span>
              </label>
            </section>
          )}

          {/* ③ Angle + story shape */}
          {config && (
            <section className="space-y-2">
              <StepTitle n="③" hint={vi ? "Mỗi góc là một nỗi đau có thật của một nhóm người xem → sản phẩm giải quyết thế nào → kết quả nhìn thấy được." : "Each angle: a real pain → how the product solves it → a visible result."}>
                {vi ? "Chọn câu chuyện" : "Pick the story"}
              </StepTitle>
              {angles.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-medium">🤖 {vi ? `AI gợi ý cho sản phẩm này (${angles.length})` : `AI angles (${angles.length})`}</p>
                  <div className="grid max-h-72 gap-1.5 overflow-auto sm:grid-cols-2">{angles.map((a) => AngleButton(a))}</div>
                </div>
              )}
              <div className="space-y-1">
                <button type="button" className="text-xs font-medium underline-offset-2 hover:underline" onClick={() => setShowLib((v) => !v)}>
                  📚 {vi ? `Kho ý tưởng sẵn có (${painLibraryCount()} ý tưởng, 23 nhóm sản phẩm)` : "Idea library"} {showLib ? "▴" : "▾"}
                </button>
                {showLib && (
                  <div className="space-y-1.5">
                    <Input className="h-8 text-xs" value={libQuery} onChange={(e) => setLibQuery(e.target.value)} placeholder={vi ? "Tìm: mẹ bỉm, người già, con nhỏ, dính chảo, da dầu, ở xa…" : "Search…"} />
                    {library.length === 0 && <p className="text-[11px] text-muted-foreground">{vi ? "Không thấy ý tưởng khớp — thử từ khác (VD: \"người già\", \"con nhỏ\", \"dính\") hoặc tự viết góc kể bên dưới." : "No match — try another word."}</p>}
                    <div className="grid max-h-64 gap-1.5 overflow-auto sm:grid-cols-2">{library.map((a) => AngleButton(a, vi ? "kho" : "library"))}</div>
                  </div>
                )}
              </div>
              <details className="rounded-md border bg-background/60 px-2 py-1.5 text-xs">
                <summary className="cursor-pointer font-medium">✍️ {vi ? "Tự viết góc kể của bạn" : "Write your own angle"}</summary>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <Input className="h-8 text-xs" value={custom.title} onChange={(e) => setCustom({ ...custom, title: e.target.value })} placeholder={vi ? "Tên góc kể (VD: Mẹ ở quê một mình)" : "Title"} />
                  <Input className="h-8 text-xs" value={custom.audience} onChange={(e) => setCustom({ ...custom, audience: e.target.value })} placeholder={vi ? "Người xem (VD: con đi làm xa)" : "Audience"} />
                  <Textarea rows={2} className="text-xs" value={custom.pain} onChange={(e) => setCustom({ ...custom, pain: e.target.value })} placeholder={vi ? "😣 Nỗi đau / vấn đề (VD: chảo thường nấu là dính, cháy)" : "Pain"} />
                  <Textarea rows={2} className="text-xs" value={custom.solution} onChange={(e) => setCustom({ ...custom, solution: e.target.value })} placeholder={vi ? "💡 Sản phẩm giải quyết thế nào" : "Solution"} />
                  <Textarea rows={2} className="text-xs sm:col-span-2" value={custom.result} onChange={(e) => setCustom({ ...custom, result: e.target.value })} placeholder={vi ? "✅ Kết quả nhìn thấy được (VD: trứng trượt khỏi chảo, không dính)" : "Result"} />
                </div>
                <Button size="sm" variant="outline" className="mt-2 h-7 text-xs" disabled={!custom.pain.trim() || !custom.result.trim()} onClick={useCustomAngle}>
                  {vi ? "Dùng góc này" : "Use this angle"}
                </Button>
              </details>
              {config.angle && (
                <p className="rounded-md border border-orange-400/50 bg-background/60 p-2 text-[11px]">
                  <b>{vi ? "Đang chọn:" : "Selected:"}</b> {config.angle.title} — 😣 {config.angle.pain} → 💡 {config.angle.solution} → ✅ {config.angle.result}
                </p>
              )}
              {config.episode === "story" && (
                <div className="space-y-1">
                  <p className="text-xs font-medium">{vi ? "Kiểu kể" : "Story shape"}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {STORY_TEMPLATE_IDS.map((id) => (
                      <Chip key={id} active={config.template === id} onClick={() => update({ template: id })} title={TEMPLATE_BY_ID[id].desc_vi}>
                        {TEMPLATE_BY_ID[id].emoji} {vi ? TEMPLATE_BY_ID[id].vi : TEMPLATE_BY_ID[id].en}
                      </Chip>
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground">{TEMPLATE_BY_ID[config.template].desc_vi}</p>
                </div>
              )}
              <div className="grid gap-2 sm:grid-cols-[200px_minmax(0,1fr)]">
                <Select value={String(config.shots)} onChange={(e) => update({ shots: Number(e.target.value) })} options={shotOptions} className="h-8 text-xs" />
                <p className="self-center text-[11px] text-muted-foreground">
                  {plan.map((s) => `${s.from === s.to ? s.from : `${s.from}–${s.to}`}. ${s.label_vi}`).join(" · ")}
                </p>
              </div>
            </section>
          )}

          {/* ④ Series */}
          {config && (
            <section className="space-y-2">
              <StepTitle n="④" hint={vi ? "Cùng một sản phẩm, cùng link — mỗi video một kiểu để đăng nhiều ngày. Bấm một dòng để chọn, hoặc \"Tạo luôn\"." : "Same product and link, one video per format."}>
                {vi ? "1 sản phẩm → 5 video" : "1 product → 5 videos"}
                <span className="ml-2 text-[11px] font-normal text-muted-foreground">{vi ? `đã làm ${series.filter((s) => doneHere.has(s.kind)).length}/${series.length}` : ""}</span>
              </StepTitle>
              <div className="grid gap-1.5">
                {series.map((item) => (
                  <div
                    key={item.kind}
                    className={cn(
                      "flex flex-wrap items-center gap-2 rounded-md border bg-background px-2 py-1.5 text-xs",
                      config.episode === item.kind && "border-primary bg-primary/5",
                      !item.core && "border-dashed"
                    )}
                  >
                    <button type="button" className="flex min-w-0 flex-1 items-start gap-2 text-left" onClick={() => setConfig(item.config)}>
                      <span className="text-base leading-none">{item.emoji}</span>
                      <span className="min-w-0">
                        <span className="font-medium">{item.title}</span>
                        {!item.core && <span className="ml-1 rounded bg-muted px-1 text-[10px] text-muted-foreground">{vi ? "phụ" : "extra"}</span>}
                        {doneHere.has(item.kind) && <span className="ml-1 inline-flex items-center gap-0.5 text-[10px] text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="h-3 w-3" />{vi ? "đã làm" : "made"}</span>}
                        <span className="block text-[11px] text-muted-foreground">
                          {item.desc} · {item.config.shots} shot · {item.config.presence === "hands" ? (vi ? "chỉ thấy tay" : "hands") : (vi ? "có người" : "people")}
                        </span>
                      </span>
                    </button>
                    <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={!baseReady || (item.kind === "story" && !config.angle)} onClick={() => { setConfig(item.config); build(item.config); }}>
                      <Zap className="h-3.5 w-3.5" />
                      {vi ? "Tạo luôn" : "Build"}
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ⑤ Photo guide */}
          {config && (
            <details className="rounded-md border bg-background/60 px-2 py-1.5" open={config.episode === "guide" || undefined}>
              <summary className="cursor-pointer text-sm font-semibold">
                <span className="mr-1 text-orange-600 dark:text-orange-400">⑤</span>
                {vi ? "Khung hướng dẫn trên ảnh thật (khe SIM, khe thẻ nhớ, nút, cổng…)" : "Photo guide on the real photos"}
                {marks.length > 0 && <span className="ml-2 text-[11px] font-normal text-muted-foreground">{vi ? `${marks.length} bước` : `${marks.length} steps`}</span>}
              </summary>
              <p className="mb-2 mt-1 text-[11px] text-muted-foreground">
                {vi
                  ? "AI tạo video không vẽ đúng được chữ nhỏ và các khe — nên app vẽ khung, số bước, nhãn và biểu tượng thẳng lên ảnh thật của bạn, rồi xuất ảnh từng bước và video chỉ dẫn để ghép vào video \"Hướng dẫn dùng nhanh\"."
                  : "The app draws boxes, numbers and labels on your real photos."}
              </p>
              <PhotoGuideComposer
                lang={lang}
                images={images}
                parts={facts?.parts ?? []}
                steps={facts?.steps ?? []}
                productName={facts?.name || name}
                aspect={aspect}
                marks={marks}
                onMarksChange={setMarks}
              />
            </details>
          )}

          {config && (
            <AdvancedOptions simple={compact} lang={lang} summary={settingsSummary}>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">{vi ? "Đăng lên" : "Platform"}</label>
                <div className="flex flex-wrap gap-1.5">
                  {PLATFORMS.map((p) => (
                    <Chip key={p.id} active={config.platform === p.id} onClick={() => update({ platform: p.id })} title={p.cta_vi}>{p.vi} · {p.aspect}</Chip>
                  ))}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">{vi ? "Ai xuất hiện" : "On screen"}</label>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip active={config.presence === "people"} onClick={() => update({ presence: "people" })}>{vi ? "🧑 Có người diễn" : "People"}</Chip>
                    <Chip active={config.presence === "hands"} onClick={() => update({ presence: "hands" })}>{vi ? "✋ Chỉ thấy tay" : "Hands only"}</Chip>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">{vi ? "Lời nói" : "Voice"}</label>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip active={config.voice === "dialogue"} onClick={() => update({ voice: "dialogue" })}>{vi ? "💬 Nhân vật nói" : "Dialogue"}</Chip>
                    <Chip active={config.voice === "narrator"} onClick={() => update({ voice: "narrator" })}>{vi ? "🎙️ Giọng kể" : "Narrator"}</Chip>
                    <Chip active={config.voice === "both"} onClick={() => update({ voice: "both" })}>{vi ? "Cả hai" : "Both"}</Chip>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">{vi ? "Giọng" : "Dialect"}</label>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip active={config.dialect === "north"} onClick={() => update({ dialect: "north" })}>{vi ? "Miền Bắc" : "Northern"}</Chip>
                    <Chip active={config.dialect === "south"} onClick={() => update({ dialect: "south" })}>{vi ? "Miền Nam" : "Southern"}</Chip>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">{vi ? "Kiểu quay" : "Filming"}</label>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip active={config.filming === "phone"} onClick={() => update({ filming: "phone" })}>{vi ? "📱 Điện thoại, chân thật" : "Phone"}</Chip>
                    <Chip active={config.filming === "cinematic"} onClick={() => update({ filming: "cinematic" })}>{vi ? "🎬 Quảng cáo đẹp" : "Cinematic"}</Chip>
                  </div>
                </div>
              </div>
              {cast.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {cast.map((member) => (
                    <label key={member.role} className="space-y-1 text-xs">
                      <span className="font-medium text-muted-foreground">{vi ? `Tên ${member.label}` : member.role}</span>
                      <Input className="h-8 text-xs" value={config.names[member.role] ?? ""} placeholder={member.name} onChange={(e) => update({ names: { ...config.names, [member.role]: e.target.value } })} />
                    </label>
                  ))}
                </div>
              )}
              <label className="space-y-1 text-xs">
                <span className="font-medium">{vi ? "Câu kêu gọi (nói ở cuối video)" : "Spoken call to action"}</span>
                <Input className="h-8 text-xs" value={config.cta} onChange={(e) => update({ cta: e.target.value })} placeholder={spokenCta({ cta: "", platform: config.platform })} />
              </label>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px]">
                <Input className="h-8 text-xs" value={config.promo} onChange={(e) => update({ promo: e.target.value })} placeholder={vi ? "Giá / ưu đãi đúng như người bán công bố (không bắt buộc)" : "Price / offer (optional)"} />
                <Input className="h-8 text-xs" value={config.promoUntil} onChange={(e) => update({ promoUntil: e.target.value })} placeholder={vi ? "Đến ngày (VD: 31/12)" : "Until"} />
              </div>
              {config.promo.trim() && !config.promoUntil.trim() && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300">{vi ? "Ưu đãi chỉ được nhắc khi có ngày hết hạn — thiếu ngày thì video sẽ không nói giá." : "Offers are only mentioned with an end date."}</p>
              )}
              <label className="space-y-1 text-xs">
                <span className="font-medium">{vi ? "Dòng công khai trong bài đăng" : "Disclosure line"}</span>
                <Input className="h-8 text-xs" value={config.disclosure} onChange={(e) => update({ disclosure: e.target.value })} />
              </label>
              <Textarea rows={3} className="text-xs" value={config.request} onChange={(e) => update({ request: e.target.value })} placeholder={vi ? "Ghi chú thêm cho biên kịch (bối cảnh, tình huống bạn muốn, điều cần tránh…)" : "Notes for the writer"} />
            </AdvancedOptions>
          )}

          {warnings.length > 0 && (
            <div className="space-y-0.5 rounded-md border border-amber-500/50 bg-amber-500/5 p-2 text-[11px]">
              <p className="font-medium">{vi ? "Nên xem lại trước khi đăng:" : "Check before posting:"}</p>
              {warnings.map((w) => <p key={w}>{w}</p>)}
            </div>
          )}

          {config && (
            <p className="text-[11px] text-muted-foreground">
              {vi
                ? `${episode.emoji} ${episode.vi}: ${config.shots} shot (${duration(config.shots)}), ${plan.map((s) => s.label_vi).join(" → ")}. Video không hiện chữ, không đọc link; nhân vật AI không tự nhận "đã dùng lâu năm"; kết quả chỉ đúng như công dụng thật. Bài đăng tự kèm link sản phẩm, dòng công khai quảng cáo và nhãn "tạo bằng AI".`
                : "No on-screen text, no link read aloud; honest results; posts carry the link, disclosure and an AI label."}
              {config.episode === "guide" && (vi ? " Mẹo: ghép ảnh/video từ mục ⑤ vào các cảnh \"Bước\" khi dựng." : "")}
            </p>
          )}

          <StickyActions simple={compact} summary={ready ? buildSummary : reason}>
            <Button size="sm" disabled={!ready} onClick={() => config && build(config)}>
              <Zap className="h-4 w-4" />
              {vi ? "Tạo video ngay" : "Build video"}
            </Button>
            <Button size="sm" variant="outline" disabled={!ready} onClick={() => config && build(config, true)}>
              <PenLine className="h-4 w-4" />
              {vi ? "Mở phòng biên kịch" : "Writers' room"}
            </Button>
          </StickyActions>
          {!ready && !compact && reason && <p className="text-[11px] text-muted-foreground">{reason}</p>}
        </div>
      )}
    </div>
  );
}
