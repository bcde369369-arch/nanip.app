import { roadmap } from '../_lib/roadmap.mjs';
import { isValidToken, issueToken } from '../_lib/adminToken.mjs';
import { report } from '../_lib/spending.mjs';

const NO_STORE = { 'Cache-Control': 'private, no-store' };
const fail = (status, error) => Response.json({ ok: false, error }, { status, headers: NO_STORE });

/** { password } logs in and returns a token. { token } asks whether that login still holds, { token, spending: true } what the AI cost. */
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
    if (body.spending) return Response.json({ ok: true, spending: await report(env) }, { headers: NO_STORE });
    return Response.json({ ok: true, roadmap, token }, { headers: NO_STORE });
  }
  if (password !== env.ADMIN_PASSWORD) return fail(401, '관리자 비밀번호가 일치하지 않습니다.');
  return Response.json({ ok: true, roadmap, token: await issueToken(env) }, { headers: NO_STORE });
}
