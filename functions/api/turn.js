// Cloudflare Pages Function: POST /api/turn
// Smart Model Tiering: Gemini 3.5 Flash (turns) + Gemini 3.1 Pro (Story DNA / Draft) + Auto-Fallback

function resolveGeminiModelChain(tier = 'hybrid', task = 'turn', envModel = '') {
  if (envModel) return [envModel, 'gemini-2.5-flash'];
  if (tier === 'pro') return ['gemini-3.1-pro-preview', 'gemini-3.5-flash', 'gemini-2.5-flash'];
  if (tier === 'fast') return ['gemini-2.5-flash'];
  // Default: hybrid (recommended)
  if (task === 'dna' || task === 'draft') {
    return ['gemini-3.1-pro-preview', 'gemini-3.5-flash', 'gemini-2.5-flash'];
  }
  return ['gemini-3.5-flash', 'gemini-2.5-flash'];
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { systemPrompt, userPrompt, jsonMode = true, task = 'turn', tier = 'hybrid' } = body || {};
  if (!systemPrompt || !userPrompt) {
    return Response.json({ error: 'Missing prompt fields' }, { status: 400 });
  }

  if (env.GEMINI_API_KEY) {
    const models = resolveGeminiModelChain(tier, task, env.GEMINI_MODEL || '');
    const generationConfig = { temperature: jsonMode ? 0.72 : 0.92 };
    if (jsonMode) generationConfig.responseMimeType = 'application/json';

    let lastStatus = 502;
    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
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
          continue; // Auto-fallback to next model in chain
        }
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (text) {
          return Response.json({ text, modelUsed: model });
        }
      } catch {
        continue;
      }
    }
    return Response.json({ error: `Gemini upstream error (${lastStatus})` }, { status: 502 });
  }

  if (env.OPENAI_API_KEY) {
    const model = env.OPENAI_MODEL || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });

    if (!res.ok) {
      return Response.json({ error: `OpenAI upstream error (${res.status})` }, { status: 502 });
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content || '';
    return Response.json({ text, modelUsed: model });
  }

  return Response.json(
    { error: 'No server AI key configured (set GEMINI_API_KEY or OPENAI_API_KEY in Cloudflare Pages)' },
    { status: 503 }
  );
}
