"use client";

// ============================================================
// 🖼️ KHUNG HƯỚNG DẪN TRÊN ẢNH THẬT — the creator draws boxes on the real
// product photos (SIM slot, memory-card slot, buttons, ports…), names each
// step, picks an icon; the app renders every step as a 9:16 / 16:9 frame
// (dimmed surroundings, glowing highlight, step badge, label) and as an
// animated guide clip (zoom into the part, pulse, label pop) — all from the
// photo itself, so every letter and every slot is exactly right. Nothing is
// sent anywhere: drawing, frames and the clip are made in this browser.
// ============================================================
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Download, Film, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { UploadedImage } from "@/components/ui/image-uploader";
import { cn } from "@/lib/utils";
import type { GuidePart, GuideStep } from "@/lib/product-story/product-story";
import {
  GUIDE_ICONS,
  ICON_EMOJI,
  boxFromPoints,
  boxOnFrame,
  clampBox,
  fitContain,
  fitCover,
  frameLayout,
  guideText,
  marksFromParts,
  newMarkId,
  stepAnimation,
  stepTitle,
  wrapText,
  zoomFor,
  type Box,
  type GuideMark,
  type Rect,
} from "@/lib/product-story/photo-guide";

type Lang = "vi" | "en";
type Aspect = "9:16" | "16:9";

const STEP_SECONDS = 3.6;
const FPS = 30;
const YELLOW = "#FFD400";
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const dataUrl = (img: UploadedImage) => `data:image/jpeg;base64,${img.base64}`;

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  await img.decode();
  return img;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function shapePath(ctx: CanvasRenderingContext2D, r: Rect, shape: GuideMark["shape"]) {
  if (shape === "circle") {
    ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
  } else {
    const rr = Math.min(r.w, r.h) * 0.18;
    ctx.moveTo(r.x + rr, r.y);
    ctx.arcTo(r.x + r.w, r.y, r.x + r.w, r.y + r.h, rr);
    ctx.arcTo(r.x + r.w, r.y + r.h, r.x, r.y + r.h, rr);
    ctx.arcTo(r.x, r.y + r.h, r.x, r.y, rr);
    ctx.arcTo(r.x, r.y, r.x + r.w, r.y, rr);
    ctx.closePath();
  }
}

/**
 * Draw one guide frame. `t` is the time inside the step (seconds); pass a
 * large value (e.g. 2.4) for the still frame (fully zoomed, label shown).
 */
function drawGuideFrame(
  ctx: CanvasRenderingContext2D,
  aspect: Aspect,
  img: HTMLImageElement,
  mark: GuideMark,
  index: number,
  total: number,
  productName: string,
  t: number,
  still: boolean,
) {
  const L = frameLayout(aspect);
  const W = L.width;
  const H = L.height;
  const a = still ? { zoom: 1, label: 1, pulse: 0.6, fade: 1 } : stepAnimation(t, STEP_SECONDS);
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  // Background: the same photo, blurred and darkened (plain dark where blur is unsupported).
  ctx.fillStyle = "#0d0f14";
  ctx.fillRect(0, 0, W, H);
  const cover = fitCover(img.naturalWidth, img.naturalHeight, { x: 0, y: 0, w: W, h: H });
  ctx.save();
  try { ctx.filter = "blur(36px)"; } catch { /* unsupported */ }
  ctx.globalAlpha = 0.55;
  ctx.drawImage(img, cover.x, cover.y, cover.w, cover.h);
  ctx.restore();
  ctx.fillStyle = "rgba(8,10,14,0.55)";
  ctx.fillRect(0, 0, W, H);

  ctx.globalAlpha = a.fade;

  // Title area.
  const { kicker, title } = stepTitle(index, total, mark);
  const big = aspect === "9:16" ? 76 : 64;
  const small = aspect === "9:16" ? 40 : 34;
  ctx.textBaseline = "top";
  ctx.font = `800 ${small}px ${FONT}`;
  const kickerText = kicker.toUpperCase();
  const kw = ctx.measureText(kickerText).width + 48;
  roundRect(ctx, L.title.x, L.title.y, kw, small + 28, (small + 28) / 2);
  ctx.fillStyle = YELLOW;
  ctx.fill();
  ctx.fillStyle = "#111";
  ctx.fillText(kickerText, L.title.x + 24, L.title.y + 14);
  if (productName) {
    ctx.font = `600 ${small}px ${FONT}`;
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    const pn = wrapText(productName, L.title.w - kw - 30, (s) => ctx.measureText(s).width, 1)[0] ?? "";
    ctx.fillText(pn, L.title.x + kw + 24, L.title.y + 14);
  }
  ctx.font = `800 ${big}px ${FONT}`;
  ctx.fillStyle = "#fff";
  const titleRows = wrapText(title, L.title.w, (s) => ctx.measureText(s).width, aspect === "9:16" ? 2 : 1);
  titleRows.forEach((row, i) => ctx.fillText(row, L.title.x, L.title.y + small + 48 + i * (big + 10)));

  // The photo, zoomed towards the part.
  const photo = fitContain(img.naturalWidth, img.naturalHeight, L.photoRegion);
  const box = boxOnFrame(mark.box, photo);
  const z = zoomFor(box, photo);
  const s = 1 + (z.scale - 1) * a.zoom;
  const pcx = photo.x + photo.w / 2;
  const pcy = photo.y + photo.h / 2;
  const cx = pcx + (z.cx - pcx) * a.zoom;
  const cy = pcy + (z.cy - pcy) * a.zoom;
  const map = (x: number, y: number) => ({ x: pcx + (x - cx) * s, y: pcy + (y - cy) * s });

  ctx.save();
  roundRect(ctx, photo.x, photo.y, photo.w, photo.h, 28);
  ctx.clip();
  ctx.translate(pcx, pcy);
  ctx.scale(s, s);
  ctx.translate(-cx, -cy);
  ctx.drawImage(img, photo.x, photo.y, photo.w, photo.h);
  // Dim everything except the part.
  ctx.beginPath();
  ctx.rect(photo.x - 4, photo.y - 4, photo.w + 8, photo.h + 8);
  shapePath(ctx, box, mark.shape);
  ctx.fillStyle = `rgba(0,0,0,${0.58 * Math.max(a.zoom, 0.35)})`;
  ctx.fill("evenodd");
  ctx.restore();

  // Highlight (drawn in screen space so the stroke keeps its width while zooming).
  const tl = map(box.x, box.y);
  const br = map(box.x + box.w, box.y + box.h);
  const hb: Rect = { x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y };
  const pad = 10 + a.pulse * 8;
  const ring: Rect = { x: hb.x - pad, y: hb.y - pad, w: hb.w + pad * 2, h: hb.h + pad * 2 };
  ctx.save();
  ctx.shadowColor = YELLOW;
  ctx.shadowBlur = 24 + a.pulse * 26;
  ctx.lineWidth = 9;
  ctx.strokeStyle = YELLOW;
  ctx.beginPath();
  shapePath(ctx, ring, mark.shape);
  ctx.stroke();
  ctx.restore();

  // Step badge on the corner of the highlight.
  const badgeR = aspect === "9:16" ? 46 : 40;
  const bx = Math.max(badgeR + 8, Math.min(W - badgeR - 8, ring.x));
  const by = Math.max(L.photoRegion.y + badgeR, Math.min(H - badgeR - 8, ring.y));
  ctx.save();
  ctx.beginPath();
  ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
  ctx.fillStyle = YELLOW;
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#111";
  ctx.font = `900 ${badgeR}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(index + 1), bx, by + 2);
  ctx.restore();

  // Label bubble near the part, popping in.
  if (a.label > 0.01) {
    const icon = ICON_EMOJI[mark.icon] ?? "";
    const text = mark.note.trim() || mark.label.trim();
    const fs = aspect === "9:16" ? 46 : 40;
    ctx.font = `700 ${fs}px ${FONT}`;
    const maxW = Math.min(W - 120, aspect === "9:16" ? 900 : 1100);
    const iconW = icon ? fs * 1.5 : 0;
    const rows = wrapText(text, maxW - 64 - iconW, (q) => ctx.measureText(q).width, 3);
    const textW = Math.max(...rows.map((r) => ctx.measureText(r).width), fs * 2);
    const bw = textW + 64 + iconW;
    const bh = rows.length * (fs + 14) + 44;
    const below = ring.y + ring.h + 40 + bh < L.photoRegion.y + L.photoRegion.h + (aspect === "9:16" ? 200 : 40);
    const bxl = Math.max(40, Math.min(W - bw - 40, ring.x + ring.w / 2 - bw / 2));
    const byt = below ? Math.min(H - bh - 40, ring.y + ring.h + 36) : Math.max(L.title.y + L.title.h, ring.y - bh - 36);
    // Pointer.
    ctx.save();
    ctx.globalAlpha = a.fade * a.label;
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ring.x + ring.w / 2, below ? ring.y + ring.h : ring.y);
    ctx.lineTo(Math.max(bxl + 30, Math.min(bxl + bw - 30, ring.x + ring.w / 2)), below ? byt : byt + bh);
    ctx.stroke();
    // Bubble with a pop scale.
    const sc = 0.85 + 0.15 * a.label;
    const ox = bxl + bw / 2;
    const oy = byt + bh / 2;
    ctx.translate(ox, oy);
    ctx.scale(sc, sc);
    ctx.translate(-ox, -oy);
    roundRect(ctx, bxl, byt, bw, bh, 28);
    ctx.fillStyle = "rgba(255,255,255,0.97)";
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 5;
    ctx.strokeStyle = YELLOW;
    ctx.stroke();
    ctx.textBaseline = "top";
    if (icon) {
      ctx.font = `${fs * 1.1}px ${FONT}`;
      ctx.fillText(icon, bxl + 30, byt + 22 + (rows.length > 1 ? (rows.length - 1) * (fs + 14) / 2 : 0));
    }
    ctx.font = `700 ${fs}px ${FONT}`;
    ctx.fillStyle = "#111";
    rows.forEach((row, i) => ctx.fillText(row, bxl + 32 + iconW, byt + 22 + i * (fs + 14)));
    ctx.restore();
  }
  ctx.restore();
}

const pickMime = (): { mime: string; ext: string } | null => {
  if (typeof MediaRecorder === "undefined") return null;
  const options: Array<[string, string]> = [
    ["video/mp4;codecs=avc1.42E01E", "mp4"],
    ["video/mp4", "mp4"],
    ["video/webm;codecs=vp9", "webm"],
    ["video/webm;codecs=vp8", "webm"],
    ["video/webm", "webm"],
  ];
  for (const [mime, ext] of options) {
    try { if (MediaRecorder.isTypeSupported(mime)) return { mime, ext }; } catch { /* keep looking */ }
  }
  return null;
};

const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "san-pham";

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

type Drag =
  | { kind: "draw"; x0: number; y0: number; x1: number; y1: number }
  | { kind: "move"; id: string; dx: number; dy: number; start: Box }
  | { kind: "resize"; id: string; start: Box };

export function PhotoGuideComposer(props: {
  lang: Lang;
  images: UploadedImage[];
  parts: GuidePart[];
  steps: GuideStep[];
  productName: string;
  aspect: Aspect;
  marks: GuideMark[];
  onMarksChange: (marks: GuideMark[]) => void;
}) {
  const { lang, images, parts, steps, productName, aspect, marks, onMarksChange } = props;
  const vi = lang === "vi";
  const [imageIndex, setImageIndex] = useState(0);
  const [selected, setSelected] = useState<string>("");
  const [drag, setDrag] = useState<Drag | null>(null);
  const [busy, setBusy] = useState<"" | "zip" | "video">("");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const areaRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  const safeIndex = Math.min(imageIndex, Math.max(0, images.length - 1));
  const current = images[safeIndex];
  const sel = marks.find((m) => m.id === selected);
  const onImage = marks.filter((m) => m.image === safeIndex);
  const mime = useMemo(() => (typeof window === "undefined" ? null : pickMime()), []);

  const select = (id: string) => {
    setSelected(id);
    const m = marks.find((x) => x.id === id);
    if (m) setImageIndex(m.image);
  };
  const showImage = (i: number) => {
    setImageIndex(i);
    if (sel && sel.image !== i) setSelected("");
  };

  // Live preview of the selected (or first) step.
  const previewMark = sel ?? marks[0];
  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || !previewMark) return;
    const src = images[previewMark.image];
    if (!src) return;
    let cancelled = false;
    loadImage(dataUrl(src)).then((img) => {
      if (cancelled) return;
      const L = frameLayout(aspect);
      canvas.width = L.width;
      canvas.height = L.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      drawGuideFrame(ctx, aspect, img, previewMark, marks.indexOf(previewMark), marks.length, productName, 3, true);
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [previewMark, images, aspect, marks, productName]);

  const update = (id: string, patch: Partial<GuideMark>) =>
    onMarksChange(marks.map((m) => (m.id === id ? { ...m, ...patch, ...(patch.box ? { guess: false } : {}) } : m)));
  const remove = (id: string) => {
    onMarksChange(marks.filter((m) => m.id !== id));
    if (selected === id) setSelected("");
  };
  const move = (id: string, dir: -1 | 1) => {
    const i = marks.findIndex((m) => m.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= marks.length) return;
    const next = marks.slice();
    [next[i], next[j]] = [next[j]!, next[i]!];
    onMarksChange(next);
  };
  const fromAi = () => {
    const made = marksFromParts(parts, steps, images.length);
    if (!made.length) {
      setMessage(vi ? "AI chưa tìm thấy bộ phận nào — hãy kéo chuột / vuốt trên ảnh để tự khoanh." : "No parts found — drag on the photo to draw.");
      return;
    }
    onMarksChange(made);
    setSelected(made[0]!.id);
    setMessage(made.some((m) => m.guess)
      ? (vi ? "Đã thêm các bộ phận AI đọc được. Khung có dấu ❓ là AI đoán vị trí — kéo khung đến đúng chỗ." : "Added. Boxes marked ❓ are guesses — drag them into place.")
      : (vi ? "Đã thêm các bộ phận AI đọc được — kiểm tra lại vị trí từng khung." : "Added — check each box."));
  };
  const addCentered = () => {
    const m: GuideMark = {
      id: newMarkId(), image: safeIndex, box: clampBox({ x: 0.35, y: 0.4, w: 0.3, h: 0.18 }),
      label: vi ? `Bước ${marks.length + 1}` : `Step ${marks.length + 1}`, note: "", icon: "tap", shape: "box",
    };
    onMarksChange([...marks, m]);
    setSelected(m.id);
  };

  // Pointer handling on the photo (mouse and touch).
  const point = (e: React.PointerEvent) => {
    const r = areaRef.current?.getBoundingClientRect();
    if (!r || !r.width || !r.height) return { x: 0, y: 0 };
    return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
  };
  const onDown = (e: React.PointerEvent) => {
    if (!current) return;
    const p = point(e);
    const target = e.target as HTMLElement;
    const id = target.dataset.mark;
    const handle = target.dataset.handle === "1";
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    if (id) {
      const m = marks.find((x) => x.id === id);
      if (!m) return;
      setSelected(id);
      setDrag(handle ? { kind: "resize", id, start: m.box } : { kind: "move", id, dx: p.x - m.box.x, dy: p.y - m.box.y, start: m.box });
    } else {
      setDrag({ kind: "draw", x0: p.x, y0: p.y, x1: p.x, y1: p.y });
    }
    e.preventDefault();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const p = point(e);
    if (drag.kind === "draw") setDrag({ ...drag, x1: p.x, y1: p.y });
    else if (drag.kind === "move") update(drag.id, { box: clampBox({ ...drag.start, x: p.x - drag.dx, y: p.y - drag.dy }) });
    else update(drag.id, { box: clampBox({ ...drag.start, w: p.x - drag.start.x, h: p.y - drag.start.y }) });
  };
  const onUp = () => {
    if (drag?.kind === "draw") {
      const b = boxFromPoints(drag.x0, drag.y0, drag.x1, drag.y1);
      if (Math.abs(drag.x1 - drag.x0) > 0.02 && Math.abs(drag.y1 - drag.y0) > 0.02) {
        const m: GuideMark = {
          id: newMarkId(), image: safeIndex, box: b,
          label: vi ? `Bước ${marks.length + 1}` : `Step ${marks.length + 1}`, note: "", icon: "tap", shape: "box",
        };
        onMarksChange([...marks, m]);
        setSelected(m.id);
      }
    }
    setDrag(null);
  };

  // Exports.
  const renderStill = async (mark: GuideMark, i: number): Promise<Blob | null> => {
    const src = images[mark.image];
    if (!src) return null;
    const img = await loadImage(dataUrl(src));
    const L = frameLayout(aspect);
    const canvas = document.createElement("canvas");
    canvas.width = L.width;
    canvas.height = L.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    drawGuideFrame(ctx, aspect, img, mark, i, marks.length, productName, 3, true);
    return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
  };

  const renderVideo = async (): Promise<{ blob: Blob; ext: string } | null> => {
    if (!mime) return null;
    const L = frameLayout(aspect);
    const canvas = document.createElement("canvas");
    canvas.width = L.width;
    canvas.height = L.height;
    const ctx = canvas.getContext("2d");
    if (!ctx || typeof canvas.captureStream !== "function") return null;
    const loaded = await Promise.all(marks.map((m) => (images[m.image] ? loadImage(dataUrl(images[m.image]!)) : Promise.resolve(null))));
    const stream = canvas.captureStream(FPS);
    const recorder = new MediaRecorder(stream, { mimeType: mime.mime, videoBitsPerSecond: 8_000_000 });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => { if (ev.data.size) chunks.push(ev.data); };
    const stopped = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });
    // Paint the first frame before recording so the clip never starts blank.
    if (loaded[0]) drawGuideFrame(ctx, aspect, loaded[0], marks[0]!, 0, marks.length, productName, 0, false);
    recorder.start(250);
    const total = marks.length * STEP_SECONDS;
    const t0 = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        const t = (performance.now() - t0) / 1000;
        if (t >= total) { resolve(); return; }
        const i = Math.min(marks.length - 1, Math.floor(t / STEP_SECONDS));
        const img = loaded[i];
        if (img) drawGuideFrame(ctx, aspect, img, marks[i]!, i, marks.length, productName, t - i * STEP_SECONDS, false);
        setProgress(Math.round((t / total) * 100));
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    recorder.stop();
    await stopped;
    stream.getTracks().forEach((tr) => tr.stop());
    return { blob: new Blob(chunks, { type: mime.mime.split(";")[0] }), ext: mime.ext };
  };

  const exportZip = async (withVideo: boolean) => {
    if (!marks.length) return;
    setBusy(withVideo ? "video" : "zip");
    setProgress(0);
    setMessage("");
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      for (let i = 0; i < marks.length; i++) {
        const b = await renderStill(marks[i]!, i);
        if (b) zip.file(`buoc-${String(i + 1).padStart(2, "0")}.png`, b);
      }
      zip.file("huong-dan.txt", guideText(productName, marks, aspect));
      if (withVideo) {
        const video = await renderVideo();
        if (video) zip.file(`guide.${video.ext}`, video.blob);
        else setMessage(vi ? "Trình duyệt này không quay được video — đã tải ảnh các bước. Hãy dùng Chrome hoặc Safari mới để có video." : "This browser cannot record video — the step images are included.");
      }
      const out = await zip.generateAsync({ type: "blob" });
      download(out, `huong-dan-${slug(productName)}-${aspect === "9:16" ? "doc" : "ngang"}.zip`);
      if (!withVideo || mime) setMessage(vi ? "Đã tải file ZIP: ảnh từng bước, video chỉ dẫn (nếu chọn) và cách dùng trong Flow." : "ZIP downloaded.");
    } catch (err) {
      setMessage(vi ? `Không xuất được: ${err instanceof Error ? err.message : "lỗi không rõ"}` : "Export failed.");
    } finally {
      setBusy("");
      setProgress(0);
    }
  };

  if (!images.length) {
    return (
      <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
        {vi ? "Tải ảnh sản phẩm ở bước 1 để vẽ khung chỉ dẫn (khe SIM, khe thẻ nhớ, nút nguồn…)." : "Upload product photos first."}
      </p>
    );
  }

  const draftBox = drag?.kind === "draw" ? boxFromPoints(drag.x0, drag.y0, drag.x1, drag.y1) : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {images.map((img, i) => (
          <button
            key={img.id}
            type="button"
            onClick={() => showImage(i)}
            className={cn("relative h-12 w-12 overflow-hidden rounded-md border-2", i === safeIndex ? "border-primary" : "border-transparent opacity-70 hover:opacity-100")}
            title={vi ? `Ảnh ${i + 1}` : `Photo ${i + 1}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.preview || dataUrl(img)} alt="" className="h-full w-full object-cover" />
            {marks.some((m) => m.image === i) && <span className="absolute right-0.5 top-0.5 rounded bg-yellow-400 px-1 text-[9px] font-bold text-black">{marks.filter((m) => m.image === i).length}</span>}
          </button>
        ))}
        <div className="ml-auto flex flex-wrap gap-1.5">
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={fromAi} disabled={!parts.length} title={parts.length ? "" : (vi ? "Bấm \"AI đọc sản phẩm\" trước" : "Run the AI reading first")}>
            <Sparkles className="h-3.5 w-3.5" />
            {vi ? `Lấy bộ phận AI tìm thấy (${parts.length})` : `Use AI parts (${parts.length})`}
          </Button>
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={addCentered}>
            <Plus className="h-3.5 w-3.5" />
            {vi ? "Thêm khung" : "Add box"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <div className="space-y-1">
          <p className="text-[11px] text-muted-foreground">
            {vi ? "Kéo chuột (hoặc vuốt) trên ảnh để khoanh một bộ phận · kéo khung để di chuyển · kéo góc vàng để đổi cỡ." : "Drag on the photo to draw · drag a box to move · drag the corner to resize."}
          </p>
          <div
            ref={areaRef}
            className="relative touch-none select-none overflow-hidden rounded-md border bg-black/5"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current?.preview || (current ? dataUrl(current) : "")} alt="" draggable={false} className="pointer-events-none block h-auto w-full" />
            {onImage.map((m) => {
              const n = marks.indexOf(m) + 1;
              return (
                <div
                  key={m.id}
                  data-mark={m.id}
                  className={cn(
                    "absolute cursor-move border-[3px] border-yellow-400",
                    m.shape === "circle" ? "rounded-full" : "rounded-md",
                    m.id === selected ? "bg-yellow-300/20 ring-2 ring-white" : "bg-yellow-300/10",
                  )}
                  style={{ left: `${m.box.x * 100}%`, top: `${m.box.y * 100}%`, width: `${m.box.w * 100}%`, height: `${m.box.h * 100}%` }}
                >
                  <span data-mark={m.id} className="absolute -left-3 -top-3 flex h-6 w-6 items-center justify-center rounded-full bg-yellow-400 text-[11px] font-bold text-black">{n}</span>
                  {m.guess && <span data-mark={m.id} className="absolute -right-2 -top-3 text-sm" title={vi ? "AI đoán vị trí — kéo đến đúng chỗ" : "Guessed position"}>❓</span>}
                  <span data-mark={m.id} className="pointer-events-none absolute left-0 top-full mt-0.5 max-w-[200px] truncate rounded bg-black/70 px-1 text-[10px] text-white">{m.label}</span>
                  <span data-mark={m.id} data-handle="1" className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-sm border-2 border-white bg-yellow-400" />
                </div>
              );
            })}
            {draftBox && (
              <div className="pointer-events-none absolute border-2 border-dashed border-yellow-300 bg-yellow-200/10" style={{ left: `${draftBox.x * 100}%`, top: `${draftBox.y * 100}%`, width: `${draftBox.w * 100}%`, height: `${draftBox.h * 100}%` }} />
            )}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium">{vi ? `Các bước (${marks.length})` : `Steps (${marks.length})`}</p>
          {marks.length === 0 && (
            <p className="text-[11px] text-muted-foreground">{vi ? "Chưa có bước nào. Khoanh một bộ phận trên ảnh, hoặc bấm \"Lấy bộ phận AI tìm thấy\"." : "No steps yet."}</p>
          )}
          <div className="max-h-[420px] space-y-1.5 overflow-auto pr-1">
            {marks.map((m, i) => (
              <div key={m.id} className={cn("space-y-1.5 rounded-md border bg-background p-2", m.id === selected && "border-primary")} onClick={() => { if (m.id !== selected) select(m.id); }}>
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yellow-400 text-[10px] font-bold text-black">{i + 1}</span>
                  <Input className="h-7 text-xs" value={m.label} onChange={(e) => update(m.id, { label: e.target.value })} placeholder={vi ? "Tên bước / bộ phận (VD: Khe thẻ SIM)" : "Step title"} />
                  <button type="button" className="rounded p-1 hover:bg-muted" onClick={(e) => { e.stopPropagation(); move(m.id, -1); }} title={vi ? "Lên" : "Up"}><ArrowUp className="h-3.5 w-3.5" /></button>
                  <button type="button" className="rounded p-1 hover:bg-muted" onClick={(e) => { e.stopPropagation(); move(m.id, 1); }} title={vi ? "Xuống" : "Down"}><ArrowDown className="h-3.5 w-3.5" /></button>
                  <button type="button" className="rounded p-1 text-destructive hover:bg-destructive/10" onClick={(e) => { e.stopPropagation(); remove(m.id); }} title={vi ? "Xóa" : "Delete"}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                <Input className="h-7 text-xs" value={m.note} onChange={(e) => update(m.id, { note: e.target.value })} placeholder={vi ? "Thao tác (VD: Lắp SIM, mặt chip hướng xuống)" : "What to do"} />
                {m.id === selected && (
                  <div className="flex flex-wrap items-center gap-1">
                    {GUIDE_ICONS.map((ic) => (
                      <button
                        key={ic.id}
                        type="button"
                        title={ic.vi}
                        onClick={() => update(m.id, { icon: ic.id })}
                        className={cn("h-7 min-w-7 rounded border px-1 text-sm", m.icon === ic.id ? "border-primary bg-primary/10" : "border-border")}
                      >
                        {ic.emoji || "∅"}
                      </button>
                    ))}
                    <span className="mx-1 h-4 w-px bg-border" />
                    <button type="button" onClick={() => update(m.id, { shape: "box" })} className={cn("h-7 rounded border px-2 text-[11px]", m.shape === "box" ? "border-primary bg-primary/10" : "border-border")}>▭ {vi ? "Khung" : "Box"}</button>
                    <button type="button" onClick={() => update(m.id, { shape: "circle" })} className={cn("h-7 rounded border px-2 text-[11px]", m.shape === "circle" ? "border-primary bg-primary/10" : "border-border")}>◯ {vi ? "Vòng" : "Circle"}</button>
                    <span className="text-[10px] text-muted-foreground">{vi ? `Ảnh ${m.image + 1}` : `Photo ${m.image + 1}`}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {marks.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
          <canvas ref={previewRef} className={cn("w-full rounded-md border bg-black", aspect === "9:16" ? "max-w-[160px]" : "max-w-full")} />
          <div className="space-y-2 text-xs">
            <p className="font-medium">{vi ? `Xem trước bước ${(previewMark ? marks.indexOf(previewMark) : 0) + 1} (${aspect === "9:16" ? "dọc 9:16" : "ngang 16:9"})` : "Preview"}</p>
            <p className="text-[11px] text-muted-foreground">
              {vi
                ? "Chữ, khung và biểu tượng được vẽ lên ảnh thật nên luôn đúng từng chữ. Video chỉ dẫn: mỗi bước ~3,6 giây — phóng to vào bộ phận, khung nhấp nháy, nhãn bật lên. Dùng để ghép vào đoạn hướng dẫn khi dựng, hoặc đưa ảnh bước vào Flow (khung đầu = khung cuối) như file hướng dẫn trong ZIP."
                : "Text and highlights are drawn on the real photo. The guide clip zooms into each part."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={!!busy} onClick={() => exportZip(false)}>
                {busy === "zip" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                {vi ? "Tải ảnh các bước (ZIP)" : "Step images (ZIP)"}
              </Button>
              <Button size="sm" disabled={!!busy} onClick={() => exportZip(true)} title={mime ? "" : (vi ? "Trình duyệt này không quay được video" : "No video recording here")}>
                {busy === "video" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
                {busy === "video"
                  ? (vi ? `Đang quay video… ${progress}%` : `Recording… ${progress}%`)
                  : (vi ? `Ảnh + video chỉ dẫn (${mime?.ext.toUpperCase() ?? "—"})` : "Images + guide clip")}
              </Button>
            </div>
            {busy === "video" && <p className="text-[11px] text-muted-foreground">{vi ? `Video dài ~${Math.round(marks.length * STEP_SECONDS)} giây, quay theo thời gian thật — giữ tab này mở.` : "Recording in real time — keep this tab open."}</p>}
          </div>
        </div>
      )}
      {message && <p className="rounded-md border bg-muted/40 p-2 text-[11px]">{message}</p>}
    </div>
  );
}
