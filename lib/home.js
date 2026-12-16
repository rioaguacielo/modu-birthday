// 생일 미니홈: 위시리스트 · 방명록 · 선물 찜하기
import { dDayLabel, formatSolarDate, nextOccurrence } from './birthday.js';
import { roomOf } from './board-api.js';
import { ago, api, av, esc, login, loginCard, openNickSheet, openSheet, closeSheet } from './account.js';
import { addLink, shareHome } from './share.js';
import * as store from './store.js';

const MAX_WISHES = 20;
let H = null;

export function unmountHome() {
  if (!H) return;
  H.unsubs.forEach((f) => f && f());
  H.root.removeEventListener('click', onClick);
  H.root.removeEventListener('keydown', onKey);
  H = null;
}

function start(root, ctx, extra) {
  unmountHome();
  const h = (H = {
    root, toast: ctx.toast, a: null, user: undefined, profile: null, admin: false,
    wishes: null, guest: null, claims: [], home: null, live: [], unsubs: [], ...extra,
  });
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);
  return h;
}

/** 내 미니홈(#/me) 아래쪽 */
export async function mountMyHome(root, ctx) {
  const h = start(root, ctx, { mine: true, appProfile: ctx.appProfile });
  root.innerHTML = '';
  h.a = await api(ctx.toast);
  if (H !== h) return;
  h.unsubs.push(h.a.onAuth((user) => onUser(h, user)));
}

/** 친구가 보는 미니홈(#/home/아이디) */
export async function mountFriendHome(root, uid, ctx) {
  const h = start(root, ctx, { mine: false, uid, appProfile: ctx.appProfile });
  root.innerHTML = `<div class="card empty"><p class="muted">불러오는 중…</p></div>`;
  try {
    h.a = await api(ctx.toast);
    h.home = await h.a.getHome(uid);
  } catch (e) { console.error(e); }
  if (H !== h) return;
  if (!h.home) {
    root.innerHTML = `<div class="card empty"><p class="empty-title">미니홈을 찾을 수 없어요</p><p class="muted">링크가 맞는지 확인해 주세요.</p><a class="btn" href="#/">모두의 생일 홈으로</a></div>`;
    return;
  }
  watchAll(h, uid);
  h.unsubs.push(h.a.onAuth((user) => onUser(h, user)));
}

async function onUser(h, user) {
  if (H !== h) return;
  h.user = user;
  h.profile = null;
  h.claims = [];
  h.live.forEach((f) => f && f());
  h.live = [];
  if (user) {
    try {
      [h.profile, h.admin] = await Promise.all([h.a.getProfile(), h.a.isAdmin()]);
    } catch (e) { console.error(e); }
    if (H !== h) return;
    if (h.mine) {
      if (h.profile) {
        await syncHome(h);
        if (H !== h) return;
        watchAll(h, user.uid, true);
      } else nick(h);
    } else if (user.uid !== h.uid) {
      // 찜은 주인에게는 안 보이고 친구들에게만 보여요
      h.live.push(h.a.watchClaims(h.uid, (c) => { if (H === h) { h.claims = c; render(); } }, (e) => console.error(e)));
    }
  } else if (h.mine) {
    h.wishes = h.guest = null;
  }
  render();
}

function watchAll(h, uid, live = false) {
  const bag = live ? h.live : h.unsubs;
  bag.push(h.a.watchWishes(uid, (w) => { if (H === h) { h.wishes = w; render(); } }, (e) => console.error(e)));
  bag.push(h.a.watchGuestbook(uid, (g) => { if (H === h) { h.guest = g; render(); } }, (e) => console.error(e)));
}

/** 내 생일·닉네임이 바뀌었으면 미니홈 정보도 맞춘다 */
async function syncHome(h) {
  const p = h.appProfile;
  const want = { nick: h.profile.nick, calendar: p.calendar, month: p.month, day: p.day };
  try {
    const cur = await h.a.getHome(h.user.uid);
    h.home = { intro: '', ...cur };
    if (!cur || Object.keys(want).some((k) => cur[k] !== want[k])) {
      h.home = { ...h.home, ...want };
      await h.a.saveHome(h.home);
    }
  } catch (e) { console.error(e); }
}

function nick(h) {
  openNickSheet({
    a: h.a, current: h.profile, room: h.appProfile ? roomOf(h.appProfile) : null, toast: h.toast,
    onSaved: async (p) => {
      if (H !== h) return;
      h.profile = p;
      if (h.mine) { await syncHome(h); if (H !== h) return; h.live.forEach((f) => f && f()); h.live = []; watchAll(h, h.user.uid, true); }
      if (h.home && h.mine) h.home.nick = p.nick;
      render();
    },
  });
}

function needLogin() {
  const h = H;
  if (h.user && h.profile) return false;
  if (h.user) { nick(h); return true; }
  h.toast('로그인하면 함께할 수 있어요');
  h.root.querySelector('.b-login')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  return true;
}

/* ---------- 그리기 ---------- */
function render() {
  const h = H;
  if (!h) return;
  const keep = {};
  h.root.querySelectorAll('[data-k]').forEach((i) => { keep[i.dataset.k] = i.value; });
  const focus = document.activeElement?.dataset?.k;
  h.root.innerHTML = h.mine ? myHtml(h) : friendHtml(h);
  h.root.querySelectorAll('[data-k]').forEach((i) => {
    if (keep[i.dataset.k]) i.value = keep[i.dataset.k];
    if (i.dataset.k === focus) i.focus();
  });
}

function myHtml(h) {
  if (h.user === undefined) return '';
  if (!h.user) {
    return loginCard(h.a, '친구들을 내 미니홈에 초대하기', '로그인하면 방명록과 위시리스트가 열리고, 친구에게 내 미니홈 링크를 보낼 수 있어요.');
  }
  if (!h.profile) {
    return `<div class="card b-login"><p class="b-login-t">미니홈에 쓸 닉네임을 정해 주세요</p><button class="btn" data-h="nick">닉네임 정하기</button></div>`;
  }
  const wishes = h.wishes || [];
  return `
    <div class="card hm-share">
      <p class="hm-share-t">${esc(h.profile.nick)}님의 미니홈</p>
      <p class="muted small">${h.home?.intro ? `“${esc(h.home.intro)}”` : '친구들에게 보일 한마디를 적어 보세요.'} <button class="b-link" data-h="intro">한마디 ${h.home?.intro ? '바꾸기' : '쓰기'}</button></p>
      <button class="btn" data-h="share">📮 친구에게 내 미니홈 보내기</button>
      <a class="b-link center" href="#/home/${encodeURIComponent(h.user.uid)}">친구에게 보이는 모습 미리 보기</a>
    </div>
    <div class="section-head"><h2>🎁 위시리스트</h2><span class="muted">${wishes.length}/${MAX_WISHES}</span></div>
    <div class="card hm-list">
      ${wishes.length ? `<ul class="hm-wishes">${wishes.map((w) => `<li class="hm-wish"><span class="hm-wish-t">${esc(w.title)}</span><button class="b-link" data-h="wdel" data-id="${w.id}">빼기</button></li>`).join('')}</ul>` : '<p class="muted small">받고 싶은 선물을 담아 두면 친구들이 미니홈에서 보고 “내가 줄게”를 눌러요. 누가 찜했는지는 생일까지 비밀이에요.</p>'}
      ${wishes.length < MAX_WISHES ? `<div class="bc-form"><input data-k="wish" maxlength="40" placeholder="예) 향 좋은 핸드크림"><button class="b-post sm" data-h="wadd">담기</button></div>` : ''}
    </div>
    <div class="section-head"><h2>💌 방명록</h2><span class="muted">${(h.guest || []).length}개</span></div>
    ${guestList(h, '미니홈 링크를 보내면 친구들의 축하 한마디가 여기에 쌓여요.')}
    <p class="center"><button class="b-link" data-h="nick">닉네임 바꾸기</button> · <button class="b-link" data-h="logout">로그아웃</button></p>`;
}

/** 이 친구 생일이 이미 내 목록에 있는지 */
const saved = (home) => store.getBirthdays().some((b) => b.name === home.nick && b.month === home.month && b.day === home.day && (b.calendar ?? 'solar') === (home.calendar ?? 'solar'));

function friendHtml(h) {
  const home = h.home;
  const occ = nextOccurrence({ calendar: home.calendar, month: home.month, day: home.day });
  const date = `${home.calendar === 'lunar' ? '음력 ' : ''}${home.month}월 ${home.day}일`;
  const own = h.user && h.user.uid === h.uid;
  const wishes = h.wishes || [];
  const claimOf = (wid) => h.claims.find((c) => c.id === wid);
  const wishRow = (w) => {
    let btn = '';
    if (!own) {
      const c = claimOf(w.id);
      if (c && h.user && c.uid === h.user.uid) btn = `<button class="hm-claim on" data-h="unclaim" data-id="${w.id}">✓ 내가 줄게요</button>`;
      else if (c) btn = `<span class="hm-claim taken">다른 친구가 찜했어요</span>`;
      else btn = `<button class="hm-claim" data-h="claim" data-id="${w.id}">🎁 내가 줄게</button>`;
    }
    return `<li class="hm-wish"><span class="hm-wish-t">${esc(w.title)}</span>${btn}</li>`;
  };
  return `
    <section class="hero hm-hero">
      <p class="hero-label">생일 미니홈</p>
      <div class="profile-top"><span class="big-avatar">${esc(home.nick.charAt(0))}</span>
        <div><p class="hero-title">${esc(home.nick)}</p><p class="hero-sub">${date}${occ && home.calendar === 'lunar' ? ` (올해 양력 ${formatSolarDate(occ.date)})` : ''}</p></div></div>
      ${occ ? `<p class="hero-big mt">${dDayLabel(occ.daysLeft)}</p>` : ''}
      ${home.intro ? `<p class="hero-sub">“${esc(home.intro)}”</p>` : ''}
      ${own ? '' : saved(home) ? '<p class="hero-sub">✓ 내 생일 목록에 있어요</p>' : `<a class="btn light" href="${esc(addLink({ name: home.nick, calendar: home.calendar, month: home.month, day: home.day }).replace(/^[^#]*/, ''))}">📅 내 생일 목록에 추가</a>`}
    </section>
    ${own ? '<p class="muted small center">친구들에게는 이렇게 보여요. 누가 선물을 찜했는지는 나에게 안 보여요.</p>' : ''}
    <div class="section-head"><h2>🎁 위시리스트</h2></div>
    <div class="card hm-list">
      ${wishes.length ? `<ul class="hm-wishes">${wishes.map(wishRow).join('')}</ul>` : '<p class="muted small">아직 담긴 선물이 없어요.</p>'}
      ${!own && !h.user && wishes.length ? '<p class="muted small">로그인하면 선물을 찜할 수 있어요. 찜하면 다른 친구와 선물이 겹치지 않아요.</p>' : ''}
    </div>
    <div class="section-head"><h2>💌 방명록</h2><span class="muted">${(h.guest || []).length}개</span></div>
    ${
      own
        ? ''
        : h.user === undefined
          ? ''
          : !h.user
            ? loginCard(h.a, `${esc(home.nick)}님께 축하 한마디`, '로그인하면 방명록을 쓰고 선물을 찜할 수 있어요.')
            : `<div class="card hm-write"><textarea data-h="gdraft" data-k="gdraft" maxlength="300" rows="2" placeholder="${esc(home.nick)}님께 축하 한마디를 남겨 주세요"></textarea><div class="b-compose-foot"><span class="muted small">${h.profile ? esc(h.profile.nick) : ''}</span><button class="b-post" data-h="gsend">남기기</button></div></div>`
    }
    ${guestList(h, '첫 축하를 남겨 주세요!')}
    <a class="card feature hm-cta" href="#/me"><span class="circle">🎂</span><span class="flex"><span class="link-title">나도 생일 미니홈 만들기</span><span class="muted small">내 생일을 등록하고 친구들의 축하를 모아 보세요</span></span><span class="chev">›</span></a>`;
}

function guestList(h, emptyText) {
  const list = h.guest;
  if (!list) return '';
  if (!list.length) return `<div class="card empty"><p class="muted">${emptyText}</p></div>`;
  const owner = h.mine ? h.user?.uid : h.uid;
  return `<div class="hm-guest">${list
    .map((g) => {
      const canDel = h.user && (g.uid === h.user.uid || h.user.uid === owner || h.admin);
      return `<div class="card hm-note">${av(g.nick)}<div class="flex"><p><b>${esc(g.nick)}</b> <span class="bp-time">${ago(g.createdAt)}</span>${
        canDel ? ` <button class="b-link" data-h="gdel" data-id="${g.id}">지우기</button>` : ''
      }</p><p class="hm-note-t">${esc(g.text)}</p></div></div>`;
    })
    .join('')}</div>`;
}

/* ---------- 동작 ---------- */
function onKey(ev) {
  if (ev.key !== 'Enter' || ev.isComposing || ev.target.dataset.k !== 'wish') return;
  ev.preventDefault();
  H.root.querySelector('[data-h="wadd"]')?.click();
}

async function onClick(ev) {
  const h = H;
  if (!h) return;
  const lb = ev.target.closest('[data-b="login"]');
  if (lb) return login(h.a, lb.dataset.p, h.toast);
  const b = ev.target.closest('[data-h]');
  if (!b) return;
  const k = b.dataset.h;
  const id = b.dataset.id;
  const fail = (e, m) => { console.error(e); h.toast(m); };
  try {
    if (k === 'nick') return nick(h);
    if (k === 'logout') { await h.a.logout(); h.toast('로그아웃했어요'); return; }
    if (k === 'share') {
      const r = await shareHome(h.profile.nick, h.user.uid);
      if (r === 'copied') h.toast('미니홈 링크를 복사했어요. 친구에게 붙여 넣어 보내 주세요.');
      else if (r === 'failed') h.toast('공유하지 못했어요.');
      return;
    }
    if (k === 'intro') return openIntro(h);
    if (k === 'wadd') {
      const input = h.root.querySelector('input[data-k="wish"]');
      const t = input.value.trim();
      if (!t) return;
      input.value = '';
      await h.a.addWish(t).catch((e) => { input.value = t; throw e; });
      return;
    }
    if (k === 'wdel') return await h.a.deleteWish(id);
    if (k === 'claim' || k === 'unclaim') {
      if (needLogin()) return;
      b.disabled = true;
      await h.a.claim(h.uid, id, k === 'claim');
      h.toast(k === 'claim' ? '찜했어요! 친구에게는 비밀이에요 🤫' : '찜을 풀었어요');
      return;
    }
    if (k === 'gsend') {
      if (needLogin()) return;
      const ta = h.root.querySelector('[data-h="gdraft"]');
      const t = ta.value.trim();
      if (!t) { h.toast('축하 한마디를 써 주세요'); return; }
      b.disabled = true;
      ta.value = '';
      await h.a.addGuest(h.uid, t, h.profile).catch((e) => { ta.value = t; b.disabled = false; throw e; });
      h.toast('방명록을 남겼어요 💌');
      return;
    }
    if (k === 'gdel') {
      openSheet(`<p class="sheet-title">이 방명록을 지울까요?</p><button class="btn danger" data-s="yes">지우기</button><button class="btn secondary" data-action="close-sheet">취소</button>`, async () => {
        closeSheet();
        try { await h.a.deleteGuest(h.mine ? h.user.uid : h.uid, id); } catch (e) { fail(e, '지우지 못했어요'); }
      });
    }
  } catch (e) {
    fail(e, '처리하지 못했어요. 다시 해 주세요');
    if (H === h) render();
  }
}

function openIntro(h) {
  openSheet(
    `<p class="sheet-title">친구들에게 한마디</p>
     <p>미니홈 맨 위에 보여요. 40자까지 쓸 수 있어요.</p>
     <input id="hmIntro" maxlength="40" value="${esc(h.home?.intro || '')}" placeholder="예) 선물보다 축하 한마디가 더 좋아요">
     <button class="btn" data-s="save">저장</button>
     <button class="btn secondary" data-action="close-sheet">취소</button>`,
    async (b) => {
      if (b.dataset.s !== 'save') return;
      const intro = document.getElementById('hmIntro').value.trim();
      b.disabled = true;
      try {
        h.home = { ...h.home, intro };
        await h.a.saveHome(h.home);
        closeSheet();
        if (H === h) render();
      } catch (e) { console.error(e); h.toast('저장하지 못했어요'); b.disabled = false; }
    },
  );
}
