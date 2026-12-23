// 가는 날: 갈 집과 시각을 정해 두면 출발 3시간 전에 달력이 알려 주고, 알림의 주소를 열면 같은 집을 그날 자료로 다시 확인한다.
// 약속은 이 기기에만 남는다. 달력 파일도 브라우저 안에서 만든다.
import { esc } from './shop.mjs';
const PK = 'heot-plan',
  DAY = '일월화수목금토';
export const plans = () => {
  try {
    const now = Date.now();
    return (JSON.parse(localStorage.getItem(PK)) || []).filter((p) => Date.parse(p.at) > now - 3 * 36e5).sort((a, b) => (a.at < b.at ? -1 : 1));
  } catch {
    return [];
  }
};
export const savePlans = (L) => {
  try {
    localStorage.setItem(PK, JSON.stringify(L));
  } catch {}
};
const p2 = (n) => String(n).padStart(2, '0');
const local = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const when = (at) => {
  const d = new Date(at),
    h = d.getHours();
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAY[d.getDay()]}요일 ${h < 12 ? '오전' : h === 12 ? '낮' : '오후'} ${h % 12 || 12}시${d.getMinutes() ? ` ${d.getMinutes()}분` : ''}`;
};
// 다음에 오는 토요일 점심·저녁, 일요일 점심. 이미 지났으면 다음 주로 넘긴다
export const slots = (now = new Date()) =>
  [
    [6, 12, '토요일 점심'],
    [6, 18, '토요일 저녁'],
    [0, 12, '일요일 점심'],
  ].map(([w, h, name]) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((w - now.getDay() + 7) % 7), h);
    if (d - now < 36e5) d.setDate(d.getDate() + 7);
    return { at: local(d), name: `${name} ${d.getMonth() + 1}/${d.getDate()}` };
  });
export const names = (L) => (L.length > 2 ? `${L[0].name} 외 ${L.length - 1}곳` : L.map((x) => x.name).join(', '));
export const recheck = (base, p) =>
  `${base}#q=${encodeURIComponent(p.items.map((x) => x.name).join('\n'))}${p.g ? '&r=' + encodeURIComponent(p.g) : ''}`;
const utc = (d) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, '');
const text = (p) => `나서기 전에 문 닫은 집이 없는지 확인하세요.\n${p.items.map((x) => '- ' + x.name).join('\n')}`;
export const ics = (base, p) => {
  const u = recheck(base, p),
    t = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
  // 한 줄은 75바이트까지라서 글자가 잘리지 않게 나눈다
  const fold = (l) => {
    let o = '',
      b = 0;
    for (const c of l) {
      const k = new TextEncoder().encode(c).length;
      if (b + k > 73) {
        o += '\r\n ';
        b = 1;
      }
      o += c;
      b += k;
    }
    return o;
  };
  return (
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//heotgeoreum//KO',
      'BEGIN:VEVENT',
      `UID:${p.id}@heotgeoreum`,
      `DTSTAMP:${utc(Date.now())}`,
      `DTSTART:${utc(p.at)}`,
      `DTEND:${utc(Date.parse(p.at) + 54e5)}`,
      `SUMMARY:${t(names(p.items))}`,
      `DESCRIPTION:${t(text(p) + '\n' + u)}`,
      `URL:${u}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT3H',
      `DESCRIPTION:${t(names(p.items) + ', 나서기 전에 셔터 확인')}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ]
      .map(fold)
      .join('\r\n') + '\r\n'
  );
};
export const google = (base, p) =>
  'https://calendar.google.com/calendar/render?' +
  new URLSearchParams({
    action: 'TEMPLATE',
    text: names(p.items),
    dates: `${utc(p.at)}/${utc(Date.parse(p.at) + 54e5)}`,
    details: text(p) + '\n' + recheck(base, p),
  });
// 확인 결과 아래: 갈 집을 고르고 날짜를 정한다
export const planForm = (hit) => {
  const L = hit.map((x, i) => ({ ...x, i })).filter((x) => x.s !== 'closed' && x.s !== 'moved');
  if (!L.length) return '';
  const S = slots();
  return `<form class="plan" id="plan"><h3>언제 가세요?</h3><p>갈 집과 시각을 정하면 출발 3시간 전에 휴대폰 달력이 울립니다. 알림에 든 주소를 누르면 이 집들을 그날 자료로 다시 확인합니다.</p><fieldset><legend>갈 집</legend>${L.map((x, k) => `<label class="pk"><input type="checkbox" name="s" value="${x.i}"${k < 3 ? ' checked' : ''}><span>${esc(x.name)}</span></label>`).join('')}</fieldset><fieldset><legend>가는 날</legend>${S.map((x, k) => `<label class="pk"><input type="radio" name="d" value="${x.at}"${k ? '' : ' checked'}><span>${x.name}</span></label>`).join('')}<label class="pk"><input type="radio" name="d" value=""><span>다른 날</span></label><input type="datetime-local" id="pd" aria-label="가는 날과 시각" min="${local(new Date())}" value="${S[0].at}" hidden></fieldset><button class="cta">이날로 정하기</button><div id="pdone" role="status"></div></form>`;
};
export const planDone = (base, p, push) =>
  `<p class="fact"><b>${when(p.at)}</b>, ${esc(names(p.items))}</p><p>달력에 넣어야 알림이 울립니다. 구글 캘린더는 거기서 정해 둔 기본 시각에 울립니다.</p><div class="act"><button type="button" class="cta" data-ics="${p.id}">휴대폰 달력에 넣기</button><a href="${esc(google(base, p))}" target="_blank" rel="noopener">구글 캘린더에 넣기</a>${push ? '<button type="button" data-push>그사이 문 닫으면 알림 받기</button>' : ''}</div>`;
export const saveIcs = (base, p) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics(base, p)], { type: 'text/calendar' }));
  a.download = '헛걸음 약속.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
