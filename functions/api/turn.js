// Cloudflare Pages Function: POST /api/turn
// Unified Multi-AI Gateway: Google Gemini, OpenAI (ChatGPT), Anthropic (Claude)
// Supports both server environment secrets and stateless BYOK proxy + cross-origin failover.

import { isValidToken } from '../_lib/adminToken.mjs';
import { open, wonOf } from '../_lib/spending.mjs';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

// What a player's browser asks for. Reading novels and planning are the owner's
const PLAYER_TASKS = ['turn', 'draft'];
const PLAYER_LETTERS = 40000;

function jsonRes(data, status = 200) {
  return Response.json(data, { status, headers: CORS_HEADERS });
}

// Cloudflare hides the body of a 502, and with it the reason, so a refusal of the AI provider goes out as 500
const UPSTREAM_FAILED = 500;

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

function resolveGeminiModelChain(tier = 'hybrid', task = 'turn', requestedModel = '', envModel = '') {
  if (task === 'skim' && !requestedModel) return ['gemini-3.1-flash-lite', 'gemini-2.5-flash']; // a quick run through a novel, at a small price
  if (requestedModel) return [requestedModel, 'gemini-2.5-flash'];
  if (envModel) return [envModel, 'gemini-2.5-flash'];
  if (tier === 'pro') return ['gemini-3.1-pro-preview', 'gemini-2.5-flash'];
  if (tier === 'fast') return ['gemini-2.5-flash'];
  return ['gemini-2.5-flash', 'gemini-3.1-flash-lite']; // the second costs no more than the first
}

const FICTION_SAFETY_SETTINGS = [
  { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
];

async function callGemini({ apiKey, models, systemPrompt, userPrompt, jsonMode, task }) {
  // Reading a novel part by part gives long answers, and copying facts out needs no pondering
  const reading = task === 'book' || task === 'dna' || task === 'skim';
  const generationConfig = {
    temperature: jsonMode ? 0.65 : 0.9,
    maxOutputTokens: reading ? 16384 : 8192
  };
  if (jsonMode) generationConfig.responseMimeType = 'application/json';
  let lastStatus = 502;
  const reasons = [];

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    const timeoutMs = reading ? 45000 : i === 0 ? 18000 : 12000;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          safetySettings: FICTION_SAFETY_SETTINGS,
          generationConfig: reading && model.includes('2.5-flash') ? { ...generationConfig, thinkingConfig: { thinkingBudget: 0 } } : generationConfig
        })
      });
      clearTimeout(timer);
      if (!res.ok) {
        lastStatus = res.status;
        // Used up credits come as "too many requests", which would send the owner the wrong way
        const isEmpty = res.status === 429 && /credits? (are|is) depleted|prepay/i.test(await res.text().catch(() => ''));
        reasons.push(`${model} HTTP ${isEmpty ? 402 : res.status}`);
        if (isEmpty) break;
        continue;
      }
      const data = await res.json();
      const cand = data?.candidates?.[0];
      const parts = cand?.content?.parts || [];
      const text =
        parts.filter(p => !p.thought && p.text).map(p => p.text).join('').trim() ||
        parts.map(p => p.text || '').join('').trim();
      const used = data?.usageMetadata;
      const usage = used ? { in: used.promptTokenCount || 0, out: (used.candidatesTokenCount || 0) + (used.thoughtsTokenCount || 0) } : undefined;
      if (text) return { ok: true, text, modelUsed: model, provider: 'gemini', usage };
      reasons.push(`${model} empty (${cand?.finishReason || data?.promptFeedback?.blockReason || 'no_text'})`);
    } catch (err) {
      clearTimeout(timer);
      reasons.push(err?.name === 'AbortError' ? `${model} timeout (${timeoutMs}ms)` : `${model} fetch_err`);
      continue;
    }
  }
  return { ok: false, status: lastStatus, error: `Gemini 오류: ${reasons.join(', ') || 'unknown'}` };
}

async function callOpenAI({ apiKey, model, systemPrompt, userPrompt, jsonMode }) {
  const targetModel = model || 'gpt-4o-mini';
  const payload = {
    model: targetModel,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  };
  if (jsonMode) payload.response_format = { type: 'json_object' };

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    return { ok: false, status: res.status, error: `OpenAI upstream error (${res.status})` };
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || '';
  return { ok: true, text, modelUsed: targetModel, provider: 'openai' };
}

async function callClaude({ apiKey, model, systemPrompt, userPrompt }) {
  const targetModel = model || 'claude-sonnet-4-6';
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: targetModel,
      max_tokens: 8000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }]
    })
  });
  if (!res.ok) {
    return { ok: false, status: res.status, error: `Claude upstream error (${res.status})` };
  }
  const data = await res.json();
  const text = (data?.content || [])
    .filter(block => block.type === 'text')
    .map(block => block.text)
    .join('\n');
  return { ok: true, text, modelUsed: targetModel, provider: 'claude' };
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body' }, 400);
  }

  const {
    systemPrompt,
    userPrompt,
    jsonMode = true,
    task = 'turn',
    tier = 'hybrid',
    provider = 'auto',
    model = '',
    userApiKey = '',
    adminToken = ''
  } = body || {};

  if (!systemPrompt || !userPrompt) {
    return jsonRes({ error: 'Missing prompt fields' }, 400);
  }

  // 1) Stateless BYOK Relay (supports Gemini, OpenAI, and Claude with zero CORS issues)
  if (userApiKey) {
    let out;
    if (provider === 'openai') {
      out = await callOpenAI({ apiKey: userApiKey, model, systemPrompt, userPrompt, jsonMode });
    } else if (provider === 'claude') {
      out = await callClaude({ apiKey: userApiKey, model, systemPrompt, userPrompt });
    } else {
      const models = resolveGeminiModelChain(tier, task, model, '');
      out = await callGemini({ apiKey: userApiKey, models, systemPrompt, userPrompt, jsonMode, task });
    }
    if (!out.ok) return jsonRes({ error: out.error }, UPSTREAM_FAILED);
    return jsonRes({ text: out.text, modelUsed: out.modelUsed, provider: out.provider, usage: out.usage });
  }

  // 2) The site's own keys, which cost the owner money
  const isOwner = await isValidToken(env, adminToken);
  if (!isOwner && !PLAYER_TASKS.includes(task)) return jsonRes({ error: '이 기능은 관리자로 로그인해야 쓸 수 있습니다.' }, 403);
  const letters = String(systemPrompt).length + String(userPrompt).length;
  if (!isOwner && letters > PLAYER_LETTERS) return jsonRes({ error: '한 번에 보낼 수 있는 글보다 깁니다.' }, 413);

  const purse = await open(env, request, isOwner);
  if (purse.refused) return jsonRes({ error: purse.refused }, 429);
  let out;
  try {
    // Only the owner picks a model, for the others could pick a dear one
    out = await askServer(env, { systemPrompt, userPrompt, jsonMode, task, ...(isOwner ? { tier, provider, model } : { tier: 'hybrid', provider: 'auto', model: '' }) });
  } finally {
    await purse.close(out?.ok ? wonOf(out.modelUsed, out.usage, letters) : 0);
  }
  if (!out.ok) return jsonRes({ error: out.error }, out.isUnset ? 503 : UPSTREAM_FAILED);
  return jsonRes({ text: out.text, modelUsed: out.modelUsed, provider: out.provider, usage: out.usage, left: purse.left });
}

/** Asks the wanted provider when it has a key, or else the first that answers. */
async function askServer(env, { systemPrompt, userPrompt, jsonMode, task, tier, provider, model }) {
  const claude = m => callClaude({ apiKey: env.ANTHROPIC_API_KEY, model: m || env.CLAUDE_MODEL, systemPrompt, userPrompt });
  const openai = m => callOpenAI({ apiKey: env.OPENAI_API_KEY, model: m || env.OPENAI_MODEL, systemPrompt, userPrompt, jsonMode });
  const gemini = () => callGemini({ apiKey: env.GEMINI_API_KEY, models: resolveGeminiModelChain(tier, task, model, env.GEMINI_MODEL || ''), systemPrompt, userPrompt, jsonMode, task });
  const asks = [
    provider === 'claude' && env.ANTHROPIC_API_KEY && (() => claude(model)),
    provider === 'openai' && env.OPENAI_API_KEY && (() => openai(model)),
    env.GEMINI_API_KEY && gemini,
    env.ANTHROPIC_API_KEY && (() => claude()),
    env.OPENAI_API_KEY && (() => openai())
  ].filter(Boolean);
  let first = null;
  for (const ask of asks) {
    const out = await ask();
    if (out.ok) return out;
    first ||= out;
  }
  return first || { ok: false, isUnset: true, error: 'No server AI key configured (set GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY)' };
}
