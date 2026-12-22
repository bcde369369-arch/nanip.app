// Cloudflare Pages Function: POST /api/turn
// Unified Multi-AI Gateway: Google Gemini, OpenAI (ChatGPT), Anthropic (Claude)
// Supports both server environment secrets and stateless BYOK proxy (solves Claude browser CORS).

function resolveGeminiModelChain(tier = 'hybrid', task = 'turn', requestedModel = '', envModel = '') {
  if (requestedModel) return [requestedModel, 'gemini-2.5-flash'];
  if (envModel) return [envModel, 'gemini-2.5-flash'];
  if (tier === 'pro') return ['gemini-3.1-pro-preview', 'gemini-3.5-flash', 'gemini-2.5-flash'];
  if (tier === 'fast') return ['gemini-2.5-flash'];
  if (task === 'dna' || task === 'draft') {
    return ['gemini-3.1-pro-preview', 'gemini-3.5-flash', 'gemini-2.5-flash'];
  }
  return ['gemini-3.5-flash', 'gemini-2.5-flash'];
}

async function callGemini({ apiKey, models, systemPrompt, userPrompt, jsonMode }) {
  const generationConfig = { temperature: jsonMode ? 0.72 : 0.92 };
  if (jsonMode) generationConfig.responseMimeType = 'application/json';
  let lastStatus = 502;

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig
        })
      });
      if (!res.ok) {
        lastStatus = res.status;
        continue;
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (text) return { ok: true, text, modelUsed: model, provider: 'gemini' };
    } catch {
      continue;
    }
  }
  return { ok: false, status: lastStatus, error: `Gemini upstream error (${lastStatus})` };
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
      max_tokens: 2048,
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
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const {
    systemPrompt,
    userPrompt,
    jsonMode = true,
    task = 'turn',
    tier = 'hybrid',
    provider = 'auto',
    model = '',
    userApiKey = ''
  } = body || {};

  if (!systemPrompt || !userPrompt) {
    return Response.json({ error: 'Missing prompt fields' }, { status: 400 });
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
      out = await callGemini({ apiKey: userApiKey, models, systemPrompt, userPrompt, jsonMode });
    }
    if (!out.ok) return Response.json({ error: out.error }, { status: 502 });
    return Response.json({ text: out.text, modelUsed: out.modelUsed, provider: out.provider });
  }

  // 2) Server Environment Secrets (respect requested provider if configured, else auto-fallback)
  if (provider === 'claude' && env.ANTHROPIC_API_KEY) {
    const out = await callClaude({ apiKey: env.ANTHROPIC_API_KEY, model: model || env.CLAUDE_MODEL, systemPrompt, userPrompt });
    if (out.ok) return Response.json({ text: out.text, modelUsed: out.modelUsed, provider: out.provider });
  }
  if (provider === 'openai' && env.OPENAI_API_KEY) {
    const out = await callOpenAI({ apiKey: env.OPENAI_API_KEY, model: model || env.OPENAI_MODEL, systemPrompt, userPrompt, jsonMode });
    if (out.ok) return Response.json({ text: out.text, modelUsed: out.modelUsed, provider: out.provider });
  }
  if (env.GEMINI_API_KEY) {
    const models = resolveGeminiModelChain(tier, task, model, env.GEMINI_MODEL || '');
    const out = await callGemini({ apiKey: env.GEMINI_API_KEY, models, systemPrompt, userPrompt, jsonMode });
    if (out.ok) return Response.json({ text: out.text, modelUsed: out.modelUsed, provider: out.provider });
    if (!env.OPENAI_API_KEY && !env.ANTHROPIC_API_KEY) {
      return Response.json({ error: out.error }, { status: 502 });
    }
  }
  if (env.ANTHROPIC_API_KEY) {
    const out = await callClaude({ apiKey: env.ANTHROPIC_API_KEY, model: env.CLAUDE_MODEL, systemPrompt, userPrompt });
    if (out.ok) return Response.json({ text: out.text, modelUsed: out.modelUsed, provider: out.provider });
  }
  if (env.OPENAI_API_KEY) {
    const out = await callOpenAI({ apiKey: env.OPENAI_API_KEY, model: env.OPENAI_MODEL, systemPrompt, userPrompt, jsonMode });
    if (out.ok) return Response.json({ text: out.text, modelUsed: out.modelUsed, provider: out.provider });
  }

  return Response.json(
    { error: 'No server AI key configured (set GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY)' },
    { status: 503 }
  );
}
