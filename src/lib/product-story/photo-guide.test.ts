import assert from "node:assert/strict";
import test from "node:test";
import {
  boxFromPoints,
  boxOnFrame,
  clampBox,
  fitContain,
  frameLayout,
  guessIcon,
  guideText,
  marksFromParts,
  stepAnimation,
  stepTitle,
  wrapText,
  zoomFor,
} from "./photo-guide.ts";

test("boxes stay inside the photo whatever the drag direction", () => {
  const b = boxFromPoints(0.8, 0.9, 0.2, 0.3);
  const near = (a: number, e: number) => assert.ok(Math.abs(a - e) < 1e-9, `${a} ≈ ${e}`);
  near(b.x, 0.2); near(b.y, 0.3); near(b.w, 0.6); near(b.h, 0.6);
  const c = clampBox({ x: 0.95, y: 0.95, w: 0.3, h: 0.3 });
  assert.ok(c.x + c.w <= 1 && c.y + c.h <= 1);
  const tiny = clampBox({ x: 0.5, y: 0.5, w: 0, h: 0 });
  assert.ok(tiny.w >= 0.02 && tiny.h >= 0.02);
});

test("AI parts become marks; parts without a box are flagged as guesses", () => {
  const marks = marksFromParts(
    [
      { name: "Khe SIM", purpose: "Lắp SIM 4G", image: 1, box: { x: 0.1, y: 0.2, w: 0.2, h: 0.1 } },
      { name: "Khe thẻ nhớ", image: 5 },
    ],
    [{ title: "Lắp SIM", action: "Đẩy SIM vào khe đến khi nghe tách", part: "khe sim" }],
    2,
  );
  assert.equal(marks.length, 2);
  assert.equal(marks[0]!.icon, "sim");
  assert.equal(marks[0]!.note, "Đẩy SIM vào khe đến khi nghe tách");
  assert.equal(marks[0]!.image, 1);
  assert.equal(marks[0]!.guess, undefined);
  assert.equal(marks[1]!.icon, "card");
  assert.equal(marks[1]!.guess, true);
  assert.equal(marks[1]!.image, 1, "image index clamped to the photos we have");
});

test("icons are guessed from Vietnamese part names", () => {
  assert.equal(guessIcon("Nút nguồn"), "power");
  assert.equal(guessIcon("Cổng sạc Type-C"), "plug");
  assert.equal(guessIcon("Đèn báo LED"), "light");
  assert.equal(guessIcon("Lỗ reset"), "tap");
});

test("frame geometry: the photo fits, boxes map, zoom stays inside the photo", () => {
  for (const aspect of ["9:16", "16:9"] as const) {
    const L = frameLayout(aspect);
    const photo = fitContain(1200, 1600, L.photoRegion);
    assert.ok(photo.x >= L.photoRegion.x - 0.001 && photo.x + photo.w <= L.photoRegion.x + L.photoRegion.w + 0.001);
    const box = boxOnFrame({ x: 0.9, y: 0.9, w: 0.08, h: 0.08 }, photo);
    const z = zoomFor(box, photo);
    assert.ok(z.scale >= 1 && z.scale <= 2.4);
    const vw = photo.w / z.scale;
    const vh = photo.h / z.scale;
    assert.ok(z.cx - vw / 2 >= photo.x - 0.001 && z.cx + vw / 2 <= photo.x + photo.w + 0.001);
    assert.ok(z.cy - vh / 2 >= photo.y - 0.001 && z.cy + vh / 2 <= photo.y + photo.h + 0.001);
  }
});

test("animation: fades in, zooms, shows the label, fades out", () => {
  assert.equal(stepAnimation(0).fade, 0);
  const mid = stepAnimation(2);
  assert.equal(mid.fade, 1);
  assert.equal(mid.zoom, 1);
  assert.equal(mid.label, 1);
  assert.ok(stepAnimation(3.59).fade < 0.2);
});

test("titles, wrapping and the guide text", () => {
  assert.deepEqual(stepTitle(0, 3, { label: "Khe SIM" }), { kicker: "Bước 1/3", title: "Khe SIM" });
  assert.deepEqual(stepTitle(0, 1, { label: " " }), { kicker: "Hướng dẫn", title: "Bước 1" });
  const rows = wrapText("một hai ba bốn năm sáu bảy tám chín mười", 10, (s) => s.length, 2);
  assert.equal(rows.length, 2);
  assert.ok(rows[1]!.endsWith("…"));
  const text = guideText("Camera 4G", [
    { id: "a", image: 0, box: { x: 0, y: 0, w: 0.1, h: 0.1 }, label: "Khe SIM", note: "Lắp SIM", icon: "sim", shape: "box" },
  ], "9:16");
  assert.match(text, /Bước 1: Khe SIM — Lắp SIM/);
  assert.match(text, /buoc-01\.png/);
  assert.match(text, /9:16/);
});
