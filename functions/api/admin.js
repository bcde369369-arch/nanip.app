// Cloudflare Pages Function: POST /api/admin
// Verifies admin password via env.ADMIN_PASSWORD or SHA-256 hash (no plaintext password in repo).

const DEFAULT_ADMIN_HASH = 'fd5b338be2c765061f43152c301d573b6e53000e13e5584c4070d0d39fc8c7ba';

async function sha256Hex(str) {
  const buf = new TextEncoder().encode(str);
  const hashBuf = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hashBuf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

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

  let valid = false;
  if (env.ADMIN_PASSWORD) {
    valid = password === env.ADMIN_PASSWORD;
  } else {
    const hash = await sha256Hex(password);
    valid = hash === DEFAULT_ADMIN_HASH;
  }

  if (!valid) {
    return Response.json({ ok: false, error: '관리자 비밀번호가 일치하지 않습니다.' }, { status: 401 });
  }

  return Response.json({
    ok: true,
    expiresAt: Date.now() + 30 * 60 * 1000
  });
}
