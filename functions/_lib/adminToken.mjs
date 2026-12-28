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
const sign = async (env, text) => new Uint8Array(await crypto.subtle.sign('HMAC', await signingKey(env), bytes(text)));
const hex = list => [...list].map(b => b.toString(16).padStart(2, '0')).join('');

export async function issueToken(env) {
  const id = `${Date.now()}-${crypto.randomUUID()}`;
  return `${id}.${hex(await sign(env, id))}`;
}

export async function isValidToken(env, token) {
  const parts = /^([\w-]{1,80})\.([0-9a-f]{64})$/.exec(String(token || ''));
  if (!parts || !env.ADMIN_PASSWORD) return false;
  const mark = Uint8Array.from(parts[2].match(/../g), pair => parseInt(pair, 16));
  return crypto.subtle.verify('HMAC', await signingKey(env), mark, bytes(parts[1]));
}

/** A name for somebody that cannot be turned back into who it is, and is another one tomorrow. */
export const maskedName = async (env, day, who) => hex((await sign(env, `person ${day} ${who}`)).slice(0, 10));
