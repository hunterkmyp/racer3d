// 대전 중계 서버(TURN) 표를 내주는 작은 서버 — Cloudflare Workers 에 붙여 넣어 씀. 비밀 값은 코드가 아니라 Worker 의 Secret 에 넣음: TURN_KEY_ID, TURN_KEY_API_TOKEN
const ORIGIN = "https://hunterkmyp.github.io";   // 이 주소에서 온 요청만 받음 (브라우저 기준. 완전한 차단은 아니므로 Cloudflare 의 요청 수 제한도 함께 켜기)
export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Methods": "POST", "Vary": "Origin", "Cache-Control": "no-store" };
    if (req.headers.get("Origin") !== ORIGIN) return new Response("forbidden", { status: 403 });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return new Response("method", { status: 405, headers: cors });
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, { method: "POST", headers: { Authorization: "Bearer " + env.TURN_KEY_API_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify({ ttl: 7200 }) });   // 2시간짜리 표
    if (!r.ok) return new Response("turn", { status: 502, headers: cors });
    return new Response(await r.text(), { headers: { ...cors, "Content-Type": "application/json" } });
  },
};
