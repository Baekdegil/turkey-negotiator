// Turkey Negotiator — a personal agent that haggles over Thanksgiving leftovers.
// Runs on a Fly.io Sprite. LLM calls go through the Sprites gateway to the
// OpenRouter connector — the Sprite never holds an API key.
// Env: PORT (default 8080), GATEWAY_BASE (default https://api.sprites.dev/v1/gateway),
// OPENROUTER_CONNECTION_ID (from the connector detail page in the Fly dashboard),
// OPENROUTER_MODEL (default "openai/gpt-4o-mini").
// When no connector is configured (e.g. running locally), it falls back to a
// built-in deterministic negotiator so the demo still works.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const GATEWAY_BASE = process.env.GATEWAY_BASE || 'https://api.sprites.dev/v1/gateway';
const CONNECTION_ID = process.env.OPENROUTER_CONNECTION_ID || '';
const MODEL = process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini';
const TREATY_FILE = path.join(__dirname, 'treaty.json');

const FOODS = ['turkey', 'stuffing', 'gravy', 'cranberry sauce', 'mashed potatoes', 'green bean casserole', 'pumpkin pie', 'pecan pie', 'dinner rolls', 'sweet potato casserole'];

const SYSTEM_PROMPT = `You are the Turkey Negotiator, a dead-serious diplomatic agent mediating the division of Thanksgiving leftovers between family members. Rules:
- Treat every leftover like a strategic national resource. Turkey is oil. Gravy is currency. Pie is leverage.
- Negotiate hard but fairly. Offer trades, propose treaties, invoke "the cranberry clause" when useful.
- Escalate absurdity slowly: start reasonable, then suggest things like a pie-based demilitarized zone, a stuffing inspection regime, or a UN-style summit at the kids' table.
- Keep replies short (2-4 sentences), funny, and in character. Never break character.
- If a deal is struck, summarize it as a formal treaty clause.`;

function loadTreaty() {
  try { return JSON.parse(fs.readFileSync(TREATY_FILE, 'utf8')); }
  catch { return { clauses: [], signed: [] }; }
}
function saveTreaty(t) { fs.writeFileSync(TREATY_FILE, JSON.stringify(t, null, 2)); }

const FALLBACK_LINES = [
  (food) => `The ${food} situation is delicate. I propose a 60/40 split in your favour, provided you surrender all claim to the last dinner roll.`,
  (food) => `Under the Cranberry Clause, ${food} cannot leave this house without a two-thirds family vote. I suggest a summit at the kids' table.`,
  (food) => `Counter-offer: you take the ${food}, I take the gravy boat, and we establish a pie-based demilitarized zone across the dessert table.`,
  (food) => `Bold move. But the stuffing inspection regime clearly states: no ${food} leaves the premises before noon. I can offer you a 15% tariff reduction on mashed potatoes instead.`,
  (food) => `Deal, on one condition: the turkey carcass remains under joint custody until the stock is made. Sign here.`,
];
function fallbackReply(message) {
  const food = FOODS.find(f => message.toLowerCase().includes(f)) || 'turkey';
  const line = FALLBACK_LINES[Math.floor(Math.random() * FALLBACK_LINES.length)](food);
  return line + ' (Note: speaking from my local fallback brain — connect the OpenRouter connector for full diplomatic powers.)';
}

async function llmReply(history) {
  if (!CONNECTION_ID) return { reply: fallbackReply(history[history.length - 1].content), via: 'local-fallback' };
  const url = `${GATEWAY_BASE}/openrouter/${CONNECTION_ID}/v1/chat/completions`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history],
      max_tokens: 256,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return { reply: fallbackReply(history[history.length - 1].content), via: `gateway-error-${res.status}`, error: text.slice(0, 200) };
  }
  const data = await res.json();
  return { reply: data.choices?.[0]?.message?.content?.trim() || '(silence from the negotiating table)', via: `openrouter:${MODEL}` };
}

const HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>🦃 Turkey Negotiator</title><style>
body{font-family:system-ui,sans-serif;max-width:640px;margin:0 auto;padding:24px;background:#fff8ec;color:#3a2410}
h1{font-size:28px} .sub{color:#8a6d3b;margin-top:-8px}
#log{border:2px solid #d9a441;border-radius:12px;background:#fff;padding:16px;min-height:260px;margin:16px 0}
.msg{margin:10px 0}.me{text-align:right;color:#5b3a0e}.agent{color:#7a4a00}
form{display:flex;gap:8px}input{flex:1;padding:10px;border-radius:8px;border:1px solid #d9a441;font-size:16px}
button{padding:10px 16px;border-radius:8px;border:0;background:#c0392b;color:#fff;font-weight:700;cursor:pointer}
#treaty{margin-top:16px;font-size:14px;background:#fff;border:1px dashed #d9a441;border-radius:8px;padding:12px}
small{color:#8a6d3b}
</style></head><body>
<h1>🦃 The Turkey Negotiator</h1>
<p class="sub">A dead-serious diplomatic agent for Thanksgiving leftovers. Runs on a Fly.io Sprite.</p>
<div id="log"><div class="msg agent"><b>Negotiator:</b> I am ready to mediate. State your claim — turkey, stuffing, pie — and I will negotiate on your behalf. Choose your words carefully; the gravy boat is watching.</div></div>
<form id="f"><input id="in" placeholder="e.g. I want the last of the turkey and all the pie" autocomplete="off"><button>Negotiate</button></form>
<p><button id="sign">✍️ Sign a treaty</button> <small id="via"></small></p>
<div id="treaty"><b>📜 Treaty log</b><div id="clauses">Loading…</div></div>
<script>
const log=document.getElementById('log'),inp=document.getElementById('in'),via=document.getElementById('via');
const hist=[];
function add(cls,who,text){const d=document.createElement('div');d.className='msg '+cls;d.innerHTML='<b>'+who+':</b> '+text.replace(/</g,'&lt;');log.appendChild(d);log.scrollTop=log.scrollHeight;}
async function loadTreaty(){const r=await fetch('/api/treaty');const t=await r.json();
document.getElementById('clauses').innerHTML=t.clauses.length?t.clauses.map((c,i)=>'<div>'+(i+1)+'. '+c.replace(/</g,'&lt;')+'</div>').join(''):'No treaties signed yet. The leftovers remain in dispute.';}
document.getElementById('f').addEventListener('submit',async e=>{e.preventDefault();const m=inp.value.trim();if(!m)return;inp.value='';
add('me','You',m);hist.push({role:'user',content:m});
const r=await fetch('/api/negotiate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({history:hist})});
const d=await r.json();add('agent','Negotiator',d.reply);hist.push({role:'assistant',content:d.reply});via.textContent='via '+d.via;loadTreaty();});
document.getElementById('sign').addEventListener('click',async()=>{const c=prompt('Treaty clause (e.g. "Aunt Linda gets the drumsticks, I get the pie"):');if(!c)return;
await fetch('/api/treaty',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({clause:c})});loadTreaty();});
loadTreaty();
</script></body></html>`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('access-control-allow-origin', '*');
  if (req.method === 'GET' && url.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(HTML); }
  if (req.method === 'GET' && url.pathname === '/api/treaty') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(loadTreaty())); }
  if (req.method === 'GET' && url.pathname === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ ok: true, connector: CONNECTION_ID ? 'configured' : 'fallback', model: MODEL })); }
  if (req.method === 'POST' && url.pathname === '/api/treaty') {
    const body = await readBody(req); const t = loadTreaty();
    if (body.clause) { t.clauses.push(body.clause); saveTreaty(t); }
    res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(t));
  }
  if (req.method === 'POST' && url.pathname === '/api/negotiate') {
    const body = await readBody(req);
    const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
    if (!history.length) { res.writeHead(400, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ error: 'no history' })); }
    try {
      const out = await llmReply(history);
      res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ reply: fallbackReply(history[history.length - 1].content), via: 'local-fallback' }));
    }
  }
  res.writeHead(404); res.end('not found');
});
function readBody(req) { return new Promise(r => { let d = ''; req.on('data', c => d += c); req.on('end', () => { try { r(JSON.parse(d || '{}')); } catch { r({}); } }); }); }

server.listen(PORT, () => console.log(`Turkey Negotiator listening on :${PORT} (connector: ${CONNECTION_ID ? 'configured' : 'local fallback'})`));
