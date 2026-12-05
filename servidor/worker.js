// Intermediário do VitaHub (Cloudflare Worker). A chave fica no segredo GEMINI_KEY, nunca neste arquivo.
const ORIGIN = 'https://theabonissio-sys.github.io';
// o modelo mais preciso vai primeiro; o leve é a reserva
const MODELS = [['gemini-3.8-flash', 'low'], ['gemini-3.5-flash-lite', 'low']];
const PER_MINUTE = 6; // pedidos por pessoa; contagem simples, zera quando o Worker reinicia
const hits = new Map();

export default {
  async fetch(request, env) {
    const cors = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST' };
    const reply = (status, body) => new Response(body, { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (request.headers.get('Origin') !== ORIGIN) return reply(403, '{}');
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return reply(405, '{}');

    const ip = request.headers.get('CF-Connecting-IP') || '?', minute = Math.floor(Date.now() / 60000);
    const seen = hits.get(ip), count = seen?.minute === minute ? seen.count + 1 : 1;
    if (hits.size > 5000) hits.clear();
    hits.set(ip, { minute, count });
    if (count > PER_MINUTE) return reply(429, '{}');

    const raw = await request.text();
    if (raw.length > 2000000) return reply(413, '{}');
    let data;
    try { data = JSON.parse(raw); } catch { return reply(400, '{}'); }
    const { prompt, image } = data || {};
    if (typeof prompt !== 'string' || prompt.length > 6000 || (image && typeof image !== 'string')) return reply(400, '{}');

    const parts = [{ text: prompt }];
    if (image) parts.push({ inline_data: { mime_type: 'image/jpeg', data: image } });
    let status = 502;
    for (const [i, [model, thinkingLevel]] of MODELS.entries()) {
      let r;
      try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
        body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 4096, thinkingConfig: { thinkingLevel } } }),
        signal: AbortSignal.timeout(i ? 6000 : 8000), // juntos ficam abaixo de 15 s
      }); } catch { status = 504; continue; }
      if (r.ok) return reply(200, await r.text());
      status = r.status;
      if (![404, 429, 500, 503].includes(status)) break;
    }
    return reply(status, '{}');
  },
};
