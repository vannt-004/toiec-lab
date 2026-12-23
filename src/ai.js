// Kết nối Google AI Studio (Gemini API) để chữa bài viết.
// - API key người học tự lấy ở aistudio.google.com/apikey, lưu trong localStorage của máy này.
//   Khóa lưu KHÔNG bắt đầu bằng "ets-" nên KHÔNG nằm trong file sao lưu tiến độ trên Drive.
//   Muốn dùng trên nhiều máy: bật đồng bộ key (ai-key-sync.js) → lưu riêng trong thư mục ẩn của app trên Drive.
// - Tên model thay đổi liên tục, nên không cố định: lấy danh sách model mà key được dùng rồi tự chọn bản Flash mới nhất.
// - Gọi thẳng từ trình duyệt bằng generateContent, yêu cầu trả JSON theo schema.

const STORE = "toeic-ai-v1";
const BASE = "https://generativelanguage.googleapis.com/v1beta";
export const FALLBACK_MODEL = "gemini-flash-latest";
export const KEY_URL = "https://aistudio.google.com/apikey";
const EVT = "toeic-ai-changed";

export function aiConf() {
  try {
    return { key: "", model: "", models: [], ...JSON.parse(localStorage.getItem(STORE) || "{}") };
  } catch {
    return { key: "", model: "", models: [] };
  }
}
export function saveAiConf(patch) {
  const next = patch === null ? { key: "", model: "", models: [] } : { ...aiConf(), ...patch };
  try {
    if (patch === null) localStorage.removeItem(STORE);
    else localStorage.setItem(STORE, JSON.stringify(next));
  } catch {}
  dispatchEvent(new CustomEvent(EVT));
  return next;
}
export const hasAi = () => !!aiConf().key;
export const onAiChange = (fn) => (addEventListener(EVT, fn), () => removeEventListener(EVT, fn));

export class AiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// Lỗi của Google → câu tiếng Việt dễ hiểu.
function explain(status, body) {
  const msg = body?.error?.message || "";
  const reason = JSON.stringify(body?.error?.details || "");
  if (status === 400 && /API_KEY_INVALID|API key not valid/i.test(msg + reason)) return new AiError("key", "API key không hợp lệ. Kiểm tra lại key trong Google AI Studio.");
  if (status === 400 && /location is not supported/i.test(msg)) return new AiError("region", "Gemini API chưa hỗ trợ khu vực mạng hiện tại.");
  // Key mới tạo cần khoảng một phút để có hiệu lực; key cũ phải được giới hạn chỉ dùng cho Gemini API mới được nhận.
  if (status === 401) return new AiError("key", "Key chưa dùng được. Key vừa tạo cần khoảng 1 phút để có hiệu lực — đợi một chút rồi bấm Kiểm tra lại.");
  if (status === 403)
    return new AiError("key", "Key không có quyền dùng Gemini API. Vào Google AI Studio → API keys: giới hạn key chỉ dùng cho Gemini API (Restrict to Gemini API only) hoặc tạo key mới, rồi kết nối lại.");
  if (status === 404) return new AiError("model", "Model này không còn hoặc key không được dùng. Chọn model khác trong phần kết nối AI.");
  if (status === 429) return new AiError("quota", "Đã chạm giới hạn lượt gọi của key. Đợi khoảng một phút rồi thử lại.");
  if (status >= 500) return new AiError("server", "Máy chủ Gemini đang bận. Thử lại sau ít phút.");
  return new AiError("bad", msg ? `Gemini báo lỗi: ${msg}` : `Gemini báo lỗi (${status}).`);
}

async function call(path, { key, method = "GET", body, signal, timeout = 60000 }) {
  const ctl = new AbortController();
  const stop = () => ctl.abort();
  signal?.addEventListener("abort", stop);
  const t = setTimeout(stop, timeout);
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { "x-goog-api-key": key, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl.signal,
    });
  } catch (e) {
    if (signal?.aborted) throw new AiError("abort", "Đã hủy.");
    if (ctl.signal.aborted) throw new AiError("timeout", "Gemini phản hồi quá lâu. Thử lại hoặc chọn model nhanh hơn (Flash).");
    throw new AiError("network", "Không kết nối được tới Gemini. Kiểm tra mạng rồi thử lại.");
  } finally {
    clearTimeout(t);
    signal?.removeEventListener("abort", stop);
  }
  let data = null;
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) throw explain(res.status, data);
  return data;
}

// Model dùng được để sinh văn bản (bỏ embedding, ảnh, giọng nói, realtime…).
const SKIP = /embed|aqa|imagen|image|tts|audio|speech|live|veo|vision|robotics|computer-use|learnlm|gemma|native/i;
const versionOf = (id) => parseFloat((id.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || "0");
export async function listModels(key, signal) {
  const out = [];
  let page = "";
  for (let i = 0; i < 5; i++) {
    const data = await call(`/models?pageSize=200${page ? "&pageToken=" + encodeURIComponent(page) : ""}`, { key, signal, timeout: 20000 });
    for (const m of data.models || []) {
      const id = String(m.name || "").replace(/^models\//, "");
      if (!/gemini/i.test(id) || SKIP.test(id)) continue;
      if (!(m.supportedGenerationMethods || []).includes("generateContent")) continue;
      out.push({ id, label: m.displayName || id });
    }
    page = data.nextPageToken;
    if (!page) break;
  }
  // Flash (không lite) bản ổn định mới nhất lên đầu, rồi tới các model khác theo phiên bản.
  const rank = (m) => {
    const id = m.id;
    let s = versionOf(id) * 10;
    if (/flash/i.test(id) && !/lite/i.test(id)) s += 1000;
    else if (/lite/i.test(id)) s += 500;
    if (/preview|exp|experimental/i.test(id)) s -= 300;
    if (/latest/i.test(id)) s += 50;
    return s;
  };
  return out.sort((a, b) => rank(b) - rank(a) || a.id.localeCompare(b.id));
}

// Kết nối key: kiểm tra bằng cách lấy danh sách model, lưu key + model mặc định.
export async function connect(key, signal) {
  key = String(key || "").trim();
  if (!key) throw new AiError("key", "Dán API key vào trước.");
  const models = await listModels(key, signal);
  if (!models.length) throw new AiError("model", "Key này không dùng được model Gemini nào để sinh văn bản.");
  const cur = aiConf().model;
  const model = models.some((m) => m.id === cur) ? cur : models[0].id;
  return saveAiConf({ key, model, models });
}

const fence = (s) => String(s || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
function parseJSON(text) {
  const t = fence(text);
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf("{"),
      b = t.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
    throw new AiError("parse", "Gemini trả về nội dung không đọc được. Thử lại lần nữa.");
  }
}

// Model cũ có thể chưa nhận responseJsonSchema → lùi về responseSchema rồi về JSON thường (schema nằm trong lời nhắc).
let schemaMode = 0; // 0: responseJsonSchema · 1: responseSchema · 2: chỉ responseMimeType
const toOpenApi = (s) => {
  if (Array.isArray(s)) return s.map(toOpenApi);
  if (!s || typeof s !== "object") return s;
  const o = {};
  for (const [k, v] of Object.entries(s)) o[k] = k === "type" ? String(v).toUpperCase() : k === "additionalProperties" ? undefined : toOpenApi(v);
  return o;
};

/** Gọi Gemini, nhận về object JSON theo schema. */
export async function askJSON({ system, prompt, schema, temperature = 0.4, signal }) {
  const { key, model } = aiConf();
  if (!key) throw new AiError("nokey", "Chưa kết nối AI. Dán API key của Google AI Studio để dùng tính năng chữa bài.");
  const id = model || FALLBACK_MODEL;
  for (let mode = schemaMode; mode <= 2; mode++) {
    const generationConfig = { temperature, responseMimeType: "application/json" };
    if (mode === 0) generationConfig.responseJsonSchema = schema;
    if (mode === 1) generationConfig.responseSchema = toOpenApi(schema);
    const text = mode === 2 ? `${prompt}\n\nTrả về DUY NHẤT một object JSON đúng schema sau:\n${JSON.stringify(schema)}` : prompt;
    let data;
    try {
      data = await call(`/models/${encodeURIComponent(id)}:generateContent`, {
        key,
        method: "POST",
        signal,
        body: {
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text }] }],
          generationConfig,
        },
      });
    } catch (e) {
      // lỗi do trường schema không được hỗ trợ → thử cách kế tiếp
      if (e.code === "bad" && mode < 2 && /schema|response_?json_?schema|response_?schema|Unknown name|Invalid JSON payload/i.test(e.message)) {
        schemaMode = mode + 1;
        continue;
      }
      throw e;
    }
    const block = data?.promptFeedback?.blockReason;
    if (block) throw new AiError("blocked", "Gemini từ chối xử lý nội dung này. Sửa lại bài rồi thử lại.");
    const cand = data?.candidates?.[0];
    const out = (cand?.content?.parts || []).filter((p) => !p.thought && p.text).map((p) => p.text).join("");
    if (!out) {
      if (cand?.finishReason === "MAX_TOKENS") throw new AiError("long", "Bài quá dài so với giới hạn của model. Thử model khác hoặc rút gọn bài.");
      throw new AiError("empty", "Gemini không trả lời. Thử lại lần nữa.");
    }
    return { data: parseJSON(out), model: id };
  }
  throw new AiError("bad", "Model hiện tại không trả được JSON. Chọn model khác.");
}
