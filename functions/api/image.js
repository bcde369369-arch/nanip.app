// Cloudflare Pages Function: Server-side AI Character/Faction Portrait Generator (v4.2.0)
// Supports Gemini native image generation + Imagen 3 fallback using existing GEMINI_API_KEY.

import { isValidToken } from '../_lib/adminToken.mjs';
import { add, dayOf, wonOfPicture } from '../_lib/spending.mjs';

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

const MAX_REFERENCES = 3;
const MAX_REFERENCE_CHARS = 1_500_000;
const REFERENCE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+=*)$/;
const ASPECT_RATIOS = ['1:1', '3:2', '2:3', '4:3', '3:4', '16:9', '9:16'];

/** Pictures the new one must resemble, as the model wants them. Null when any of them cannot be used. */
function readReferences(list = []) {
  if (!Array.isArray(list) || list.length > MAX_REFERENCES) return null;
  const parts = list.map(url => (typeof url === 'string' && url.length <= MAX_REFERENCE_CHARS ? url.match(REFERENCE) : null));
  return parts.every(Boolean) ? parts.map(([, mimeType, data]) => ({ inlineData: { mimeType, data } })) : null;
}

async function callGeminiImageModel(apiKey, model, prompt, references, aspectRatio) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }, ...references] }],
      generationConfig: {
        responseModalities: ['IMAGE', 'TEXT'],
        ...(aspectRatio && { imageConfig: { aspectRatio } })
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

    const references = readReferences(body?.references);
    if (!references) return jsonResponse({ error: `참고 그림은 JPG, PNG, WebP로 ${MAX_REFERENCES}장까지 넣을 수 있습니다.` }, 400);
    const aspectRatio = ASPECT_RATIOS.includes(body?.aspectRatio) ? body.aspectRatio : '';

    // A picture costs as much as dozens of turns, so the site's key draws for the owner only
    const isOwnKey = Boolean(String(body?.userApiKey || '').trim());
    if (!isOwnKey && !await isValidToken(context.env, body?.adminToken)) {
      return jsonResponse({ error: '그림은 관리자로 로그인했을 때만 그릴 수 있습니다.' }, 403);
    }

    const apiKey = (body?.userApiKey || context.env?.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return jsonResponse({ error: '서버에 GEMINI_API_KEY가 설정되어 있지 않습니다.' }, 503);
    }

    const candidates = [PRIMARY_MODEL, 'gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'];
    const drawn = async out => {
      if (!isOwnKey) await add(context.env, dayOf(), 'pictures', 1, wonOfPicture(out.modelUsed));
      return jsonResponse(out, 200);
    };
    let lastErr = null; // The first to refuse says why: the ones after it are only there in case it is gone
    for (const m of candidates) {
      try {
        const out = await callGeminiImageModel(apiKey, m, prompt, references, aspectRatio);
        return await drawn(out);
      } catch (err) {
        lastErr ||= err;
      }
    }

    // Imagen cannot look at reference pictures, so it would draw somebody else
    if (!references.length) {
      try {
        const out = await callImagen3(apiKey, prompt);
        return await drawn(out);
      } catch (err) {
        lastErr ||= err;
      }
    }

    return jsonResponse({ error: lastErr?.message || 'AI 초상화 생성에 실패했습니다.' }, 500); // Cloudflare hides the body of a 502, and with it the reason
  } catch (err) {
    return jsonResponse({ error: err?.message || '이미지 생성 요청 처리 오류' }, 500);
  }
}
