// 모두의 생일: 화면 그리기와 이동 (#/ 주소로 화면을 바꾼다)
import { daysTogether, dDayLabel, formatBirthday, formatSolarDate, KIND_KEYS, KINDS, kindInfo, kindOf, nextOccurrence, solarToLunar, sortByUpcoming, validateDate } from './lib/birthday.js';
import { animalOf, birthSolarDate, daysAlive, SAME_BIRTHDAY_ESTIMATE, zodiacOf, zodiacOfBirthday } from './lib/fun.js';
import { ANIMAL_INFO, animalCompat, BIRTH_FLOWERS, BIRTHSTONES, ELEMENT_INFO, ILGAN, ZODIAC_INFO, zodiacCompat } from './lib/fun-data.js';
import { dailyFortune, yearFortune, newYearTarget } from './lib/fortune.js';
import { BRANCHES, BRANCHES_HANJA, branchElement, elementCounts, sajuPillars, STEMS, STEMS_HANJA, stemElement } from './lib/saju.js';
import * as store from './lib/store.js';
import { roughly, sameBirthdateEstimate } from './lib/births.js';
import * as notify from './lib/notify.js';
import { shareApp, shareMyBirthday, shareYear } from './lib/share.js';
import { mountBoard, unmountBoard } from './lib/board.js';
import { api as accountApi, login as accountLogin, loginCard, takeSocialReturn } from './lib/account.js';
import { initSync, startSync, isLoading as syncLoading } from './lib/sync.js';
import { mountFriendHome, mountMyHome, unmountHome } from './lib/home.js';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const RELATIONS = ['가족', '친구', '동료', '연인', '기타'];
const SAMPLE_ADS = [
  { emoji: 'cake', title: '생일 케이크 미리 예약하면<br>20% 할인', sub: '우리 동네 베이커리', bg: '#FFF3BF', ink: '#3D3000' },
  { emoji: 'flowers', title: '생일 꽃다발<br>당일 배송', sub: '오후 2시 전 주문 시', bg: '#FFE0EA', ink: '#4A0F24' },
  { emoji: 'letter', title: '이 자리에<br>광고하세요', sub: '생일을 챙기는 사람들에게 알리기 · 광고 문의 ›', bg: '#E7EFD9', ink: '#2F3D1E', inquiry: true },
];

/** Rita AI로 만든 스티커 그림 (icons/stickers/이름.webp) */
const stk = (name) => `<img class="sticker" src="icons/stickers/${name}.webp" alt="" loading="lazy">`;

const AD_MAIL = 'rio.agua.cielo@gmail.com';
const AD_MAILTO = `mailto:${AD_MAIL}?subject=${encodeURIComponent('[모두의 생일] 제휴·광고 문의')}`;

// ---------- 홈 화면에 추가 (PWA 설치) ----------
const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInApp = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  if (location.hash.replace(/^#\/?/, '') === '') render();
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  render();
});
const canShowInstall = () => !window.TOSS_BUILD && !isStandalone() && (installPrompt || isIOS || isInApp);

function installCard() {
  if (!canShowInstall()) return '';
  return `<button class="install-link" data-action="install">📲 홈 화면에 앱으로 추가</button>`;
}

function installGuide() {
  const body = isInApp
    ? `<p>지금은 카카오톡 같은 앱 안의 브라우저라서 바로 추가할 수 없어요.</p>
       <ol><li>오른쪽 위(또는 아래) <b>⋮ / 공유</b> 버튼을 눌러요</li>
       <li><b>${isIOS ? 'Safari로 열기' : '다른 브라우저로 열기(Chrome)'}</b>를 골라요</li>
       <li>열린 화면에서 다시 <b>홈 화면에 추가하기</b>를 눌러요</li></ol>`
    : `<ol><li>Safari 아래쪽 <b>공유 버튼</b> <span class="share-glyph">⬆︎</span>을 눌러요</li>
       <li>목록을 내려 <b>홈 화면에 추가</b>를 골라요</li>
       <li>오른쪽 위 <b>추가</b>를 누르면 끝!</li></ol>`;
  return `
    <div class="sheet-bg" data-action="close-sheet"></div>
    <div class="sheet" role="dialog" aria-label="홈 화면에 추가하는 방법">
      <span class="tape-top"></span>
      <p class="sheet-title">홈 화면에 추가하는 방법</p>
      ${body}
      <button class="btn" data-action="close-sheet">알겠어요</button>
    </div>`;
}

async function onInstall() {
  if (installPrompt) {
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => {});
    installPrompt = null;
    render();
    return;
  }
  const el = document.getElementById('sheet');
  el.innerHTML = installGuide();
  el.hidden = false;
}

function adFooter() {
  const legal = `<p class="contact legal"><a href="terms.html">이용약관</a> · <a href="privacy.html">개인정보처리방침</a></p>`;
  if (window.TOSS_BUILD) return legal;
  return `<p class="contact">제휴·광고 문의 <a href="${AD_MAILTO}">${AD_MAIL}</a></p>${legal}`;
}

const view = document.getElementById('view');
const tabbar = document.getElementById('tabbar');

/** 사용자가 쓴 글자를 화면에 안전하게 넣는다. */
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const myLabel = (p) => `${p.calendar === 'lunar' ? '음력 ' : ''}${p.month}월 ${p.day}일`;

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), 2200);
}

async function runShare(fn) {
  const r = await fn();
  if (r === 'copied') toast('공유 글을 복사했어요. 원하는 곳에 붙여 넣어 주세요.');
  else if (r === 'failed') toast('공유하지 못했어요.');
}

// ---------- 공통 부품 ----------

function screen({ eyebrow, title, right = '', body, header = '' }) {
  if (header) return `${header}<div class="stack">${body}</div>`;
  return `
    <header class="head">
      <div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1></div>
      ${right}
    </header>
    <div class="stack">${body}</div>`;
}

const addBtn = `<a class="icon-btn" href="#/edit" aria-label="날짜 추가">＋</a>`;

function hero({ deco, label = '', big = '', title = '', sub = '', extra = '', calm = false }) {
  return `
    <section class="hero${calm ? ' calm' : ''}">
      <span class="hero-deco" aria-hidden="true">${deco}</span>
      ${label ? `<p class="hero-label">${label}</p>` : ''}
      ${big ? `<p class="hero-big">${big}</p>` : ''}
      ${title ? `<p class="hero-title">${title}</p>` : ''}
      ${sub ? `<p class="hero-sub">${sub}</p>` : ''}
      ${extra}
    </section>`;
}

function empty({ emoji, title, desc = '', action = '', href = '' }) {
  return `
    <div class="card empty">
      <div class="empty-emoji">${emoji}</div>
      <p class="empty-title">${title}</p>
      ${desc ? `<p class="muted">${desc}</p>` : ''}
      ${action ? `<a class="btn" href="${href}">${action}</a>` : ''}
    </div>`;
}

function sectionHead(title, action = '', href = '') {
  return `<div class="section-head"><h2>${title}</h2>${
    action ? (href ? `<a href="${href}">${action}</a>` : `<span class="muted">${action}</span>`) : ''
  }</div>`;
}

function avatar(name, size = 44) {
  return `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px">${esc(
    String(name).charAt(0),
  )}</span>`;
}

function birthdayList(items) {
  return `<div class="card list">${items
    .map(({ birthday: b, occurrence: o }) => {
      const k = kindOf(b);
      const together = k === 'couple' ? daysTogether(b) : null;
      const meta = [
        k !== 'birthday' ? KINDS[k].short : '',
        b.relation,
        formatSolarDate(o.date),
        b.calendar === 'lunar' ? formatBirthday(b).replace(/ \d+년/, '') : '',
        together ? `함께한 지 ${together.toLocaleString('ko-KR')}일` : '',
      ]
        .filter(Boolean)
        .map(esc)
        .join(' · ');
      return `
        <a class="row${KINDS[k].calm ? ' calm' : ''}" href="#/edit?id=${encodeURIComponent(b.id)}">
          ${k === 'birthday' ? avatar(b.name) : `<span class="avatar kind">${KINDS[k].emoji}</span>`}
          <span class="row-main">
            <span class="row-name">${esc(b.name)}${o.small ? ` <small>${esc(o.small)}</small>` : ''}</span>
            <span class="row-meta">${meta}</span>
          </span>
          <span class="dday ${o.daysLeft === 0 ? 'today' : o.daysLeft <= 7 ? 'soon' : ''}">${dDayLabel(o.daysLeft)}</span>
        </a>`;
    })
    .join('')}</div>`;
}

function linkCard({ emoji, label, title, note = '', href }) {
  return `
    <a class="card link-card" href="${href}">
      <span class="circle">${emoji}</span>
      <span class="flex">
        <span class="muted small">${label}</span>
        <span class="link-title">${title}</span>
        ${note ? `<span class="link-note">${note}</span>` : ''}
      </span>
      <span class="chev">›</span>
    </a>`;
}

function adBanner() {
  if (window.TOSS_BUILD) return ''; // 토스 안에서는 샘플 광고를 보여 주지 않아요
  return `
    <div class="ads">
      <div class="ads-track" id="adsTrack">
        ${SAMPLE_ADS.map(
          (ad) => `
          <${ad.inquiry ? `a href="${AD_MAILTO}"` : 'div'} class="ad" style="background:${ad.bg};color:${ad.ink}">
            <div class="flex"><p class="ad-title">${ad.title}</p><p class="ad-sub">${ad.sub}</p></div>
            <span class="ad-emoji">${stk(ad.emoji)}</span>
            <span class="ad-badge">${ad.inquiry ? '광고 문의' : 'AD · 샘플'}</span>
          </${ad.inquiry ? 'a' : 'div'}>`,
        ).join('')}
      </div>
      <div class="dots">${SAMPLE_ADS.map((_, i) => `<span class="dot${i === 0 ? ' on' : ''}"></span>`).join('')}</div>
    </div>`;
}

function bindAds() {
  const track = document.getElementById('adsTrack');
  if (!track) return;
  const dots = track.parentElement.querySelectorAll('.dot');
  track.addEventListener(
    'scroll',
    () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      dots.forEach((d, j) => d.classList.toggle('on', i === j));
    },
    { passive: true },
  );
}

// ---------- 화면 ----------

/** 홈 맨 위: 오늘 날짜를 크게, 음력과 함께 */
function todayHeader(now) {
  const l = solarToLunar(now);
  const lunar = l ? `음력 ${l.leap ? '윤' : ''}${l.month}월 ${l.day}일` : '';
  const weekend = now.getDay() === 0 ? ' sun' : now.getDay() === 6 ? ' sat' : '';
  return `
    <header class="today">
      <div class="today-top">
        <p class="brand">모두의 생일</p>
        ${addBtn}
      </div>
      <div class="today-date">
        <span class="today-md"><b>${now.getMonth() + 1}</b>월 <b>${now.getDate()}</b>일</span>
        <span class="today-side">
          <span class="today-row"><span class="today-wd${weekend}">${WEEKDAYS[now.getDay()]}요일</span><span class="today-year">${now.getFullYear()}년</span></span>
          ${lunar ? `<span class="today-lunar">🌙 ${lunar}</span>` : ''}
        </span>
      </div>
    </header>`;
}

/** 같은 생일·같은 생년월일 어림값 (출생 연도가 있으면 그해 출생아 수로 더 좁혀서) */
function sameLabel(p) {
  const e = sameBirthdateEstimate(p);
  return e ? '나와 생년월일이 같은 사람' : `${myLabel(p)}에 태어난 사람`;
}
function sameTitle(p) {
  const e = sameBirthdateEstimate(p);
  return e ? `약 ${roughly(e.count)}명` : `우리나라에 ${SAME_BIRTHDAY_ESTIMATE}`;
}
function sameNote(p) {
  const e = sameBirthdateEstimate(p);
  return e
    ? `${e.year}년 출생아 수로 추정 · 생일만 같으면 ${SAME_BIRTHDAY_ESTIMATE}`
    : '인구 ÷ 365 추정 · 출생 연도를 넣으면 생년월일까지 같은 사람도 알려 드려요';
}
function sameLine(p) {
  const e = sameBirthdateEstimate(p);
  return e ? `<br>그중 ${e.year}년 같은 날 태어난 사람은 약 ${roughly(e.count)}명이에요` : '';
}

function homeScreen() {
  const birthdays = store.getBirthdays();
  const profile = store.getProfile();
  const upcoming = sortByUpcoming(birthdays);
  const now = new Date();
  const todays = upcoming.filter((x) => x.occurrence.daysLeft === 0);
  const next = upcoming.find((x) => x.occurrence.daysLeft > 0);
  const soon = upcoming.filter((x) => x.occurrence.daysLeft <= 30).slice(0, 6);
  const thisMonth = upcoming.filter(
    (x) => x.occurrence.date.getMonth() === now.getMonth() && x.occurrence.date.getFullYear() === now.getFullYear(),
  ).length;
  const lunarCount = birthdays.filter((b) => b.calendar === 'lunar').length;
  const mine = profile ? nextOccurrence(profile) : null;

  let top;
  if (todays.length > 0) {
    const calm = todays.every((x) => kindInfo(x.birthday).calm);
    const kinds = [...new Set(todays.map((x) => kindInfo(x.birthday).short))];
    top = hero({
      deco: calm ? stk('calendar') : stk('cake'),
      label: `오늘은 ${kinds.join('·')}이에요`,
      big: 'D-DAY',
      title: `${todays.map((x) => esc(x.birthday.name) + (x.occurrence.n ? ` <small>${esc(x.occurrence.label)}</small>` : '')).join(', ')}${calm ? '' : ' 🎉'}`,
      sub: calm ? '조용히 마음을 모아 기억하는 날이에요' : '따뜻한 축하 한마디를 전해 보세요',
      calm,
    });
  } else if (next) {
    const b = next.birthday;
    const o = next.occurrence;
    const k = kindInfo(b);
    top = hero({
      deco: k.calm ? stk('calendar') : stk('gift'),
      label: `다가오는 ${k.short}`,
      big: dDayLabel(o.daysLeft),
      title: esc(b.name),
      sub:
        formatSolarDate(o.date) +
        (b.calendar === 'lunar' ? ` · ${formatBirthday(b).replace(/ \d+년/, '')}` : '') +
        (o.n ? ` · ${esc(o.label)}` : ''),
      calm: k.calm,
    });
  } else if (profile) {
    // 내 생일은 저장돼 있고 아직 친구 생일이 없을 때: 다시 등록하라고 하지 않고 내 생일을 보여 준다
    top = hero({
      deco: stk('cake'),
      label: mine.daysLeft === 0 ? '오늘은 내 생일!' : '내 생일까지',
      big: dDayLabel(mine.daysLeft),
      title: `${esc(profile.name || '나')}님, 반가워요`,
      sub: formatSolarDate(mine.date) + (profile.calendar === 'lunar' ? ` · ${formatBirthday(profile).replace(/ \d+년/, '')}` : ''),
      extra: `
        <a class="btn light" href="#/edit">생일·기념일 추가하기</a>
        <a class="restore-link" href="#/edit?me=1">내 생일 수정</a>`,
    });
  } else if (syncLoading()) {
    // 로그인돼 있고 서버에서 내 생일을 불러오는 중: "생일 넣고 입장하기"를 보여 주지 않는다
    top = hero({
      deco: stk('balloons'),
      title: '내 생일 불러오는 중…',
      sub: '로그인한 계정에 저장해 둔 생일을 가져오고 있어요',
    });
  } else {
    top = hero({
      deco: stk('balloons'),
      title: '나랑 생일 같은 사람,<br>여기 다 모였다',
      extra: `
        <ul class="points">
          ${newYearTarget() ? `<li>✓ 🧧 ${newYearTarget()} 새해 운세</li>` : ''}
          <li>✓ 같은 생일끼리 “맞아맞아”</li>
          <li>✓ 사주·별자리·탄생화 보기</li>
          <li>✓ 친구가 몰래 찜하는 위시리스트</li>
        </ul>
        <a class="btn light" href="#/edit?me=1">내 생일 넣고 입장하기</a>
        <a class="restore-link" href="#/restore">이미 써 봤다면? 로그인하기</a>`,
    });
  }

  const stats =
    birthdays.length > 0
      ? `<div class="stats">
          ${[
            ['🎉', '전체', birthdays.length],
            ['📅', '이번 달', thisMonth],
            ['🌙', '음력', lunarCount],
          ]
            .map(([e, l, v]) => `<div class="card stat"><span class="muted small">${e} ${l}</span><b>${v}<small> 개</small></b></div>`)
            .join('')}
        </div>`
      : '';

  const upcomingSection =
    birthdays.length > 0
      ? sectionHead('다가오는 날', '전체 보기', '#/list') +
        (soon.length > 0 ? birthdayList(soon) : empty({ emoji: stk('calendar'), title: '30일 안에 다가오는 날이 없어요' })) +
        quickAdd()
      : '';

  return screen({
    header: todayHeader(now),
    body: `
      ${top}
      ${newYearBanner(profile)}
      ${stats}
      ${linkCard({
        emoji: stk('friends'),
        label: profile ? sameLabel(profile) : '나와 생일이 같은 사람은?',
        title: profile ? sameTitle(profile) : '몇 명인지 알아보기',
        note: profile ? sameNote(profile) : '내 생일 등록하고 확인하기',
        href: profile ? '#/lounge' : '#/edit?me=1',
      })}
      ${
        profile
          ? linkCard({ emoji: stk('moon'), label: '오늘의 운세', title: `${dailyFortune(profile).score}점 · 별자리·사주 보기`, href: '#/fun' })
          : ''
      }
      ${linkCard({
        emoji: stk('gift'),
        label: mine ? '내 생일까지' : '내 미니홈',
        title: mine ? dDayLabel(mine.daysLeft) : '내 생일 등록하기',
        href: profile ? '#/me' : '#/edit?me=1',
      })}
      ${adBanner()}
      ${upcomingSection}
      <button class="card invite" data-action="share-app">
        <span class="invite-emoji">${stk('letter')}</span>
        <span class="flex">
          <span class="link-title">친구에게 모두의 생일 알려주기</span>
          <span class="muted small">친구가 가입하면 서로의 생일을 챙길 수 있어요</span>
        </span>
        <span class="share-icon">↗</span>
      </button>
      ${installCard()}
      ${adFooter()}`,
  });
}

/** 종류를 골라 바로 추가하는 단추 줄 */
function quickAdd() {
  return `<div class="quick-add"><span class="muted small">생일 말고도 챙겨요</span><div class="chips">${KIND_KEYS.map(
    (k) => `<a class="chip" href="#/edit?kind=${k}">＋ ${KINDS[k].short}</a>`,
  ).join('')}</div></div>`;
}

function listScreen(params) {
  const all = store.getBirthdays();
  const used = KIND_KEYS.filter((k) => all.some((b) => kindOf(b) === k));
  const filter = KINDS[params.get('k')] ? params.get('k') : '';
  const birthdays = filter ? all.filter((b) => kindOf(b) === filter) : all;
  const groups = new Map();
  for (const item of sortByUpcoming(birthdays)) {
    const d = item.occurrence.date;
    const key = `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const body =
    groups.size === 0
      ? empty({
          emoji: stk('calendar'),
          title: filter ? `등록한 ${KINDS[filter].short}이 없어요` : '등록한 날짜가 없어요',
          desc: '생일, 결혼기념일, 만난 날, 기일을 등록하면 달별로 모아 보여 드려요.',
          action: '추가하기',
          href: filter ? `#/edit?kind=${filter}` : '#/edit',
        })
      : [...groups.entries()].map(([month, items]) => sectionHead(month, `${items.length}개`) + birthdayList(items)).join('');
  const tabs =
    used.length > 1
      ? `<div class="chips kind-filter"><a class="chip${filter ? '' : ' on'}" href="#/list">전체</a>${used
          .map((k) => `<a class="chip${filter === k ? ' on' : ''}" href="#/list?k=${k}">${KINDS[k].emoji} ${KINDS[k].short}</a>`)
          .join('')}</div>`
      : '';
  return screen({ eyebrow: `등록한 날짜 ${all.length}개`, title: '생일·기념일 모음', right: addBtn, body: notifyLink() + tabs + body + (all.length ? quickAdd() : '') });
}

function loungeScreen() {
  const profile = store.getProfile();
  if (!profile && syncLoading()) {
    return screen({
      eyebrow: '나와 생일이 같은 사람들',
      title: '생일 라운지',
      body: empty({ emoji: stk('friends'), title: '내 생일 불러오는 중…', desc: '로그인한 계정에 저장해 둔 생일을 가져오고 있어요.' }),
    });
  }
  if (!profile) {
    return screen({
      eyebrow: '나와 생일이 같은 사람들',
      title: '생일 라운지',
      body: empty({
        emoji: stk('friends'),
        title: '내 생일을 먼저 알려 주세요',
        desc: '같은 날 태어난 사람들이 모인 라운지로 안내해 드려요.',
        action: '내 생일 등록하기',
        href: '#/edit?me=1',
      }) + RESTORE_LINK,
    });
  }
  const label = myLabel(profile);
  const sameDay = store
    .getBirthdays()
    .filter((b) => kindOf(b) === 'birthday' && b.calendar === profile.calendar && b.month === profile.month && b.day === profile.day);
  return screen({
    eyebrow: '나와 생일이 같은 사람들',
    title: '생일 라운지',
    body: `
      ${hero({ deco: stk('friends'), label: '내 라운지', title: `${label}생 모임`, sub: `우리나라에 ${SAME_BIRTHDAY_ESTIMATE}이 같은 날 태어났어요 (추정)${sameLine(profile)}` })}
      <div class="board" id="board"></div>
      ${
        sameDay.length
          ? `${sectionHead('내 목록 속 생일 친구')}<div class="card list">${sameDay
              .map((b) => `<div class="row">${avatar(b.name, 36)}<span class="row-name">${esc(b.name)}</span></div>`)
              .join('')}</div>`
          : ''
      }`,
  });
}

const RESTORE_LINK = '<a class="restore-link center" href="#/restore">전에 쓰던 기록 불러오기</a>';

function restoreScreen() {
  return `
    <header class="head"><div><p class="eyebrow">로그인하면 어디서든 그대로</p><h1>로그인하고 불러오기</h1></div></header>
    <div class="stack board" id="restore"><div class="card empty"><p class="muted">불러오는 중…</p></div></div>`;
}

async function bindRestore() {
  const el = document.getElementById('restore');
  startSync();
  const a = await accountApi(toast);
  if (!document.body.contains(el)) return;
  const off = a.onAuth((u) => {
    if (!document.body.contains(el)) return off && off();
    el.innerHTML = u
      ? `<div class="card empty"><p class="empty-title">로그인되어 있어요</p><p class="muted">저장해 둔 기록이 있으면 자동으로 불러와요. 이제 이 기기에서 바꾼 내용도 계정에 저장돼요.</p><a class="btn" href="#/">홈으로</a></div>`
      : loginCard(a, '전에 쓰던 기록 불러오기', '라운지나 미니홈에서 로그인했던 계정으로 들어오면 내 생일과 생일 목록을 불러와요.');
  });
  el.onclick = (ev) => { const b = ev.target.closest('[data-b="login"]'); if (b) accountLogin(a, b.dataset.p, toast); };
}

function friendHomeScreen() {
  return `
    <header class="head"><div><p class="eyebrow">모두의 생일</p><h1>생일 미니홈</h1></div></header>
    <div class="stack board" id="friendhome"></div>`;
}

function meScreen() {
  const profile = store.getProfile();
  if (!profile && syncLoading()) {
    return screen({
      eyebrow: '나만의 생일 페이지',
      title: '내 미니홈',
      body: empty({ emoji: stk('gift'), title: '내 생일 불러오는 중…', desc: '로그인한 계정에 저장해 둔 생일을 가져오고 있어요.' }),
    });
  }
  if (!profile) {
    return screen({
      eyebrow: '나만의 생일 페이지',
      title: '내 미니홈',
      body: empty({
        emoji: stk('gift'),
        title: '내 생일을 등록해 주세요',
        desc: '생일 페이지를 만들고 친구들의 축하를 모아 보세요.',
        action: '내 생일 등록하기',
        href: '#/edit?me=1',
      }) + RESTORE_LINK,
    });
  }
  const occ = nextOccurrence(profile);
  const zodiac = zodiacOfBirthday(profile);
  const animal = animalOf(profile);
  const alive = daysAlive(profile);
  const facts = [
    zodiac && [zodiac.emoji, zodiac.name, '별자리'],
    animal && [animal.emoji, `${animal.name}띠`, '띠'],
    alive && ['🌱', `${alive.toLocaleString('ko-KR')}일째`, '태어난 지'],
  ].filter(Boolean);

  return screen({
    eyebrow: '나만의 생일 페이지',
    title: '내 미니홈',
    body: `
      ${hero({
        deco: stk('popper'),
        extra: `
          <div class="profile-top">
            <span class="big-avatar">${esc(profile.name.charAt(0))}</span>
            <div><p class="hero-title">${esc(profile.name)}</p><p class="hero-sub">${formatBirthday(profile)}</p></div>
          </div>
          ${
            occ
              ? `<p class="hero-big mt">${dDayLabel(occ.daysLeft)}</p>
                 <p class="hero-sub">${occ.date.getFullYear()}년 ${formatSolarDate(occ.date)}${occ.age !== undefined ? ` · ${occ.age}번째 생일` : ''}</p>`
              : ''
          }`,
      })}
      ${
        facts.length
          ? `<div class="stats">${facts
              .map(([e, v, l]) => `<div class="card fact"><span class="fact-emoji">${e}</span><b>${v}</b><span class="muted small">${l}</span></div>`)
              .join('')}</div>`
          : ''
      }
      ${!profile.year ? '<p class="muted small center">출생 연도를 넣으면 띠와 태어난 지 며칠째인지도 알려 드려요.</p>' : ''}
      <button class="btn" data-action="share-me">📣 내 생일 친구들에게 알리기</button>
      <div class="board" id="minihome"></div>
      <a class="btn secondary" href="#/edit?me=1">내 생일 수정</a>
      ${installCard()}
      ${adFooter()}`,
  });
}

/** 친구가 보낸 생일 링크(#/edit?add=1&n=…&c=…&m=…&d=…)에서 미리 채울 값 */
function sharedBirthday(params) {
  if (params.get('add') !== '1' || params.get('me') === '1' || params.get('id')) return null;
  const name = (params.get('n') || '').trim().slice(0, 30);
  const calendar = params.get('c') === 'lunar' ? 'lunar' : 'solar';
  const month = Number(params.get('m'));
  const day = Number(params.get('d'));
  if (!name || validateDate(calendar, month, day)) return null;
  const dup = store.getBirthdays().find((b) => b.name === name && b.month === month && b.day === day && (b.calendar ?? 'solar') === calendar);
  return { name, calendar, month, day, dup };
}

function editScreen(params) {
  const isMe = params.get('me') === '1';
  const id = params.get('id');
  const existing = isMe ? store.getProfile() : id ? store.getBirthday(id) : null;
  const shared = existing ? null : sharedBirthday(params);
  const e = existing ?? shared ?? {};
  const kind = isMe || shared ? 'birthday' : existing ? kindOf(existing) : KINDS[params.get('kind')] ? params.get('kind') : 'birthday';
  const k = KINDS[kind];
  const cal = e.calendar ?? (!existing && k.calm ? 'lunar' : 'solar');
  const title = isMe ? '내 생일' : existing ? `${k.short} 수정` : shared ? '친구 생일 저장' : '날짜 추가';

  return `
    <header class="head sub">
      <button class="back" data-action="back" aria-label="뒤로">‹</button>
      <h1>${title}</h1>
      <span></span>
    </header>
    <form class="stack" id="editForm" novalidate>
      ${
        shared
          ? `<div class="card notice-card"><p class="empty-title">🎁 ${esc(shared.name)}님이 생일을 보냈어요</p><p class="muted small">${
              shared.dup ? '이미 내 생일 목록에 있어요. 그래도 저장하면 하나 더 들어가요.' : '관계를 고르고 저장하면 내 생일 목록에 들어가요. 저장하기 전에는 아무것도 들어가지 않아요.'
            }</p></div>`
          : ''
      }
      ${
        isMe || shared
          ? ''
          : `<div class="card group"><div class="field"><span class="label">어떤 날인가요?</span><div class="chips kinds">${KIND_KEYS.map(
              (x) => `<button type="button" class="chip${x === kind ? ' on' : ''}" data-kind="${x}">${KINDS[x].emoji} ${KINDS[x].label}</button>`,
            ).join('')}</div></div></div>`
      }
      <div class="card group">
        <label class="field"><span class="label" id="nameLabel">${kind === 'birthday' || isMe ? '이름' : kind === 'memorial' ? '누구의 기일인가요' : '이름'}</span>
          <input name="name" value="${esc(e.name)}" placeholder="${isMe ? '예: 김민수' : k.placeholder}" autocomplete="off" maxlength="30"></label>
        ${
          isMe
            ? ''
            : `<div class="field"><span class="label">관계</span><div class="chips">${RELATIONS.map(
                (r) => `<button type="button" class="chip${e.relation === r ? ' on' : ''}" data-rel="${r}">${r}</button>`,
              ).join('')}</div></div>`
        }
      </div>
      <div class="card group">
        <div class="field"><span class="label" id="dateLabel">${isMe ? '생일' : k.label === '생일' ? '생일' : '날짜'}</span>
          <div class="segment">
            <button type="button" data-cal="solar" class="${cal === 'solar' ? 'on' : ''}">양력</button>
            <button type="button" data-cal="lunar" class="${cal === 'lunar' ? 'on' : ''}">음력</button>
          </div>
          <div class="date-row">
            <input name="month" inputmode="numeric" maxlength="2" placeholder="월" value="${e.month ?? ''}"><span>월</span>
            <input name="day" inputmode="numeric" maxlength="2" placeholder="일" value="${e.day ?? ''}"><span>일</span>
          </div>
          <p class="hint-line" id="dateHint"></p>
        </div>
        <label class="field"><span class="label" id="yearLabel">${k.yearLabel} <small>선택 · ${k.yearHint}</small></span>
          <input name="year" inputmode="numeric" maxlength="4" placeholder="예: ${kind === 'birthday' ? 1985 : 2015}" value="${e.year ?? ''}"></label>
        ${
          isMe
            ? `<label class="field"><span class="label">태어난 시간 <small>선택 · 사주 시주용</small></span>
                <input name="time" type="time" value="${e.time ?? ''}"></label>`
            : ''
        }
        <p class="muted small" id="kindNote">${kind === 'memorial' ? '제사를 기일 전날 밤에 지내는 집도 있어요. 알림은 아래 「알림」 칸에서 며칠 전에 받을지 고를 수 있어요.' : ''}</p>
      </div>
      ${!isMe && window.TOSS_BUILD ? remindCard(e.remind) : ''}
      <div class="card group">
        <label class="field"><span class="label">메모 <small>선택</small></span>
          <textarea name="memo" rows="3" placeholder="${kind === 'birthday' ? '좋아하는 것, 선물 아이디어 등' : '준비할 것, 기억하고 싶은 것 등'}" maxlength="300">${esc(e.memo)}</textarea></label>
      </div>
      <p class="error" id="formError"></p>
      <button class="btn" type="submit">저장</button>
      ${!isMe && existing ? '<button class="btn danger" type="button" data-action="delete">삭제</button>' : ''}
    </form>`;
}

function bindEdit(params) {
  const form = document.getElementById('editForm');
  const fields = form.elements;
  const isMe = params.get('me') === '1';
  const id = params.get('id');
  const existing = isMe ? store.getProfile() : id ? store.getBirthday(id) : null;
  const shared = existing ? null : sharedBirthday(params);
  let kind = isMe || shared ? 'birthday' : existing ? kindOf(existing) : KINDS[params.get('kind')] ? params.get('kind') : 'birthday';
  let calendar = existing?.calendar ?? shared?.calendar ?? (KINDS[kind].calm ? 'lunar' : 'solar');
  let calTouched = !!existing;
  let relation = existing?.relation ?? '';
  const hint = document.getElementById('dateHint');
  const errorEl = document.getElementById('formError');

  const setCal = (c) => {
    calendar = c;
    form.querySelectorAll('[data-cal]').forEach((x) => x.classList.toggle('on', x.dataset.cal === c));
  };

  const updateHint = () => {
    const m = Number(fields.month.value);
    const d = Number(fields.day.value);
    hint.className = 'hint-line';
    hint.textContent = '';
    if (!fields.month.value || !fields.day.value) return;
    const err = validateDate(calendar, m, d);
    if (err) {
      hint.textContent = err;
      hint.classList.add('warn');
    } else if (calendar === 'lunar') {
      const o = nextOccurrence({ calendar, month: m, day: d });
      if (o) {
        hint.textContent = `다가오는 날은 양력 ${o.date.getFullYear()}년 ${formatSolarDate(o.date)}이에요`;
        hint.classList.add('notice');
      }
    }
  };
  updateHint();

  form.addEventListener('input', updateHint);
  form.querySelectorAll('[data-cal]').forEach((b) =>
    b.addEventListener('click', () => {
      calTouched = true;
      setCal(b.dataset.cal);
      updateHint();
    }),
  );
  form.querySelectorAll('[data-kind]').forEach((b) =>
    b.addEventListener('click', () => {
      kind = b.dataset.kind;
      const k = KINDS[kind];
      form.querySelectorAll('[data-kind]').forEach((x) => x.classList.toggle('on', x === b));
      document.getElementById('nameLabel').textContent = kind === 'memorial' ? '누구의 기일인가요' : '이름';
      fields.name.placeholder = k.placeholder;
      document.getElementById('dateLabel').textContent = kind === 'birthday' ? '생일' : '날짜';
      document.getElementById('yearLabel').innerHTML = `${k.yearLabel} <small>선택 · ${k.yearHint}</small>`;
      fields.year.placeholder = `예: ${kind === 'birthday' ? 1985 : 2015}`;
      fields.memo.placeholder = kind === 'birthday' ? '좋아하는 것, 선물 아이디어 등' : '준비할 것, 기억하고 싶은 것 등';
      document.getElementById('kindNote').textContent = kind === 'memorial' ? '제사를 기일 전날 밤에 지내는 집도 있어요. 알림은 아래 「알림」 칸에서 며칠 전에 받을지 고를 수 있어요.' : '';
      // 기일·제사는 음력이 많아 처음엔 음력으로 맞춰 둔다 (직접 고르면 그대로)
      if (!calTouched) setCal(k.calm ? 'lunar' : 'solar');
      updateHint();
    }),
  );
  form.querySelectorAll('[data-rel]').forEach((b) =>
    b.addEventListener('click', () => {
      relation = relation === b.dataset.rel ? '' : b.dataset.rel;
      form.querySelectorAll('[data-rel]').forEach((x) => x.classList.toggle('on', x.dataset.rel === relation));
    }),
  );

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = fields.name.value.trim();
    const m = Number(fields.month.value);
    const d = Number(fields.day.value);
    const fail = (msg) => {
      errorEl.textContent = msg;
    };
    if (!name) return fail(kind === 'memorial' ? '누구의 기일인지 입력해 주세요.' : '이름을 입력해 주세요.');
    const err = validateDate(calendar, m, d);
    if (err) return fail(err);
    const y = fields.year.value ? Number(fields.year.value) : undefined;
    const thisYear = new Date().getFullYear();
    if (y !== undefined && (!Number.isInteger(y) || y < 1900 || y > thisYear)) {
      return fail(`${KINDS[kind].yearLabel}는 1900~${thisYear} 사이로 입력해 주세요.`);
    }
    const input = {
      name,
      kind: isMe || kind === 'birthday' ? undefined : kind,
      relation: isMe ? undefined : relation || undefined,
      calendar,
      month: m,
      day: d,
      year: y,
      memo: fields.memo.value.trim() || undefined,
    };
    if (!isMe && form.querySelector('.remind-card')) input.remind = readRemind(form);
    if (isMe && fields.time?.value) input.time = fields.time.value;
    if (isMe) store.saveProfile(input);
    else if (id && existing) store.updateBirthday(id, input);
    else {
      store.addBirthday(input);
      window.TOSS?.track?.('date_add', { kind: input.kind || 'birthday', shared: shared ? '1' : '0' });
      // 날짜를 3개 이상 모은 사람에게 한 번만 리뷰 요청
      if (store.getBirthdays().length >= 3) setTimeout(() => window.TOSS?.askReview?.('after_dates'), 1500);
    }
    if (isMe) window.TOSS?.track?.('profile_save', {});
    toast(shared ? `${name}님 생일을 내 목록에 저장했어요` : '저장했어요');
    if (shared) location.replace('#/list');
    else goBack();
  });

  bindRemind(form);
  form.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
    if (confirm(`'${existing.name}' ${KINDS[kindOf(existing)].short}을(를) 삭제할까요?`)) {
      store.removeBirthday(id);
      goBack();
    }
  });
}

// ---------- 알림 (토스 미니앱) ----------

const stepChips = (on, attr = 'data-step') =>
  notify.STEPS.map(([n, t]) => `<button type="button" class="chip${on.includes(n) ? ' on' : ''}" ${attr}="${n}">${t}</button>`).join('');
const customOf = (steps) => steps.find((n) => !notify.STEPS.some(([d]) => d === n));

function notifyLink() {
  if (!window.TOSS_BUILD) return '';
  const s = notify.get();
  const text = s.on && notify.available() ? notify.summary(notify.stepsFor(null, s)) : '꺼져 있어요';
  return `<a class="card notify-link" href="#/notify"><span>🔔 알림</span><b>${esc(text)}</b><span class="chev">›</span></a>`;
}

function remindCard(remind) {
  const mode = Array.isArray(remind) ? (remind.length ? 'custom' : 'off') : 'default';
  const steps = Array.isArray(remind) ? remind : notify.stepsFor(null);
  const c = customOf(steps);
  return `<div class="card group remind-card" data-mode="${mode}">
    <div class="field"><span class="label">알림 <small>며칠 전에 받을까요?</small></span>
      <div class="segment three">
        <button type="button" data-rmode="default" class="${mode === 'default' ? 'on' : ''}">기본 설정대로</button>
        <button type="button" data-rmode="custom" class="${mode === 'custom' ? 'on' : ''}">직접 고르기</button>
        <button type="button" data-rmode="off" class="${mode === 'off' ? 'on' : ''}">받지 않기</button>
      </div>
      <p class="muted small remind-default">기본: ${esc(notify.summary(notify.stepsFor(null)))} · <a href="#/notify">바꾸기</a></p>
      <div class="remind-custom">
        <div class="chips">${stepChips(steps, 'data-rstep')}</div>
        <div class="date-row custom-days"><span>직접</span><input name="rcustom" inputmode="numeric" maxlength="3" placeholder="예: 14" value="${c ?? ''}"><span>일 전</span></div>
      </div>
    </div>
  </div>`;
}

function bindRemind(form) {
  const card = form.querySelector('.remind-card');
  if (!card) return;
  card.querySelectorAll('[data-rmode]').forEach((b) => b.addEventListener('click', () => {
    card.dataset.mode = b.dataset.rmode;
    card.querySelectorAll('[data-rmode]').forEach((x) => x.classList.toggle('on', x === b));
  }));
  card.querySelectorAll('[data-rstep]').forEach((b) => b.addEventListener('click', () => b.classList.toggle('on')));
}

function readRemind(form) {
  const card = form.querySelector('.remind-card');
  const mode = card.dataset.mode;
  if (mode === 'default') return undefined;
  if (mode === 'off') return [];
  const picked = [...card.querySelectorAll('[data-rstep].on')].map((b) => Number(b.dataset.rstep));
  const c = Number(form.elements.rcustom.value);
  if (Number.isInteger(c) && c > 0 && c <= 365) picked.push(c);
  return notify.stepsFor({ remind: picked });
}

function notifyScreen() {
  const s = notify.get();
  const ready = notify.available();
  const steps = notify.stepsFor(null, s);
  const c = customOf(steps);
  const head = `<header class="head sub"><button class="back" data-action="back" aria-label="뒤로">‹</button><h1>알림 설정</h1><span></span></header>`;
  const why = !window.TOSS_BUILD ? 'web' : !window.TOSS?.inToss ? 'outside' : !notify.templateCode() ? 'notemplate' : 'ok';
  const status = {
    web: '<p class="muted small">알림은 토스 앱의 모두의 생일에서 켤 수 있어요.</p>',
    outside: '<p class="muted small">알림은 토스 앱 안에서만 켤 수 있어요.</p>',
    notemplate: '<p class="muted small">알림 기능을 준비하고 있어요. 지금 골라 둔 단계는 그대로 저장돼요.</p>',
    ok: '',
  }[why];
  return `${head}
    <div class="stack" id="notifyForm">
      <section class="card group">
        <div class="notify-top">
          <div><p class="empty-title">${s.on && ready ? '알림이 켜져 있어요' : '알림이 꺼져 있어요'}</p>
          <p class="muted small">다가오는 생일·기념일·기일을 토스 알림으로 알려 드려요. 하루 한 번, 오전에 보내요.</p></div>
          <button type="button" class="btn small${s.on && ready ? ' ghost' : ''}" data-n="toggle" ${ready ? '' : 'disabled'}>${s.on && ready ? '끄기' : '켜기'}</button>
        </div>
        ${status}
      </section>
      <section class="card group">
        <div class="field"><span class="label">며칠 전에 알려 드릴까요? <small>여러 개 고를 수 있어요</small></span>
          <div class="chips">${stepChips(steps)}</div>
          <div class="date-row custom-days"><span>직접</span><input id="nCustom" inputmode="numeric" maxlength="3" placeholder="예: 14" value="${c ?? ''}"><span>일 전</span></div>
        </div>
        <p class="muted small">날짜마다 따로 정하고 싶으면 그 날짜의 수정 화면에서 '알림'을 바꿔 주세요. 기일·제사는 전날 밤에 지내는 집이 많아 '하루 전'을 꼭 켜 두는 걸 추천해요.</p>
      </section>
      <p class="muted small center">켜기를 누르면 토스 로그인과 알림 동의를 이어서 받아요. 로그인 정보는 알림을 보내는 데만 써요.</p>

    </div>`;
}

function bindNotify() {
  const root = document.getElementById('notifyForm');
  const saveSteps = () => {
    const picked = [...root.querySelectorAll('[data-step].on')].map((b) => Number(b.dataset.step));
    const c = Number(document.getElementById('nCustom').value);
    notify.set({ steps: picked, custom: Number.isInteger(c) && c > 0 && c <= 365 ? c : null });
  };
  root.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => { b.classList.toggle('on'); saveSteps(); }));
  document.getElementById('nCustom').addEventListener('change', saveSteps);
  root.querySelector('[data-n="toggle"]')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    if (notify.get().on) { notify.set({ on: false }); toast('알림을 껐어요'); return render(); }
    btn.disabled = true;
    const step = (t) => { btn.textContent = t; };
    const until = (p, ms, name) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(name + '_timeout')), ms))]);
    try {
      step('확인 중…');
      const a = await until(accountApi(toast), 15000, 'api');
      // 저장된 로그인이 되살아날 때까지 잠깐 기다린다(바로 uid를 보면 아직 비어 있을 수 있음)
      let user = await new Promise((ok) => { let off = null; off = a.onAuth((u) => { ok(u); try { off?.(); } catch {} }); setTimeout(() => ok(null), 4000); });
      if (!user) {
        step('로그인 중…');
        await accountLogin(a, 'toss', toast);
        user = await new Promise((ok) => { a.onAuth((u) => { if (u) ok(u); }); setTimeout(() => ok(null), 8000); });
        if (!user) { toast('토스 로그인이 필요해요'); btn.disabled = false; step('켜기'); return; }
      }
      startSync();
      step('동의 받는 중…');
      const r = await until(window.TOSS.agree(notify.templateCode()), 60000, 'agree');
      if (r === 'agreementRejected') { toast('토스 알림 동의가 필요해요'); btn.disabled = false; step('켜기'); return; }
      saveSteps();
      notify.set({ on: true });
      window.TOSS?.track?.('notify_on', {});
      toast('알림을 켰어요');
      render();
    } catch (e) {
      console.error(e);
      toast(`알림을 켜지 못했어요 (${String(e?.message || e).slice(0, 60)})`);
      btn.disabled = false;
      step('켜기');
    }
  });
}

// ---------- 재미 ----------

const starsText = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
const EL_CLASS = ['wood', 'fire', 'earth', 'metal', 'water'];

/** 내 생일의 양력 날짜. 음력인데 연도가 없으면 null */
function mySolar(p) {
  if (p.calendar === 'solar') return { month: p.month, day: p.day, year: p.year };
  const d = birthSolarDate(p);
  return d ? { month: d.getMonth() + 1, day: d.getDate(), year: d.getFullYear() } : null;
}

function fortuneCard(p) {
  const f = dailyFortune(p);
  const now = new Date();
  return `
    <section class="card fortune">
      <span class="tape-top"></span>
      <div class="fortune-head">
        <div>
          <p class="muted small">${now.getMonth() + 1}월 ${now.getDate()}일 오늘의 운세</p>
          <p class="fortune-score">${f.score}<small>점</small></p>
        </div>
        <span class="fortune-stk">${stk('moon')}</span>
      </div>
      <p class="fortune-line">“${f.line}”</p>
      <div class="fortune-parts">
        ${f.parts.map((x) => `<span><b>${x.label}</b><i>${starsText(x.stars)}</i><em>${x.note}</em></span>`).join('')}
      </div>
      <p class="muted small fortune-why">점수는 네 가지 별점을 바탕으로 매겨요. 생일과 오늘 날짜로 정해지는 재미용 운세예요.</p>
      <div class="lucky">
        <span>🎨 행운의 색 <b>${f.color}</b></span>
        <span>🔢 행운의 숫자 <b>${f.number}</b></span>
        <span>🎁 행운의 물건 <b>${f.item}</b></span>
      </div>
    </section>`;
}

// ---------- 새해 운세 ----------
const YEAR_GANJI = { 2027: '정미년 · 붉은 양의 해', 2028: '무신년 · 노란 원숭이의 해', 2026: '병오년 · 붉은 말의 해' };
const yearOpenedKey = (y) => `modu.year.opened.${y}`;
const yearOpened = (y) => { try { return localStorage.getItem(yearOpenedKey(y)) === '1'; } catch { return false; } };

function newYearBanner(profile) {
  const y = newYearTarget();
  if (!y) return '';
  const opened = profile && yearOpened(y);
  const f = opened ? yearFortune(profile, y) : null;
  const href = profile ? '#/fun' : '#/edit?me=1';
  return `
    <a class="ny-banner" href="${href}">
      <span class="ny-spark" aria-hidden="true">✦</span><span class="ny-spark s2" aria-hidden="true">✦</span>
      <span class="ny-pouch" aria-hidden="true">🧧</span>
      <span class="ny-text">
        <span class="ny-kicker">${YEAR_GANJI[y] || y + '년'}</span>
        <b>${opened ? `내 ${y}년 운세 <em>${f.score}점</em> · “${f.word}”` : `${y} 새해 운세가 도착했어요!`}</b>
        <span class="ny-sub">${opened ? '좋은 달·조심할 달 다시 보기' : profile ? '내 생일로 보는 한 해 운세, 지금 열어 보세요' : '생일만 넣으면 한 해 운세를 바로 알려 드려요'}</span>
      </span>
      <span class="ny-go">${opened ? '보기' : profile ? '열기' : '받기'}</span>
    </a>`;
}

function yearCard(p) {
  const y = newYearTarget();
  if (!y) return '';
  if (!yearOpened(y)) {
    return `
      <section class="card ny-seal" id="year">
        <span class="ny-spark" aria-hidden="true">✦</span><span class="ny-spark s2" aria-hidden="true">✦</span><span class="ny-spark s3" aria-hidden="true">✦</span>
        <p class="ny-kicker">${YEAR_GANJI[y] || ''}</p>
        <p class="ny-title">${y} 새해 운세</p>
        <button class="ny-open" data-action="open-year" aria-label="${y} 새해 운세 열기"><span>🧧</span></button>
        <p class="ny-hint">복주머니를 눌러 열어 보세요</p>
      </section>`;
  }
  const f = yearFortune(p, y);
  return `
    <section class="card ny-card" id="year">
      <div class="ny-top">
        <div>
          <p class="ny-kicker">${y}년 새해 운세</p><p class="ny-kicker">${YEAR_GANJI[y] || ''}</p>
          <p class="ny-score"><span data-count="${f.score}">${f.score}</span><small>점</small></p>
        </div>
        <span class="ny-word">${f.word}</span>
      </div>
      <p class="ny-line">“${f.line}”</p>
      <div class="ny-parts">
        ${f.parts.map((x) => `<div><b>${x.label}</b><i>${starsText(x.stars)}</i><em>${x.note}</em></div>`).join('')}
      </div>
      <div class="ny-months">
        <span>🍀 좋은 달<b>${f.good.join('월 · ')}월</b></span>
        <span>⚠️ 조심할 달<b>${f.care}월</b></span>
      </div>
      <button class="btn ny-share" data-action="share-year">📣 내 ${y}년 운세 자랑하기</button>
      <p class="ny-why">생일과 ${y}년으로 정해지는 재미용 운세예요. 한 해 동안 같은 결과가 나와요.</p>
    </section>`;
}

function openYear() {
  const y = newYearTarget();
  if (!y) return;
  const btn = document.querySelector('.ny-open');
  if (btn) btn.classList.add('opening');
  setTimeout(() => {
    try { localStorage.setItem(yearOpenedKey(y), '1'); } catch {}
    const card = document.getElementById('year');
    if (!card) return;
    card.outerHTML = yearCard(store.getProfile());
    const fresh = document.getElementById('year');
    fresh.classList.add('ny-reveal');
    const num = fresh.querySelector('[data-count]');
    const to = +num.dataset.count;
    const t0 = performance.now();
    const tick = (t) => { const k = Math.min(1, (t - t0) / 900); num.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const conf = document.createElement('div');
    conf.className = 'ny-confetti';
    conf.innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="--x:${(Math.random() * 2 - 1) * 160}px;--y:${-60 - Math.random() * 160}px;--r:${Math.random() * 720}deg;--d:${i * 12}ms;background:${['#E63946', '#F2C94C', '#FFD98A', '#C2572B'][i % 4]}"></i>`).join('');
    fresh.appendChild(conf);
    setTimeout(() => conf.remove(), 1600);
  }, 650);
}

function zodiacDetail(name, mine = false) {
  const z = ZODIAC_INFO[name];
  return `
    <div class="z-detail">
      <div class="z-top"><span class="z-sym">${z.sym}</span>
        <div><p class="z-name">${mine ? '내 별자리 · ' : ''}${name}</p><p class="muted small">${z.dates}</p></div></div>
      <div class="tags"><span>${z.element}의 별자리</span><span>수호성 ${z.planet}</span><span>#${z.keyword}</span></div>
      <p>${z.about}</p>
      <dl class="facts-list">
        <dt>장점</dt><dd>${z.good}</dd>
        <dt>단점</dt><dd>${z.bad}</dd>
        <dt>연애</dt><dd>${z.love}</dd>
        <dt>잘 맞는 별자리</dt><dd>${z.match.join(', ')}</dd>
      </dl>
    </div>`;
}

function animalDetail(name, mine = false) {
  const a = ANIMAL_INFO[name];
  return `
    <div class="z-detail">
      <p class="z-name">${mine ? '내 띠 · ' : ''}${name}띠</p>
      <p>${a.about}</p>
      <dl class="facts-list">
        <dt>장점</dt><dd>${a.good}</dd>
        <dt>잘 맞는 띠</dt><dd>${a.match.map((x) => `${x}띠`).join(', ')}</dd>
        <dt>조심할 띠</dt><dd>${a.clash}띠</dd>
      </dl>
    </div>`;
}

function sajuCard(p, solar) {
  if (!solar?.year) {
    return `<section class="card"><p class="sec-title">${stk('star')} 내 사주 팔자</p>
      <p class="muted">출생 연도를 넣으면 사주를 볼 수 있어요.</p>
      <a class="btn secondary" href="#/edit?me=1">출생 연도 넣기</a></section>`;
  }
  let minutes = null;
  if (p.time) {
    const [h, m] = p.time.split(':').map(Number);
    minutes = h * 60 + m;
  }
  const ps = sajuPillars(solar, minutes);
  const cols = [
    ['시주', ps.hour],
    ['일주', ps.day],
    ['월주', ps.month],
    ['년주', ps.year],
  ];
  const cell = (hanja, han, el) => `<span class="gz ${EL_CLASS[el]}"><b>${hanja}</b><small>${han}</small></span>`;
  const grid = cols
    .map(
      ([label, x]) => `
      <div class="pillar${label === '일주' ? ' me' : ''}">
        <span class="pillar-label">${label}</span>
        ${x ? cell(STEMS_HANJA[x.stem], STEMS[x.stem], stemElement(x.stem)) + cell(BRANCHES_HANJA[x.branch], BRANCHES[x.branch], branchElement(x.branch)) : '<span class="gz empty">?</span><span class="gz empty">?</span>'}
      </div>`,
    )
    .join('');
  const counts = elementCounts(ps);
  const total = counts.reduce((a, b) => a + b, 0);
  const max = Math.max(...counts);
  const strong = counts.map((c, i) => (c === max ? i : -1)).filter((i) => i >= 0);
  const missing = counts.map((c, i) => (c === 0 ? i : -1)).filter((i) => i >= 0);
  const ilgan = ILGAN[ps.day.stem];
  const bars = counts
    .map(
      (c, i) => `<div class="el-row"><span>${ELEMENT_INFO[i].name}</span>
        <span class="el-bar"><i style="width:${(c / total) * 100}%;background:${ELEMENT_INFO[i].color}"></i></span><b>${c}</b></div>`,
    )
    .join('');
  return `
    <section class="card saju">
      <p class="sec-title">${stk('star')} 내 사주 팔자</p>
      <div class="pillars">${grid}</div>
      ${!ps.hour ? '<p class="muted small center">태어난 시간을 넣으면 시주까지 볼 수 있어요. <a href="#/edit?me=1">시간 넣기</a></p>' : ''}
      <div class="ilgan">
        <p class="muted small">나를 나타내는 글자(일간)</p>
        <p class="z-name">${STEMS[ps.day.stem]}${ELEMENT_INFO[stemElement(ps.day.stem)].name.charAt(0)} · ${ilgan.image}</p>
        <p>${ilgan.about}</p>
      </div>
      <p class="sub-title">오행 분포</p>
      <div class="el-bars">${bars}</div>
      <p>${strong.map((i) => `<b>${ELEMENT_INFO[i].name}</b>`).join(', ')} 기운이 가장 강해요. ${ELEMENT_INFO[strong[0]].many}</p>
      ${missing.length ? `<p>${missing.map((i) => `<b>${ELEMENT_INFO[i].name}</b>`).join(', ')} 기운이 없어요. ${ELEMENT_INFO[missing[0]].few}</p>` : '<p>다섯 가지 기운이 모두 있는 고른 사주예요.</p>'}
      ${ps.nearTerm ? '<p class="muted small">절기가 바뀌는 날 무렵에 태어나서, 태어난 시각에 따라 월주가 달라질 수 있어요.</p>' : ''}
      <p class="muted small">입춘·절기 기준, 한국 표준시에서 30분 늦춘 시(時)로 계산했어요. 재미로만 봐 주세요.</p>
    </section>`;
}

function compatCard(p) {
  const people = store.getBirthdays().filter((b) => kindOf(b) === 'birthday');
  if (people.length === 0) {
    return `<section class="card"><p class="sec-title">${stk('friends')} 생일 궁합</p>
      <p class="muted">생일을 등록한 사람과 궁합을 볼 수 있어요.</p><a class="btn secondary" href="#/edit">생일 추가</a></section>`;
  }
  return `
    <section class="card">
      <p class="sec-title">${stk('friends')} 생일 궁합</p>
      <select id="compatSel" class="select">
        <option value="">누구와 볼까요?</option>
        ${people.map((b) => `<option value="${esc(b.id)}">${esc(b.name)}${b.relation ? ` (${esc(b.relation)})` : ''}</option>`).join('')}
      </select>
      <div id="compatOut"></div>
    </section>`;
}

function compatResult(me, other) {
  const zA = zodiacOfBirthday(me)?.name;
  const zB = zodiacOfBirthday(other)?.name;
  const aA = animalOf(me)?.name;
  const aB = animalOf(other)?.name;
  const zc = zA && zB ? zodiacCompat(zA, zB) : null;
  const ac = aA && aB ? animalCompat(aA, aB) : null;
  const scores = [zc?.score, ac?.score].filter(Boolean);
  if (!scores.length) return '<p class="muted">두 사람 모두 별자리나 띠를 알아야 볼 수 있어요. (음력 생일은 출생 연도가 필요해요)</p>';
  const score = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  return `
    <div class="compat">
      <p class="compat-score">${score}<small>점</small></p>
      ${zc ? `<p><b>${zA} × ${zB}</b><br>${zc.text}</p>` : ''}
      ${ac ? `<p><b>${aA}띠 × ${aB}띠</b><br>${ac.text}</p>` : ''}
    </div>`;
}

function funScreen() {
  const p = store.getProfile();
  if (!p) {
    return screen({
      eyebrow: '별자리 · 사주 · 운세',
      title: '재미',
      body: empty({ emoji: stk('moon'), title: '내 생일을 먼저 알려 주세요', desc: newYearTarget() ? `${newYearTarget()} 새해 운세, 별자리, 띠, 사주를 알려 드려요.` : '별자리, 띠, 사주, 오늘의 운세를 알려 드려요.', action: '내 생일 등록하기', href: '#/edit?me=1' }),
    });
  }
  const solar = mySolar(p);
  const zodiac = solar ? zodiacOf(solar.month, solar.day).name : null;
  const animal = animalOf(p)?.name;
  const month = solar?.month;
  const all = (title, inner) => `<details class="card all"><summary>${title}</summary>${inner}</details>`;

  return screen({
    eyebrow: '별자리 · 사주 · 운세 · 탄생석',
    title: '재미로 보는 내 생일',
    body: `
      ${yearCard(p)}
      ${fortuneCard(p)}
      <section class="card">
        <p class="sec-title">${stk('moon')} 별자리</p>
        ${zodiac ? zodiacDetail(zodiac, true) : '<p class="muted">음력 생일은 출생 연도를 넣으면 별자리를 알 수 있어요.</p>'}
      </section>
      <section class="card">
        <p class="sec-title">${stk('hat')} 띠</p>
        ${animal ? animalDetail(animal, true) : '<p class="muted">출생 연도를 넣으면 띠를 알 수 있어요.</p>'}
      </section>
      ${
        month
          ? `<section class="card birth">
              <p class="sec-title">${stk('flowers')} ${month}월의 탄생석 · 탄생화</p>
              <div class="birth-row">
                <div class="gem"><span class="gem-dot" style="background:${BIRTHSTONES[month - 1].color}"></span>
                  <b>${BIRTHSTONES[month - 1].name}</b><span class="muted small">${BIRTHSTONES[month - 1].meaning}</span></div>
                <div class="gem"><span class="gem-flower">${stk('flowers')}</span>
                  <b>${BIRTH_FLOWERS[month - 1].name}</b><span class="muted small">${BIRTH_FLOWERS[month - 1].meaning}</span></div>
              </div>
            </section>`
          : ''
      }
      ${sajuCard(p, solar)}
      ${compatCard(p)}
      ${sectionHead('모두 보기')}
      ${all('12별자리', Object.keys(ZODIAC_INFO).map((n) => zodiacDetail(n)).join('<hr>'))}
      ${all('12띠', Object.keys(ANIMAL_INFO).map((n) => animalDetail(n)).join('<hr>'))}
      ${all(
        '월별 탄생석 · 탄생화',
        `<table class="months"><tr><th>월</th><th>탄생석</th><th>탄생화</th></tr>${BIRTHSTONES.map(
          (g, i) => `<tr><td>${i + 1}월</td><td><span class="gem-dot sm" style="background:${g.color}"></span>${g.name}<br><small>${g.meaning}</small></td><td>${BIRTH_FLOWERS[i].name}<br><small>${BIRTH_FLOWERS[i].meaning}</small></td></tr>`,
        ).join('')}</table>`,
      )}
      <p class="muted small center">별자리·띠·사주·운세는 전해 내려오는 해석을 재미로 정리한 거예요.</p>`,
  });
}

function bindFun() {
  const sel = document.getElementById('compatSel');
  if (!sel) return;
  sel.addEventListener('change', () => {
    const other = store.getBirthday(sel.value);
    document.getElementById('compatOut').innerHTML = other ? compatResult(store.getProfile(), other) : '';
  });
}

// ---------- 이동 ----------

const ROUTES = { notify: notifyScreen, '': homeScreen, list: listScreen, fun: funScreen, lounge: loungeScreen, me: meScreen, edit: editScreen, home: friendHomeScreen, restore: restoreScreen };
let depth = 0; // 앱 안에서 이동한 횟수. 0이면 뒤로 갈 곳이 없어 홈으로 간다.

function goBack() {
  if (depth > 0) history.back();
  else location.replace('#/');
}

function render() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [head, arg = ''] = path.split('/');
  const key = head in ROUTES ? head : '';
  const params = new URLSearchParams(query);
  if (arg) params.set('id', decodeURIComponent(arg));
  unmountBoard();
  unmountHome();
  view.innerHTML = ROUTES[key](params);
  document.body.dataset.screen = key || 'home';
  tabbar.hidden = key === 'edit';
  tabbar.querySelectorAll('a').forEach((a) => a.classList.toggle('on', a.dataset.tab === key));
  window.scrollTo(0, 0);
  if (key === '') bindAds();
  if (key === 'edit') bindEdit(params);
  if (key === 'fun') bindFun();
  if (key === 'restore') bindRestore();
  if (key === 'notify') bindNotify();
  const board = document.getElementById('board');
  if (board) { startSync(); mountBoard(board, { appProfile: store.getProfile(), toast }); }
  const mine = document.getElementById('minihome');
  if (mine) { startSync(); mountMyHome(mine, { appProfile: store.getProfile(), toast }); }
  const friend = document.getElementById('friendhome');
  if (friend) mountFriendHome(friend, params.get('id'), { toast, appProfile: store.getProfile() });
}

view.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'share-app') runShare(shareApp);
  else if (action === 'share-me') runShare(() => shareMyBirthday(store.getProfile()));
  else if (action === 'open-year') openYear();
  else if (action === 'share-year') runShare(() => { const y = newYearTarget() || new Date().getFullYear(); return shareYear(yearFortune(store.getProfile(), y)); });
  else if (action === 'back') goBack();
  else if (action === 'install') onInstall();
});

document.getElementById('sheet').addEventListener('click', (ev) => {
  if (ev.target.closest('[data-action="close-sheet"]')) ev.currentTarget.hidden = true;
});

takeSocialReturn();
initSync({
  toast,
  onRestore: () => (location.hash.startsWith('#/restore') ? location.replace('#/') : render()),
  // 불러오는 중 표시를 켜고 끌 때: 홈·라운지만 다시 그린다
  refresh: () => { const k = (location.hash.match(/^#\/([a-z]*)/) || [])[1] || ''; if (k === '' || k === 'lounge' || k === 'me') render(); },
});
window.addEventListener('hashchange', () => {
  depth++;
  render();
});
render();

if ('serviceWorker' in navigator && !window.TOSS_BUILD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
