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
  const rows = items.map((item,i) => `<article>
    <div class="stamp">${i===0?"Latest · ":""}${time.format(new Date(item.date))} PT</div>
    <h2>${encode(item.title)}</h2>
    <p>${encode(item.result)}</p>
    <h3>Verification</h3><p>${encode(item.checks)}</p>
    <aside><h3>${i?"Planned at the time":"Next check"}</h3>${encode(item.next)}</aside>
  </article>`).join("");
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Codex progress · AI OMR</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f8f7f2;color:#192f34;font:17px/1.55 system-ui}
main{width:min(100% - 40px,760px);margin:0 auto;padding:36px 0 80px}
nav{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #becbc7;padding-bottom:18px}
a,.stamp,h3{color:#08665c}nav,.stamp,h3{font-size:14px;font-weight:650}
h1,h2{font:normal clamp(40px,8vw,66px)/1.08 Georgia,serif;letter-spacing:-.035em;margin:40px 0 14px}
h2{font-size:clamp(28px,5vw,38px);margin:12px 0 18px}
article{padding:30px 0;border-top:1px solid #becbc7}
article:first-of-type{border-top:3px solid #08665c;margin-top:32px}
h3{margin:0 0 4px}p{margin:0 0 20px}aside{padding:16px 20px;background:#e5efea;border-left:3px solid #08665c}
</style><main><nav><strong>AI OMR</strong><a href="/ai-omr/status/">Claude status ↗</a></nav>
<h1>Codex progress</h1><p>Recognition, editing and playback milestones. Review flags indicate where to check the score. They don’t measure accuracy.</p>
${rows || "<p>Waiting for the first verified milestone.</p>"}</main></html>`, {
    headers: {...headers,"Content-Type":"text/html; charset=utf-8",
      "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"}
  });
}
