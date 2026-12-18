// A separate, chronological log. No access to the other status feed or its decisions.
const key = "ai-omr:codex:milestones:v1";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const reply = (status, body = "") => new Response(body, {status, headers});
const encode = x => String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const fields = ["date","title","result","checks","next"];

export async function codexPush(request, env) {
  if (request.method !== "POST") return reply(405);
  if (!env.TRAIN_PUSH_TOKEN || request.headers.get("Authorization") !== "Bearer " + env.TRAIN_PUSH_TOKEN)
    return reply(401);
  const input = await request.json().catch(() => null);
  const valid = item => item && Object.keys(item).length === fields.length &&
    fields.every(f => typeof item[f] === "string" && item[f].trim() && item[f].length <= 650) &&
    /^\d{4}-\d{2}-\d{2}T\d\d:\d\d:\d\dZ$/.test(item.date) && Number.isFinite(Date.parse(item.date));
  if (!Array.isArray(input) || !input.length || input.length > 50 ||
      !input.every((item,i) => valid(item) && (!i || item.date < input[i-1].date))) return reply(400);
  const data = JSON.stringify(input);
  if (new URL(request.url).searchParams.has("verify")) {
    return reply((await env.TRAIN_KV.get(key)) === data ? 200 : 409, "verification");
  }
  await env.TRAIN_KV.put(key, data);
  return reply(200, "saved");
}

export async function codexPage(request, env) {
  if (!["GET","HEAD"].includes(request.method)) return reply(405);
  const items = JSON.parse(await env.TRAIN_KV.get(key) || "[]");
  const time = new Intl.DateTimeFormat("en-US", {dateStyle:"medium",timeStyle:"short",timeZone:"America/Los_Angeles"});
  const rows = items.map((item,i) => `<details>
    <summary><span>
    <span class="stamp">${i===0?"Latest · ":""}${time.format(new Date(item.date))} PT</span>
    <strong>${encode(item.title)}</strong></span></summary>
    <section>
    <p>${encode(item.result)}</p>
    <h2>Verification</h2><p>${encode(item.checks)}</p>
    <aside><h2>${i?"Planned at the time":"Next check"}</h2>${encode(item.next)}</aside>
  </section></details>`).join("");
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Codex progress · AI OMR</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f8f7f2;color:#192f34;font:16px/1.5 system-ui}
main{width:min(100% - 36px,740px);margin:auto;padding:24px 0 60px}
nav{display:flex;justify-content:space-between;align-items:center}
a,.stamp,h2,summary::after{color:#08665c}nav,h2{font-size:14px}
h1{font:normal clamp(32px,6vw,46px)/1.1 Georgia,serif;letter-spacing:-.03em;margin:26px 0 20px}
details{border-bottom:1px solid #becbc7}details:first-of-type{border-top:2px solid #08665c}
summary{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:13px 0;cursor:pointer;list-style:none}
summary::-webkit-details-marker{display:none}
summary::after{content:"+";font:24px/1 system-ui}details[open] summary::after{content:"−"}
summary:hover strong,summary:focus-visible strong{color:#08665c}
.stamp{display:block;font-size:12px;margin-bottom:2px;font-variant-numeric:tabular-nums}
section{font-size:15px;padding:0 0 16px}h2{margin:0 0 3px}p{margin:0 0 12px}
aside{padding:10px 14px;background:#e5efea;border-left:3px solid #08665c}
</style><main><nav><strong>AI OMR</strong><a href="/ai-omr/status/">Claude status ↗</a></nav>
<h1>Codex progress</h1>
${rows || "<p>Waiting for the first verified milestone.</p>"}</main></html>`, {
    headers: {...headers,"Content-Type":"text/html; charset=utf-8",
      "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"}
  });
}
