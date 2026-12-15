// ============================================================
// 🖼️ HƯỚNG DẪN BẰNG ẢNH THẬT — pure geometry for the photo guide composer.
// The creator draws boxes on the REAL product photos (SIM slot, memory-card
// slot, buttons…); the app renders each step as a 9:16 / 16:9 frame (dimmed
// surroundings, a glowing highlight, a step badge, a label with an icon) and
// as an animated clip (zoom into the part, pulse, label pop). AI video never
// draws these details — they come from the photo, exactly.
// ============================================================
import type { GuidePart, GuideStep } from "./story-types.ts";

export type GuideIcon = "tap" | "sim" | "card" | "power" | "plug" | "check" | "warn" | "arrow" | "lock" | "light" | "wifi" | "none";
export type GuideShape = "box" | "circle";

export const GUIDE_ICONS: Array<{ id: GuideIcon; emoji: string; vi: string }> = [
  { id: "tap", emoji: "👆", vi: "Chạm / bấm" },
  { id: "sim", emoji: "📶", vi: "SIM / sóng" },
  { id: "card", emoji: "💾", vi: "Thẻ nhớ" },
  { id: "power", emoji: "⏻", vi: "Nguồn" },
  { id: "plug", emoji: "🔌", vi: "Cắm điện / sạc" },
  { id: "wifi", emoji: "📡", vi: "Wi-Fi / kết nối" },
  { id: "check", emoji: "✅", vi: "Xong / đúng" },
  { id: "warn", emoji: "⚠️", vi: "Lưu ý" },
  { id: "arrow", emoji: "➡️", vi: "Mũi tên" },
  { id: "lock", emoji: "🔒", vi: "Khóa / bảo mật" },
  { id: "light", emoji: "💡", vi: "Đèn báo" },
  { id: "none", emoji: "", vi: "Không biểu tượng" },
];
export const ICON_EMOJI: Record<GuideIcon, string> = Object.fromEntries(GUIDE_ICONS.map((i) => [i.id, i.emoji])) as Record<GuideIcon, string>;

export interface Box { x: number; y: number; w: number; h: number }

export interface GuideMark {
  id: string;
  /** Index of the photo the mark sits on. */
  image: number;
  /** Normalised box on that photo (0..1). */
  box: Box;
  label: string;
  /** One short line under the label (what to do). */
  note: string;
  icon: GuideIcon;
  shape: GuideShape;
  /** True when the AI did not know where the part is — the creator should move it. */
  guess?: boolean;
}

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Keep a box inside the photo with a minimum size. */
export function clampBox(b: Box, min = 0.02): Box {
  const w = Math.max(min, Math.min(1, Math.abs(b.w)));
  const h = Math.max(min, Math.min(1, Math.abs(b.h)));
  const x = Math.max(0, Math.min(1 - w, b.w < 0 ? b.x + b.w : b.x));
  const y = Math.max(0, Math.min(1 - h, b.h < 0 ? b.y + b.h : b.y));
  return { x, y, w, h };
}

/** A box from two drag points (any direction), normalised. */
export function boxFromPoints(ax: number, ay: number, bx: number, by: number): Box {
  return clampBox({ x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) });
}

const ICON_GUESS: Array<[RegExp, GuideIcon]> = [
  [/sim/i, "sim"],
  [/thẻ nhớ|the nho|micro ?sd|\bsd\b|memory/i, "card"],
  [/nguồn|nguon|power|bật|tắt/i, "power"],
  [/sạc|sac|usb|type-?c|cổng|cong|ổ cắm|adapter|dây điện/i, "plug"],
  [/wi-?fi|bluetooth|ăng ?ten|anten|kết nối/i, "wifi"],
  [/reset|nút|nut|button|phím/i, "tap"],
  [/đèn|den|led/i, "light"],
  [/khóa|khoa|lock|mật khẩu/i, "lock"],
];

export function guessIcon(text: string): GuideIcon {
  for (const [re, icon] of ICON_GUESS) if (re.test(text)) return icon;
  return "tap";
}

let seq = 0;
export const newMarkId = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;

/** Marks from the AI-detected parts (parts without a box get a centred guess to move). */
export function marksFromParts(parts: GuidePart[], steps: GuideStep[] = [], imageCount = 1): GuideMark[] {
  return parts.slice(0, 8).map((p, i) => {
    const step = steps.find((s) => s.part && s.part.toLowerCase() === p.name.toLowerCase());
    const box = p.box ? clampBox(p.box) : clampBox({ x: 0.35 + (i % 3) * 0.05, y: 0.35 + (i % 3) * 0.05, w: 0.3, h: 0.2 });
    return {
      id: newMarkId(),
      image: Math.max(0, Math.min(Math.max(0, imageCount - 1), p.image ?? 0)),
      box,
      label: p.name,
      note: step?.action ?? p.purpose ?? "",
      icon: guessIcon(`${p.name} ${p.purpose ?? ""}`),
      shape: "box",
      ...(p.box ? {} : { guess: true }),
    };
  });
}

export interface Rect { x: number; y: number; w: number; h: number }

/** Fit an image (iw×ih) inside a frame region, centred (object-fit: contain). */
export function fitContain(iw: number, ih: number, region: Rect): Rect {
  const s = Math.min(region.w / iw, region.h / ih);
  const w = iw * s;
  const h = ih * s;
  return { x: region.x + (region.w - w) / 2, y: region.y + (region.h - h) / 2, w, h };
}

/** Cover a frame region with an image (object-fit: cover). */
export function fitCover(iw: number, ih: number, region: Rect): Rect {
  const s = Math.max(region.w / iw, region.h / ih);
  const w = iw * s;
  const h = ih * s;
  return { x: region.x + (region.w - w) / 2, y: region.y + (region.h - h) / 2, w, h };
}

export interface FrameLayout {
  width: number;
  height: number;
  /** Where the title sits. */
  title: Rect;
  /** Where the photo is placed (contain). */
  photoRegion: Rect;
}

export function frameLayout(aspect: "9:16" | "16:9"): FrameLayout {
  if (aspect === "16:9") {
    return { width: 1920, height: 1080, title: { x: 80, y: 40, w: 1760, h: 150 }, photoRegion: { x: 120, y: 210, w: 1680, h: 820 } };
  }
  return { width: 1080, height: 1920, title: { x: 60, y: 110, w: 960, h: 260 }, photoRegion: { x: 50, y: 400, w: 980, h: 1300 } };
}

/** The photo-space box mapped to frame pixels. */
export function boxOnFrame(box: Box, photo: Rect): Rect {
  return { x: photo.x + box.x * photo.w, y: photo.y + box.y * photo.h, w: box.w * photo.w, h: box.h * photo.h };
}

/**
 * The zoom used by the animated clip: scale about the highlighted part so it
 * fills about `fill` of the photo region's shorter side, never more than
 * `maxZoom`, and never showing past the photo's edges.
 */
export function zoomFor(box: Rect, photo: Rect, fill = 0.5, maxZoom = 2.4): { scale: number; cx: number; cy: number } {
  const want = Math.min((photo.w * fill) / Math.max(1, box.w), (photo.h * fill) / Math.max(1, box.h));
  const scale = Math.max(1, Math.min(maxZoom, want));
  // The visible window (photo region / scale) centred on the box, kept inside the photo.
  const vw = photo.w / scale;
  const vh = photo.h / scale;
  const cx = Math.max(photo.x + vw / 2, Math.min(photo.x + photo.w - vw / 2, box.x + box.w / 2));
  const cy = Math.max(photo.y + vh / 2, Math.min(photo.y + photo.h - vh / 2, box.y + box.h / 2));
  return { scale, cx, cy };
}

export const easeInOut = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Per-step animation state at time t (seconds) for a step lasting `dur` seconds. */
export function stepAnimation(t: number, dur = 3.6): { zoom: number; label: number; pulse: number; fade: number } {
  const fade = easeInOut(Math.min(1, t / 0.35));
  const zoom = easeInOut(Math.max(0, Math.min(1, (t - 0.4) / 1.0)));
  const label = easeInOut(Math.max(0, Math.min(1, (t - 1.1) / 0.35)));
  const pulse = t < 1.2 ? 0 : 0.5 + 0.5 * Math.sin(((t - 1.2) / 0.9) * Math.PI * 2);
  const out = t > dur - 0.3 ? easeInOut((dur - t) / 0.3) : 1;
  return { zoom, label, pulse, fade: Math.min(fade, out) };
}

/** The step title as shown on the frame ("Bước 1/3 · Khe SIM"). */
export function stepTitle(index: number, total: number, mark: Pick<GuideMark, "label">): { kicker: string; title: string } {
  return { kicker: total > 1 ? `Bước ${index + 1}/${total}` : "Hướng dẫn", title: mark.label.trim() || `Bước ${index + 1}` };
}

/** Plain-text guide shipped with the export: captions + how to use the frames in Flow. */
export function guideText(productName: string, marks: GuideMark[], aspect: "9:16" | "16:9"): string {
  const lines = [
    `HƯỚNG DẪN BẰNG ẢNH — ${productName || "Sản phẩm"}`,
    "",
    ...marks.flatMap((m, i) => [
      `Bước ${i + 1}: ${m.label}${m.note ? ` — ${m.note}` : ""}`,
      `  File: buoc-${String(i + 1).padStart(2, "0")}.png`,
    ]),
    "",
    "CÁCH DÙNG",
    "1) Ghép thẳng: đặt video chỉ dẫn (guide.webm / guide.mp4) hoặc các ảnh bước vào đúng chỗ cảnh hướng dẫn khi dựng.",
    `2) Dùng trong Flow (Frames to Video): tải ảnh bước làm KHUNG ĐẦU và cả KHUNG CUỐI (cùng một ảnh), khổ ${aspect}, prompt gợi ý:`,
    "   \"Locked-off static camera. Keep every pixel of the product photo, the yellow highlight box, the label and all text exactly unchanged. Only a very slow, subtle push-in. No new objects, no hands, no text changes.\"",
    "   Xem lại kỹ chữ và số trong clip trước khi đăng — nếu Flow làm méo chữ, dùng cách 1.",
    "",
    "Lưu ý: chỉ ghi thông số đúng như người bán công bố; không viết số liệu tự đoán.",
  ];
  return lines.join("\n");
}

/** Break a line of text into rows that fit `maxWidth` using a measuring function. */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number, maxLines = 2): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const rows: string[] = [];
  let row = "";
  for (const word of words) {
    const next = row ? `${row} ${word}` : word;
    if (measure(next) <= maxWidth || !row) {
      row = next;
    } else {
      rows.push(row);
      row = word;
    }
  }
  if (row) rows.push(row);
  if (rows.length <= maxLines) return rows;
  const kept = rows.slice(0, maxLines);
  let last = kept[maxLines - 1]!;
  while (last.length > 1 && measure(`${last}…`) > maxWidth) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last}…`;
  return kept;
}
