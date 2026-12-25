import { roadmap } from '../_lib/roadmap.mjs';

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: '잘못된 요청입니다.' }, { status: 400 });
  }

  const password = String(body?.password || '');
  if (!password) {
    return Response.json({ ok: false, error: '비밀번호를 입력해 주세요.' }, { status: 400 });
  }

  if (!env.ADMIN_PASSWORD) {
    return Response.json({ ok: false, error: '관리자 인증 설정이 필요합니다.' }, { status: 503 });
  }

  if (password !== env.ADMIN_PASSWORD) {
    return Response.json({ ok: false, error: '관리자 비밀번호가 일치하지 않습니다.' }, { status: 401 });
  }

  return Response.json({
    ok: true,
    roadmap,
    expiresAt: Date.now() + 30 * 60 * 1000
  }, { headers: { 'Cache-Control': 'private, no-store' } });
}
