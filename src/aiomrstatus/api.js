// AI-OMR status relay (2026-09-30).
//
// ai-omr-agnostic scripts/status_push.py gathers the project's state (curated narrative +
// automatic metrics) and POSTs it here every 10 minutes and at every milestone; the
// /ai-omr/status page reads it back. Latest snapshot only, in TRAIN_KV under its own key.
//
//   POST /api/ai-omr/status   Authorization: Bearer <TRAIN_PUSH_TOKEN>
//   GET  /api/ai-omr/status   behind the site password (the Worker gates it before we get here)

//   DELETE /api/ai-omr/status  behind the site password; body {section: "decisions" | "next", text}: the owner
//                              removes an item on the page (2026-11-19 「讓我在上面可以直接移除已經不需要的項目」).
//                              The removed texts are kept in TRAIN_KV and filtered out of every later snapshot;
//   POST /api/ai-omr/status?dismissed=1 (bearer) gives them to status_push.py, which takes them out of
//                              docs/status.json on the owner's PC.

//   PUT /api/ai-omr/status     behind the site password; body {text, choice: "yes" | "no" | "other", note}: the owner
//                              answers an item of 需要你处理的事 (2026-11-22 「整合到狀態頁」). Answers are kept in
//                              TRAIN_KV, shown back by GET (answers: [...]) and handed to status_push.py by
//   POST /api/ai-omr/status?answers=1 (bearer), which also marks them as seen by the owner's PC.

const KEY = "ai-omr-status";
const ANSWERS_KEY = "ai-omr-status-answers";
const CHOICES = ["yes", "no", "other"];

async function answers(env) {
  try { return JSON.parse((await env.TRAIN_KV.get(ANSWERS_KEY)) || "[]"); } catch { return []; }
}
const DISMISSED_KEY = "ai-omr-status-dismissed";
const SECTIONS = ["decisions", "next"];
const KEEP_DAYS = 60;
const KEEP_MAX = 300;

async function dismissed(env) {
  try { return JSON.parse((await env.TRAIN_KV.get(DISMISSED_KEY)) || "[]"); } catch { return []; }
}

function without(state, gone) {
  const curated = state && state.curated;
  if (!curated || !gone.length) return state;
  const out = { ...curated };
  for (const section of SECTIONS) {
    const drop = new Set(gone.filter((g) => g.section === section).map((g) => g.text));
    if (Array.isArray(out[section]) && drop.size) out[section] = out[section].filter((t) => !drop.has(t));
  }
  return { ...state, curated: out };
}
const MAX_BYTES = 512 * 1024;
export const STATUS_API = "/api/ai-omr/status";

export async function handleAiOmrStatusApi(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== STATUS_API) return null;

  if (request.method === "POST") {
    const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!env.TRAIN_PUSH_TOKEN || token !== env.TRAIN_PUSH_TOKEN) {
      return new Response("unauthorized", { status: 401 });
    }
    if (url.searchParams.get("answers")) {
      const list = await answers(env);
      if (list.some((a) => !a.seen)) {
        await env.TRAIN_KV.put(ANSWERS_KEY, JSON.stringify(list.map((a) => ({ ...a, seen: true }))));
      }
      return new Response(JSON.stringify(list), {
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
      });
    }
    if (url.searchParams.get("dismissed")) {
      return new Response(JSON.stringify(await dismissed(env)), {
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
      });
    }
    const body = await request.text();
    if (body.length > MAX_BYTES) return new Response("too large", { status: 413 });
    let state;
    try { state = JSON.parse(body); } catch { return new Response("not json", { status: 400 }); }
    await env.TRAIN_KV.put(KEY, JSON.stringify({ pushed_at: new Date().toISOString(), state }));
    return new Response("ok");
  }

  if (request.method === "GET") {
    let stored = await env.TRAIN_KV.get(KEY);
    if (stored) {
      try {
        const snap = JSON.parse(stored);
        stored = JSON.stringify({ ...snap, state: without(snap.state, await dismissed(env)), answers: await answers(env) });
      } catch { /* serve the snapshot as it is */ }
    }
    return new Response(stored || JSON.stringify({ pushed_at: null, state: null }), {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }
  if (request.method === "PUT") {
    let body;
    try { body = await request.json(); } catch { return new Response("not json", { status: 400 }); }
    const text = body && body.text, choice = body && body.choice;
    const note = typeof (body && body.note) === "string" ? body.note.slice(0, 4000) : "";
    if (typeof text !== "string" || !text || text.length > 8000 || !CHOICES.includes(choice) || (choice === "other" && !note.trim())) {
      return new Response("bad answer", { status: 400 });
    }
    const cutoff = Date.now() - KEEP_DAYS * 86400 * 1000;
    let list = (await answers(env)).filter((a) => Date.parse(a.at) > cutoff && a.text !== text);
    list.push({ text, choice, note, at: new Date().toISOString(), seen: false });
    list = list.slice(-KEEP_MAX);
    await env.TRAIN_KV.put(ANSWERS_KEY, JSON.stringify(list));
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }
  if (request.method === "DELETE") {
    let body;
    try { body = await request.json(); } catch { return new Response("not json", { status: 400 }); }
    const section = body && body.section, text = body && body.text;
    if (!SECTIONS.includes(section) || typeof text !== "string" || !text || text.length > 8000) {
      return new Response("bad item", { status: 400 });
    }
    const cutoff = Date.now() - KEEP_DAYS * 86400 * 1000;
    let list = (await dismissed(env)).filter((g) => Date.parse(g.at) > cutoff && !(g.section === section && g.text === text));
    list.push({ section, text, at: new Date().toISOString() });
    list = list.slice(-KEEP_MAX);
    await env.TRAIN_KV.put(DISMISSED_KEY, JSON.stringify(list));
    return new Response(JSON.stringify({ ok: true, dismissed: list.length }), {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }
  return new Response("method not allowed", { status: 405 });
}
