import { roadmap } from '../_lib/roadmap.mjs';

const NO_STORE = { 'Cache-Control': 'private, no-store' };
const fail = (status, error) => Response.json({ ok: false, error }, { status, headers: NO_STORE });
const bytes = text => new TextEncoder().encode(text);

/**
 * A login lasts until it is logged out, or until the password changes: the password is part of the signing key.
 * The AI keys are mixed in so that a stolen token cannot be used to guess the password.
 */
const signingKey = env => crypto.subtle.importKey(
  'raw',
  bytes(['nanip-admin-v1', env.ADMIN_PASSWORD, env.GEMINI_API_KEY, env.ANTHROPIC_API_KEY, env.OPENAI_API_KEY].join('\n')),
  { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']
);

async function issueToken(env) {
  const id = `${Date.now()}-${crypto.randomUUID()}`;
  const mark = new Uint8Array(await crypto.subtle.sign('HMAC', await signingKey(env), bytes(id)));
  return `${id}.${[...mark].map(b => b.toString(16).padStart(2, '0')).join('')}`;
}

async function isValidToken(env, token) {
  const parts = /^([\w-]{1,80})\.([0-9a-f]{64})$/.exec(token);
  if (!parts) return false;
  const mark = Uint8Array.from(parts[2].match(/../g), hex => parseInt(hex, 16));
  return crypto.subtle.verify('HMAC', await signingKey(env), mark, bytes(parts[1]));
}

/** { password } logs in and returns a token. { token } asks whether that login still holds. */
export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, '잘못된 요청입니다.');
  }

  const password = String(body?.password || '');
  const token = String(body?.token || '');
  if (!password && !token) return fail(400, '비밀번호를 입력해 주세요.');
  if (!env.ADMIN_PASSWORD) return fail(503, '관리자 인증 설정이 필요합니다.');

  if (token) {
    if (!await isValidToken(env, token)) return fail(401, '관리자 로그인이 풀렸습니다.');
    return Response.json({ ok: true, roadmap, token }, { headers: NO_STORE });
  }
  if (password !== env.ADMIN_PASSWORD) return fail(401, '관리자 비밀번호가 일치하지 않습니다.');
  return Response.json({ ok: true, roadmap, token: await issueToken(env) }, { headers: NO_STORE });
}
