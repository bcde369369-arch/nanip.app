// Cloudflare Pages Function: POST /api/turn
// Set GEMINI_API_KEY (or OPENAI_API_KEY) in Cloudflare Pages Environment Variables to enable server-side live AI.

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { systemPrompt, userPrompt, jsonMode = true } = body || {};
  if (!systemPrompt || !userPrompt) {
    return Response.json({ error: 'Missing prompt fields' }, { status: 400 });
  }

  if (env.GEMINI_API_KEY) {
    const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
    const generationConfig = { temperature: jsonMode ? 0.75 : 0.92 };
    if (jsonMode) generationConfig.responseMimeType = 'application/json';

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
      return Response.json({ error: `Gemini upstream error (${res.status})` }, { status: 502 });
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return Response.json({ text });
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
        response_format: { type: 'json_object' },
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
    return Response.json({ text });
  }

  return Response.json(
    { error: 'No server AI key configured (set GEMINI_API_KEY or OPENAI_API_KEY in Cloudflare Pages)' },
    { status: 503 }
  );
}
