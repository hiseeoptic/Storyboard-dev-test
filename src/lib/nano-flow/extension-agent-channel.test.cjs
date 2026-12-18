// v1.8.21 — Flow mới chat với Agent qua Google WebChannel
// (…/v1/flowCreationAgent/streamCreationAgentChat/channel). Các test này chạy inject.js
// thật trong một "trình duyệt" tối giản, bơm dữ liệu kênh từng khúc và kiểm tra extension
// nhận ra ảnh Agent vừa tạo (agentResult) để sidepanel điền tin nhắn kế tiếp.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const extensionRoot = path.resolve(__dirname, "../../../extension/autoflowreel1.8.7-affiliate");
const injectSrc = fs.readFileSync(path.join(extensionRoot, "inject.js"), "utf8");
const AgentPlan = require(path.join(extensionRoot, "agent_plan.js"));

const PID = "0f1e2d3c-4b5a-4968-8776-655443322110";
const CHANNEL = "https://aisandbox-pa-webchannel.clients6.google.com/v1/flowCreationAgent/streamCreationAgentChat/channel";
const ID = (n) => `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;

function makeBrowser(fetchImpl) {
  const posts = [];
  const listeners = {};
  const timers = [];
  class FakeXHR {
    constructor() { this.handlers = {}; this.responseText = ""; this.status = 200; this.readyState = 0; }
    open() {}
    setRequestHeader() {}
    send() {}
    addEventListener(type, fn) { (this.handlers[type] = this.handlers[type] || []).push(fn); }
    fire(type) { (this.handlers[type] || []).forEach((fn) => fn.call(this, {})); }
  }
  const window = {
    location: { pathname: `/project/${PID}`, hostname: "flow.google.com", href: `https://flow.google.com/project/${PID}` },
    fetch: fetchImpl ? async () => fetchImpl() : async () => new Response("", { status: 200 }),
    addEventListener: (type, fn) => { (listeners[type] = listeners[type] || []).push(fn); },
    postMessage: (data) => { posts.push(data); },
    WIZ_global_data: {},
  };
  window.window = window;
  window.self = window;
  const context = {
    window, self: window, location: window.location,
    document: { documentElement: { lang: "vi" }, querySelectorAll: () => [], querySelector: () => null, addEventListener() {} },
    navigator: { language: "vi" },
    XMLHttpRequest: FakeXHR,
    history: { pushState() {}, replaceState() {}, state: null },
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    console, JSON, Math, Date, Promise, Error, Array, Object, String, Number, Boolean, RegExp, Map, Set,
    TextDecoder, TextEncoder, URL, URLSearchParams, AbortController, Blob, Response, ReadableStream, encodeURIComponent, decodeURIComponent,
    PopStateEvent: class {}, Event: class {}, CustomEvent: class {},
  };
  vm.createContext(context);
  vm.runInContext(injectSrc, context, { filename: "inject.js" });
  // Bật "nghe kết quả Agent" như sidepanel làm khi bắt đầu chế độ Agent.
  (listeners.message || []).forEach((fn) => { try { fn({ source: window, data: { __afAgentWatch: true, on: true, images: false } }); } catch (e) {} });
  return { window, context, posts, timers, FakeXHR: context.XMLHttpRequest };
}

const frame = (payload) => { const body = JSON.stringify(payload); return `${body.length}\n${body}\n`; };
const results = (posts) => posts.filter((p) => p && p.kind === "agentResult");
const flush = () => new Promise((r) => setImmediate(r));

test("object-style tool calls on the new WebChannel are read chunk by chunk", async () => {
  const b = makeBrowser();
  // Tin nhắn người dùng gửi qua kênh (POST) = bắt đầu lượt.
  const post = new b.FakeXHR();
  post.open("POST", CHANNEL + "?VER=8&RID=1234");
  post.send("count=1&ofs=0&req0___data__=" + encodeURIComponent(JSON.stringify({ text: "MESSAGE 1 — " + "x".repeat(800) })));
  await flush();
  assert.ok(b.posts.some((p) => p.kind === "agentEvent" && p.event === "turnStart"), "turn start seen");

  // Kênh nhận (GET, mở liên tục) — dữ liệu về dần, khúc thứ hai bị cắt giữa chừng.
  const back = new b.FakeXHR();
  back.open("GET", CHANNEL + "?VER=8&RID=rpc&SID=abc&TYPE=xmlhttp");
  back.send();
  const call = frame([[3, [{ toolCall: { id: "call-1", name: "generate_image", args: { prompt: "SHEET 01 – character sheet: Na\n{\"type\":\"photoreal_character_board_sheet\"}", aspectRatio: "16:9" } } }]]]);
  const result = frame([[4, [{ toolResponse: { id: "call-1", name: "generate_image", response: { mediaId: ID(1), displayName: "SHEET 01 – character sheet: Na", status: "MEDIA_STATUS_SUCCESSFUL" } } }]]]);
  back.readyState = 3;
  back.responseText = call + result.slice(0, 40);
  back.fire("progress");
  assert.equal(results(b.posts).length, 0, "an unfinished chunk is not read yet");
  back.responseText = call + result;
  back.fire("progress");
  const got = results(b.posts);
  assert.equal(got.length, 1);
  assert.equal(got[0].mediaId, ID(1));
  assert.equal(got[0].mediaKind, "image");
  assert.match(got[0].prompt, /^SHEET 01/);
  // Sidepanel ghép đúng mục SHEET 01.
  const ctx = { sheets: [{ key: "SHEET 01", prompt: "p" }], locs: [], thumb: null, shots: [] };
  assert.equal(AgentPlan.matchKey(ctx, got[0]), "SHEET 01");
  // Kênh mở liên tục: một khúc dữ liệu không phải hết lượt.
  assert.ok(!b.posts.some((p) => p.kind === "agentEvent" && p.event === "turnEnd"));
});

test("positional (JSPB) tool calls nested as JSON strings in channel frames are read too", async () => {
  const b = makeBrowser();
  const back = new b.FakeXHR();
  back.open("GET", CHANNEL + "?VER=8&RID=rpc&SID=abc&TYPE=xmlhttp");
  back.send();
  const jspb = JSON.stringify(["generate_image", "generate_image", [[
    ["prompt", [null, null, "LOCATION 01 – location plate: Dining-kitchen nook\n{...}"]],
    ["media_id", [null, null, ID(2)]],
    ["display_name", [null, null, "LOCATION 01 – location plate"]],
  ]], "ph-2"]);
  back.responseText = frame([[7, [jspb]]]);
  back.fire("load");
  await flush();
  const got = results(b.posts);
  assert.equal(got.length, 1);
  assert.equal(got[0].mediaId, ID(2));
  const ctx = { sheets: [], locs: [{ key: "LOCATION 01", prompt: "p" }], thumb: null, shots: [] };
  assert.equal(AgentPlan.matchKey(ctx, got[0]), "LOCATION 01");
});

test("the same channel through fetch streaming is read as it arrives", async () => {
  const enc = new TextEncoder();
  const parts = [
    frame([[1, [{ functionCall: { name: "generate_image", args: { prompt: "THUMBNAIL\n{...}" }, id: "c9" } }]]]),
    frame([[2, [{ functionResponse: { name: "generate_image", id: "c9", response: { media: { mediaId: ID(3) } } } }]]]),
  ];
  let i = 0;
  const b = makeBrowser(() => new Response(new ReadableStream({
    pull(ctrl) { if (i < parts.length) ctrl.enqueue(enc.encode(parts[i++])); else ctrl.close(); },
  }), { status: 200 }));
  await b.window.fetch(CHANNEL + "?VER=8&RID=rpc&SID=abc&TYPE=xmlhttp", { method: "GET" });
  for (let k = 0; k < 20 && !results(b.posts).length; k++) await flush();
  const got = results(b.posts);
  assert.equal(got.length, 1);
  assert.equal(got[0].mediaId, ID(3));
  assert.equal(AgentPlan.matchKey({ sheets: [], locs: [], thumb: { prompt: "p" }, shots: [] }, got[0]), "THUMBNAIL");
});

test("listing fallback pairs each titled prompt with its own media id", () => {
  // Hàm thuần lấy từ inject.js: ghép mã ảnh ↔ prompt có tiêu đề trong danh sách media.
  // agentListingPairs nằm trong IIFE của inject.js → trích đúng hàm đó ra để chạy.
  // Hàm trong IIFE thụt 2 dấu cách và đóng bằng "\n  }\n" (đếm ngoặc sẽ vấp regex /^[[{]/).
  const grab = (name) => {
    const i = injectSrc.indexOf("  function " + name + "(");
    const j = injectSrc.indexOf("\n  }\n", i);
    assert.ok(i !== -1 && j !== -1, name);
    return injectSrc.slice(i, j + 4);
  };
  const consts = injectSrc.match(/const AGENT_TITLE_RE = .*;\n/)[0] + injectSrc.match(/const AGENT_UUID_RE = .*;\n/)[0];
  const fn = new Function(consts + grab("agentExpand") + grab("agentListingPairs") + "; return agentListingPairs;")();
  const listing = [[
    [null, null, ID(4), [["SHEET 02 – character sheet: Mẹ\n{...}"], [ID(1)]]],  // tham chiếu nằm sâu hơn, không nhầm
    [null, null, ID(5), [["SHOT 01 – keyframe\n{...}"]]],
    [null, null, ID(6), [["A manual image nobody titled"]]],
  ]];
  const pairs = fn(listing);
  assert.deepEqual(pairs.map((p) => [p.id, p.prompt.slice(0, 7)]), [[ID(4), "SHEET 0"], [ID(5), "SHOT 01"]]);
});

test("the old StreamChat response (batchexecute wrb.fr) still works and still ends the turn", async () => {
  const call = ["generate_image", "generate_image", [[
    ["prompt", [null, null, "SHEET 03 – character sheet: Bố\n{...}"]],
    ["media_id", [null, null, ID(7)]],
  ]], "ph-7"];
  const body = ")]}'\n" + frame([["wrb.fr", "x", JSON.stringify([call])]]);
  const b = makeBrowser(() => new Response(body, { status: 200 }));
  await b.window.fetch("https://flow.google.com/$rpc/google.internal.labs.aisandbox.v1.FlowCreationAgentService/StreamChat", { method: "POST", body: "x" });
  for (let k = 0; k < 20 && !b.posts.some((p) => p.kind === "agentEvent" && p.event === "turnEnd"); k++) await flush();
  const got = results(b.posts);
  assert.equal(got.length, 1);
  assert.equal(got[0].mediaId, ID(7));
  assert.ok(b.posts.some((p) => p.kind === "agentEvent" && p.event === "turnEnd"));
});
