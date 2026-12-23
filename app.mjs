import { Engine } from './engine.mjs';
import { shop, esc, ymd } from './shop.mjs';
import { addSaid, saidLine } from './said.mjs';
import { truth, verdict, clockHtml, runClock } from './clock.mjs';
import { plans, savePlans, planForm, planDone, saveIcs, google, recheck, names, when } from './plan.mjs';
const root = document.documentElement.dataset.root,
  E = new Engine(root + 'data/'),
  $ = (s) => document.querySelector(s);
const LABEL = {
  closed: '폐업 기록',
  moved: '다른 주소에서 영업',
  check: '전화로 확인',
  open: '영업 중',
  similar: '전화로 확인',
  unknown: '대장에 없음',
};
const naver = (q) => 'https://map.naver.com/p/search/' + encodeURIComponent(q);
const WK = 'heot-watch',
  watch = () => {
    try {
      return JSON.parse(localStorage.getItem(WK)) || [];
    } catch {
      return [];
    }
  };
const save = (w) => {
  try {
    localStorage.setItem(WK, JSON.stringify(w));
  } catch {}
};
const HOME = new URL(root, location.href).href.split('#')[0];
// 약속한 집과 지켜보는 집을 서비스 워커에 넘긴다. 알림을 허락했을 때만 쓴다
const box = () => [
  ...new Map(
    [...watch(), ...plans().flatMap((p) => p.items.map((x) => ({ ...x, g: x.g || p.g })))]
      .filter((x) => x.n)
      .map((x) => [x.n + x.g, { n: x.n, name: x.name, g: x.g || '', s: x.s }]),
  ).values(),
];
const tell = async (first) => {
  if (!('serviceWorker' in navigator)) return;
  (await navigator.serviceWorker.ready).active.postMessage({ box: box(), first });
};
// 주기 확인은 홈 화면에 설치한 안드로이드 크롬에서만 된다. 안 되는 곳에서는 단추를 보이지 않는다
const canPush = async () => {
  try {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) return false;
    return (
      'periodicSync' in (await navigator.serviceWorker.ready) &&
      (await navigator.permissions.query({ name: 'periodic-background-sync' })).state === 'granted'
    );
  } catch {
    return false;
  }
};
const pushOn = async (b) => {
  if ((await Notification.requestPermission()) !== 'granted') {
    b.textContent = '브라우저에서 알림이 막혀 있습니다';
    return;
  }
  await (await navigator.serviceWorker.ready).periodicSync.register('heot-check', { minInterval: 864e5 });
  await tell(true);
  b.textContent = '알림을 켰습니다';
  b.disabled = true;
};
const f = $('#ask');
if (f) {
  const t = $('#t'),
    sel = $('#rg'),
    out = $('#out'),
    btn = f.querySelector('.go');
  fetch(root + 'data/regions.json')
    .then((r) => r.json())
    .then((L) => {
      for (const g of L) sel.add(new Option(g, g));
    })
    .catch(() => {});
  const say = (m) => {
    out.innerHTML = `<p class="msg wrap" role="status">${m}</p>`;
  };
  const run = async () => {
    const v = t.value.trim();
    if (!v) {
      t.focus();
      say('AI가 한 답이나 가게 이름을 먼저 넣어 주세요.');
      return;
    }
    btn.disabled = true;
    say('인허가 대장에서 찾고 있습니다.');
    try {
      const { regs, items } = await E.check(v, sel.value);
      const hit = items.filter((x) => x.s !== 'unknown'),
        un = items.filter((x) => x.s === 'unknown');
      if (!items.length) {
        say('가게 이름을 골라내지 못했습니다. 이름만 한 줄에 하나씩 넣어 보세요.');
        return;
      }
      await addSaid(root + 'data/', E.k.regions, hit);
      const bad = hit.filter((x) => x.s === 'closed' || x.s === 'moved').length;
      const alts =
        bad || hit.some((x) => x.s === 'check') ? await alt(hit.find((x) => x.s === 'closed' || x.s === 'moved' || x.s === 'check')) : null;
      const h =
        bad && hit.length === 1
          ? hit[0].s === 'moved'
            ? '이 자리는 폐업했고, 다른 주소에서 영업 중입니다'
            : '이 집은 지금 셔터가 내려가 있습니다'
          : bad
            ? `${hit.length}곳 가운데 ${bad}곳은 지금 셔터가 내려가 있습니다`
            : hit.length
              ? `${hit.length}곳 모두 폐업 기록이 없습니다`
              : '대장에서 찾은 가게가 없습니다';
      const T = truth(hit, E.m.date);
      out.innerHTML =
        `<div class="wrap" style="padding-top:44px">${top(T, h, hit)}<p class="lead">${regs.length ? esc(regs.length > 3 ? regs[0].split(' ')[0] + ' 지역' : regs.join(', ')) + ' 기준으로 찾았습니다.' : '지역을 알 수 없어 전국에서 찾았습니다. 지역을 고르면 더 정확합니다.'}</p></div>` +
        (hit.length
          ? `<div class="street fall"><div class="lane">${hit.map((x, i) => shop({ ...x, cap: `<b>${LABEL[x.s]}</b>${esc((x.addr || '').split(' ').slice(1, 4).join(' '))}`, href: '#i' + i }, i)).join('')}</div></div>`
          : '') +
        `<div class="wrap"><ul class="list">${hit.map((x, i) => row(x, i)).join('')}</ul>${un.length ? `<p class="src">대장에서 못 찾은 이름: ${un.map((x) => esc(x.name)).join(', ')}. 간판과 등록 상호가 다르거나, 식당이 아닌 말일 수 있습니다.</p>` : ''}${planForm(hit)}${ask(hit, regs)}${alts || ''}<div class="act" style="margin-top:14px"><button type="button" id="share">이 결과 보내기</button></div><p class="src">인허가 대장 ${E.m.date.replace(/-/g, '. ')} 갱신분. 휴업, 임시휴무, 영업시간은 대장에 나오지 않습니다.</p></div>`;
      runClock(out, hit, T);
      bindPlan(hit, regs);
      $('#rh').focus({ preventScroll: true });
      out.scrollIntoView({ block: 'start' });
      $('#share').onclick = async (e) => {
        const u =
          location.origin +
          location.pathname +
          '#q=' +
          encodeURIComponent(hit.map((x) => x.name).join('\n')) +
          (sel.value || regs.length === 1 ? '&r=' + encodeURIComponent(sel.value || regs[0]) : '');
        try {
          await navigator.clipboard.writeText(
            `${$('#rh').className === 'age' ? $('#rh').innerText.replace(/\s*\n\s*/g, ' ') + '. ' : ''}${h}.\n${u}`,
          );
          e.target.textContent = '복사했습니다. 친구에게 붙여 넣으세요';
        } catch {
          prompt('주소를 복사하세요', u);
        }
      };
      if ($('#rc'))
        $('#rc').onclick = async (e) => {
          const m = $('#rt').textContent;
          try {
            await navigator.clipboard.writeText(m);
            e.target.textContent = '복사했습니다. AI 대화창에 붙여 넣으세요';
          } catch {
            getSelection().selectAllChildren($('#rt'));
            e.target.textContent = '글을 선택해 두었습니다. 복사하세요';
          }
        };
      out.querySelectorAll('[data-w]').forEach(
        (b) =>
          (b.onclick = () => {
            const x = hit[+b.dataset.w],
              w = watch().filter((y) => y.n !== x.n);
            w.push({ n: x.n, name: x.name, g: regs.length === 1 ? regs[0] : (x.addr || '').split(' ').slice(0, 2).join(' '), s: x.s, d: E.m.date });
            save(w);
            tell();
            b.textContent = '지켜보는 중';
            b.disabled = true;
            drawWatch();
          }),
      );
    } catch (e) {
      say(esc(e.message || '') + ' 잠시 뒤 다시 눌러 주세요.');
    } finally {
      btn.disabled = false;
    }
  };
  // 가는 날을 정하고 달력으로 넘긴다
  const bindPlan = (hit, regs) => {
    const p = $('#plan');
    if (!p) return;
    const pd = $('#pd');
    p.onchange = (e) => {
      if (e.target.name === 'd') pd.hidden = !!e.target.value;
    };
    p.onsubmit = async (e) => {
      e.preventDefault();
      const F = new FormData(p),
        at = F.get('d') || pd.value,
        items = F.getAll('s').map((i) => {
          const x = hit[+i];
          return { n: x.n, name: x.name, s: x.s, g: (x.addr || '').split(' ').slice(0, 2).join(' ') };
        }),
        done = $('#pdone');
      if (!items.length || !(Date.parse(at) > Date.now())) {
        done.innerHTML = `<p class="fact">${items.length ? '지금보다 뒤의 시각을 골라 주세요.' : '갈 집을 하나 이상 골라 주세요.'}</p>`;
        return;
      }
      const q = { id: 'p' + Date.now(), at, g: common(items.map((x) => x.g)), items };
      savePlans([...plans(), q]);
      tell();
      done.innerHTML = planDone(HOME, q, await canPush());
      bindCal(done);
      drawWatch();
    };
  };
  // 갈 집이 모두 한 시군구면 시군구, 아니면 시도까지만 같이 넘긴다
  const common = (G) => (G.every((g) => g === G[0]) ? G[0] : G.every((g) => g.split(' ')[0] === G[0].split(' ')[0]) ? G[0].split(' ')[0] : '');
  const bindCal = (el) => {
    el.querySelectorAll('[data-ics]').forEach(
      (b) =>
        (b.onclick = () => {
          saveIcs(
            HOME,
            plans().find((p) => p.id === b.dataset.ics),
          );
          b.textContent = '달력 파일을 열어 저장하세요';
        }),
    );
    el.querySelectorAll('[data-push]').forEach((b) => (b.onclick = () => pushOn(b)));
  };
  // 큰 글씨: 이 답의 유통기한. 날짜를 댈 수 없으면 폐업 수만 알린다
  const top = (T, count, hit) => {
    const v = verdict(T, count, hit);
    return v
      ? `<h2 tabindex="-1" id="rh" class="age">${v.h}</h2><p class="fact">${v.p}</p>${clockHtml(T)}`
      : `<h2 tabindex="-1" id="rh">${count}</h2>`;
  };
  // 확인한 사실을 AI에게 돌려주고 다시 추천받는 글
  const askText = (hit, regs) => {
    const gone = hit.filter((x) => x.s === 'closed' || x.s === 'moved');
    if (!gone.length) return '';
    const ok = hit.filter((x) => x.s === 'open');
    return `방금 추천해 준 곳을 행정안전부 인허가 대장(${E.m.date.replace(/-/g, '. ')} 갱신)에서 확인했어.\n\n${gone.map((x) => `- ${x.name}: ${ymd(x.close)} 폐업${x.s === 'moved' ? `, 같은 이름의 가게가 ${x.other.addr.split(',')[0]}에서 영업 중` : ''}`).join('\n')}${ok.length ? `\n- 영업 중으로 확인된 곳: ${ok.map((x) => x.name).join(', ')}` : ''}\n\n문 닫은 곳은 빼고 ${regs.length === 1 ? regs[0] + '에서 ' : ''}지금 영업하는 곳으로 다시 추천해 줘. 영업 중인지 확인하지 못한 곳은 그렇다고 적어 줘.`;
  };
  const ask = (hit, regs) => {
    const t = askText(hit, regs);
    return t
      ? `<section class="ret"><h3>AI에게 되묻기</h3><p>문 닫은 집을 알려 주고 다시 추천받으세요. 새 답이 오면 여기서 한 번 더 확인하면 됩니다.</p><pre id="rt">${esc(t)}</pre><button type="button" class="cta" id="rc">복사해서 AI에게 붙여 넣기</button></section>`
      : '';
  };
  const row = (x, i) =>
    `<li id="i${i}"><span class="nm">${esc(x.name)}</span><span class="st ${x.s}">${LABEL[x.s]}${x.close && x.s !== 'open' ? ' ' + ymd(x.close) : ''}</span><p>${esc(x.addr || '')}${x.why ? '<br>' + esc(x.why) : ''}${x.other && x.s === 'moved' ? `<br>${esc(x.other.name)}: ${esc(x.other.addr)}` : ''}${x.other && x.s === 'closed' ? `<br>지금 그 주소에는 ${esc(x.other.name)}` : ''}</p>${saidLine(x)}<div class="act">${x.s === 'moved' ? `<a href="${naver(x.other.addr + ' ' + x.name)}">옮긴 주소 지도</a>` : `<a href="${naver((x.addr || '').split(' ').slice(0, 2).join(' ') + ' ' + x.name)}">${x.s === 'open' ? '지도에서 길 찾기' : '지도에서 전화번호 보기'}</a>`}${x.known && x.href ? `<a href="${root + x.href}">AI가 뭐라고 했나</a>` : ''}${x.known && x.gen && !x.said ? `<a href="${x.gen}">GenRank.com ${x.rank}위</a>` : ''}${x.s === 'open' ? `<button type="button" data-w="${i}">지켜보기</button>` : ''}</div></li>`;
  const alt = async (x) => {
    const map = E.k.regions.find((r) => x.addr && r.match.every((m) => x.addr.slice(0, 26).includes(m)));
    if (!map) return '';
    const d = await (await fetch(`${root}data/r/${map.slug}.json`)).json(),
      L = d[/cafes/.test(x.leaf || '') ? 'cafes' : 'dining'].slice(0, 5);
    if (!L.length) return '';
    return `<h3 style="margin-top:38px">대신 갈 만한 ${esc(map.name)} ${/cafes/.test(x.leaf || '') ? '카페' : '식당'}</h3><p class="src" style="margin-top:4px">AI가 이번 주 많이 꼽은 곳 가운데 대장에 영업 중으로 있는 집입니다.</p><ul class="list">${L.map((y) => `<li><span class="nm">${esc(y.name)}</span><span class="st open">영업 중</span><p>${esc(y.addr)}</p><div class="act"><a href="${naver(map.name + ' ' + y.name)}">지도에서 길 찾기</a><a href="${y.gen}">GenRank.com에서 순위 보기</a></div></li>`).join('')}</ul><p class="src">출처: <a href="${map.gen}">GenRank.com ${esc(map.name)}</a>, ${E.k.week.replace(/-/g, '. ')} 주간 집계</p>`;
  };
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
  });
  $('#ex').onclick = async () => {
    const x = await (await fetch(root + 'data/example.json')).json();
    t.value = x.text;
    sel.value = '';
    t.scrollTop = 0;
    run();
  };
  const fromHash = () => {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('q')) {
      t.value = h.get('q');
      setTimeout(() => {
        const r = h.get('r') || '';
        if (r && ![...sel.options].some((o) => o.value === r)) sel.add(new Option(r, r));
        sel.value = r;
        run();
      }, 600);
    }
  };
  fromHash();
  addEventListener('hashchange', fromHash);
  // 휴대폰 공유 목록에 뜨도록 설치를 안내한다
  const ib = $('#inst');
  let ev;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    ev = e;
    ib.hidden = false;
    $('#insth').hidden = true;
  });
  ib.onclick = async () => {
    ev?.prompt();
    ib.hidden = true;
  };
  document.querySelector('.mark').onclick = (e) => {
    e.preventDefault();
    e.target.textContent = '즐겨찾기 막대로 끌어 주세요';
  };
  const drawWatch = async () => {
    const w = watch(),
      P = plans(),
      b = $('#watch');
    if (!b) return;
    b.dataset.empty ??= b.innerHTML;
    const bk = $('#back');
    bk.dataset.empty ??= bk.innerHTML;
    if (!w.length && !P.length) {
      b.innerHTML = b.dataset.empty;
      bk.innerHTML = bk.dataset.empty;
      return;
    }
    try {
      await Promise.all([E.meta(), E.known()]);
      const again = (A) =>
        Promise.all(
          A.map(async (y) => ({
            ...(await E.judge(
              { name: y.name, n: y.n, w: 3 },
              E.m.sgg.filter((g) => g.startsWith(y.g)),
            )),
            was: y.s,
          })),
        );
      const L = await again(w),
        Q = await Promise.all(P.map(async (p) => ({ ...p, L: await again(p.items) })));
      const state = (p) => {
        const bad = p.L.filter((x) => x.s !== x.was || x.s === 'closed');
        return bad.length
          ? `<b>${bad.map((x) => `${esc(x.name)} ${LABEL[x.s]}`).join(', ')}</b>`
          : p.L.every((x) => x.s === 'open')
            ? '모두 영업 중으로 나옵니다'
            : '정한 날과 달라진 집이 없습니다';
      };
      const diff = L.filter((x) => x.s !== x.was);
      const next = Q[0];
      bk.innerHTML = next
        ? `<b>${when(next.at)}</b>에 갈 ${esc(names(next.items))}: ${state(next)}. <a href="${esc(recheck(HOME, next))}">다시 확인</a>`
        : `지켜보는 집 <b>${L.length}곳</b>: ${diff.length ? `${diff.map((x) => `${esc(x.name)} ${LABEL[x.s]}`).join(', ')}, 지난번과 달라졌습니다.` : '지난번 확인한 뒤로 달라진 집이 없습니다.'} <a href="#watch">목록 보기</a>`;
      b.innerHTML = `${Q.length ? `<h2>가기로 한 날</h2><ul class="list">${Q.map((p) => `<li><span class="nm">${when(p.at)}</span><p>${p.L.map((x) => `${esc(x.name)} <span class="st ${x.s}">${LABEL[x.s]}</span>`).join('<br>')}</p><div class="act"><a href="${esc(recheck(HOME, p))}">지금 다시 확인</a><button type="button" data-ics="${p.id}">휴대폰 달력에 넣기</button><a href="${esc(google(HOME, p))}" target="_blank" rel="noopener">구글 캘린더</a><button type="button" data-p="${p.id}">지우기</button></div></li>`).join('')}</ul>` : ''}${L.length ? `<h2${Q.length ? ' style="margin-top:44px"' : ''}>지켜보는 집</h2>` : ''}<ul class="list"${L.length ? '' : ' hidden'}>${L.map((x, i) => `<li><span class="nm">${esc(x.name)}</span><span class="st ${x.s}">${LABEL[x.s]}</span><p>${x.s !== x.was ? '지난번과 달라졌습니다. ' : '지난번과 같습니다. '}${esc(x.addr || '')}</p><div class="act"><button type="button" data-x="${i}">그만 보기</button></div></li>`).join('')}</ul>`;
      if (await canPush()) {
        b.insertAdjacentHTML(
          'beforeend',
          '<div class="act" style="margin-top:16px"><button type="button" data-push>그사이 문 닫으면 알림 받기</button></div>',
        );
      }
      bindCal(b);
      b.querySelectorAll('[data-p]').forEach(
        (q) =>
          (q.onclick = () => {
            savePlans(plans().filter((p) => p.id !== q.dataset.p));
            tell();
            drawWatch();
          }),
      );
      b.querySelectorAll('[data-x]').forEach(
        (q) =>
          (q.onclick = () => {
            save(watch().filter((_, i) => i != q.dataset.x));
            tell();
            drawWatch();
          }),
      );
    } catch {
      b.innerHTML = b.dataset.empty;
    }
  };
  drawWatch();
}

if ('serviceWorker' in navigator && location.protocol !== 'file:')
  navigator.serviceWorker.register(root + 'sw.js', { type: 'module' }).catch(() => {});
