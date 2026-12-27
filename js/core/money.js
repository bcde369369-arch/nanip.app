// Money in the open world is counted in units of ten thousand won (만 원).
/** 23000 -> '2억 3,000만 원' */
export function moneyText(units) {
  const n = Math.round(units);
  const [much, rest] = [Math.floor(Math.abs(n) / 10000), Math.abs(n) % 10000];
  const parts = [much ? `${much.toLocaleString('ko-KR')}억` : '', rest || !much ? `${rest.toLocaleString('ko-KR')}만` : ''].filter(Boolean);
  return `${n < 0 ? '-' : ''}${parts.join(' ')} 원`;
}
