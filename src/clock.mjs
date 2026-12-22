// 동네 시계: 답에 나온 가게가 한꺼번에 영업한 마지막 날을 찾고, 날짜를 밀면 그날의 거리를 보여 준다.
//   가장 늦게 문 연 날 <= 답이 통째로 맞은 기간 < 가장 먼저 닫은 날
// 문 연 날은 대장의 인허가일이다. 같은 이름이 여러 곳이면 어느 가게의 날짜인지 알 수 없어 계산에서 뺀다.
import { esc, ymd } from './shop.mjs';
const DAY = 864e5;
const at = (s) => {
  const c = s.replace(/-/g, '');
  return Date.UTC(+c.slice(0, 4), c.slice(4, 6) - 1, +c.slice(6, 8));
};
const str = (t) => new Date(t).toISOString().slice(0, 10);
// 다른 주소에서 영업 중인 집(moved)은 아직 갈 수 있으므로 유통기한을 끝내지 않는다
const shut = (x) => x.s === 'closed';

export function truth(hit, today) {
  const used = hit.filter((x) => x.since && (x.s === 'open' || (shut(x) && x.close)));
  const gone = used.filter(shut).sort((a, b) => at(a.close) - at(b.close));
  if (!gone.length) return null;
  const late = [...used].sort((a, b) => at(b.since) - at(a.since))[0];
  const from = at(late.since),
    to = at(gone[0].close) - DAY;
  return { used, gone, late, from, to, ok: from <= to, today: at(today) };
}

const span = (ms) => {
  const m = Math.floor(ms / 2629800000);
  return m < 1 ? `${Math.max(1, Math.round(ms / DAY))}일` : m < 12 ? `${m}개월` : `${Math.floor(m / 12)}년${m % 12 ? ` ${m % 12}개월` : ''}`;
};

// 결과 맨 위 큰 글씨
export function verdict(T, now, hit) {
  if (!T)
    return hit.length < 2 || hit.some((x) => x.s !== 'open')
      ? null
      : { h: `이 답은 아직<br>유통기한이 남았습니다`, p: `${now}. 이 가운데 한 곳이라도 문을 닫으면 그 전날이 유통기한이 됩니다.` };
  const first = T.gone[0];
  if (!T.ok)
    return {
      h: `이 답의 가게들은<br><b>함께 영업한 날이 없습니다</b>`,
      p: `${esc(first.name)} 폐업 ${ymd(first.close)} 뒤에 ${esc(T.late.name)} 인허가(${ymd(T.late.since)})가 났습니다. ${now}.`,
    };
  return {
    h: `이 답의 유통기한은<br><b>${ymd(str(T.to))}</b>`,
    p: `${span(T.today - T.to)} 지났습니다. ${T.used.length > 1 ? `그날까지는 날짜를 아는 ${T.used.length}곳이 모두 영업했습니다.` : `${esc(first.name)}${/[가-힣]$/.test(first.name) && (first.name.charCodeAt(first.name.length - 1) - 0xac00) % 28 ? '이' : '가'} 영업한 마지막 날입니다.`} ${now}.`,
  };
}

export const clockHtml = (T) => {
  if (!T) return '';
  const lo = Math.max(Math.min(...T.used.map((x) => at(x.since))), T.today - 365.25 * 15 * DAY);
  const pc = (t) => (((t - lo) / (T.today - lo)) * 100).toFixed(2);
  const good = T.ok ? `<i class="good" style="left:${pc(Math.max(lo, T.from))}%;right:${(100 - pc(T.to)).toFixed(2)}%"></i>` : '';
  return `<div class="clock" data-lo="${lo}"><div class="now"><output for="ck" id="ckd"></output><span id="cks"></span></div><div class="rail">${good}${T.gone.map((x) => `<em style="left:${pc(at(x.close))}%"></em>`).join('')}<input type="range" id="ck" min="0" max="${Math.round((T.today - lo) / DAY)}" step="1" aria-label="날짜를 옮겨 그날의 거리 보기"></div><p class="src">날짜를 밀면 그날 문을 연 집과 닫은 집이 보입니다. ${T.ok ? '노란 구간은 모두 영업하던 기간, ' : ''}빨간 줄은 폐업일입니다.</p></div>`;
};

export function runClock(out, hit, T) {
  const el = out.querySelector('.clock');
  if (!el) return;
  const lo = +el.dataset.lo,
    r = el.querySelector('#ck'),
    lane = out.querySelector('.street'),
    S = [...lane.querySelectorAll('.shop')];
  lane.classList.remove('fall');
  lane.classList.add('tm');
  const set = (t) => {
    let on = 0;
    hit.forEach((x, i) => {
      if (!T.used.includes(x)) return;
      const st = t < at(x.since) ? 'yet' : shut(x) && t >= at(x.close) ? 'off' : 'on';
      if (st === 'on') on++;
      S[i].dataset.day = st;
    });
    el.querySelector('#ckd').textContent = ymd(str(t));
    el.querySelector('#cks').textContent = on === T.used.length ? `${on}곳 모두 영업` : `${T.used.length}곳 가운데 ${on}곳 영업`;
    r.setAttribute('aria-valuetext', `${ymd(str(t))}, ${on}곳 영업`);
  };
  const go = (d) => {
    r.value = d;
    set(lo + d * DAY);
  };
  const end = +r.max,
    start = Math.max(0, Math.round(((T.ok ? T.to : at(T.gone[0].close) - DAY) - lo) / DAY));
  let raf = 0;
  r.addEventListener('input', () => {
    cancelAnimationFrame(raf);
    set(lo + r.value * DAY);
  });
  // 답이 맞았던 날에서 오늘까지 한 번 흘려보낸다
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go(end);
  go(start);
  let t0 = 0;
  const tick = (t) => {
    t0 ||= t;
    const k = Math.min(1, Math.max(0, (t - t0 - 1200) / 2400));
    go(Math.round(start + (end - start) * k));
    if (k < 1) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
