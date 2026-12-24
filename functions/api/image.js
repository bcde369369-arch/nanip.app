// Cloudflare Pages Function: Server-side AI Character/Faction Portrait Generator (v4.2.0)
// Supports Gemini native image generation + Imagen 3 fallback using existing GEMINI_API_KEY.

const PRIMARY_MODEL = 'gemini-nano-banana-3';
const CORS_HEADERS = {
  'X-Nanip-Image-Primary': PRIMARY_MODEL,
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS }
  });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

async function callGeminiImageModel(apiKey, model, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ['IMAGE', 'TEXT']
      }
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gemini Image 오류 (${res.status})`);
  }
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find(p => p?.inlineData?.data);
  if (!imgPart) {
    throw new Error('이미지 데이터가 응답에 포함되지 않았습니다.');
  }
  const mime = imgPart.inlineData.mimeType || 'image/png';
  return { imageDataUrl: `data:${mime};base64,${imgPart.inlineData.data}`, modelUsed: model };
}

async function callImagen3(apiKey, prompt) {
  const model = 'imagen-3.0-generate-002';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:predict?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: { sampleCount: 1, aspectRatio: '1:1' }
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Imagen 3 오류 (${res.status})`);
  }
  const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) throw new Error('Imagen 3 응답이 비어 있습니다.');
  return { imageDataUrl: `data:image/png;base64,${b64}`, modelUsed: model };
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const prompt = String(body?.prompt || '').trim();
    if (!prompt) return jsonResponse({ error: '이미지 생성 프롬프트가 비어 있습니다.' }, 400);

    const apiKey = (body?.userApiKey || context.env?.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return jsonResponse({ error: '서버에 GEMINI_API_KEY가 설정되어 있지 않습니다.' }, 503);
    }

    const candidates = [PRIMARY_MODEL, 'gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'];
    let lastErr = null;
    for (const m of candidates) {
      try {
        const out = await callGeminiImageModel(apiKey, m, prompt);
        return jsonResponse(out, 200);
      } catch (err) {
        lastErr = err;
      }
    }

    try {
      const out = await callImagen3(apiKey, prompt);
      return jsonResponse(out, 200);
    } catch (err) {
      lastErr = err;
    }

    return jsonResponse({ error: lastErr?.message || 'AI 초상화 생성에 실패했습니다.' }, 502);
  } catch (err) {
    return jsonResponse({ error: err?.message || '이미지 생성 요청 처리 오류' }, 500);
  }
}
