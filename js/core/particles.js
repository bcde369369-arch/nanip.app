// Korean particles that fit the word before them, for every text the rules write.
export const hasFinal = word => { const code = word.charCodeAt(word.length - 1) - 0xAC00; return code >= 0 && code < 11172 && code % 28 > 0; };
const PARTICLES = { 이: ['이', '가'], 은: ['은', '는'], 을: ['을', '를'], 과: ['과', '와'], 도: ['도', '도'], 이다: ['이다', '다'], 으로: ['으로', '로'] };
export function withParticle(word, particle) {
  const endsInL = (word.charCodeAt(word.length - 1) - 0xAC00) % 28 === 8;
  return word + PARTICLES[particle][hasFinal(word) && !(particle === '으로' && endsInL) ? 0 : 1];
}
/** "{n:이}" becomes the name with the right particle. */
export const fill = (text, words) => text.replace(/\{(\w)(?::(이다|이|은|을|과|도|으로))?\}/g, (_, key, particle) => (particle ? withParticle(words[key], particle) : words[key]));
