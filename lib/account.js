// 로그인·닉네임·아래 창(시트): 라운지와 미니홈이 같이 쓴다
import { getApi } from './board-api.js';

const STATE_KEY = 'bd_state';
const PENDING_KEY = 'bd_pending';
const RETURN_KEY = 'bd_return';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function ago(t) {
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}일 전`;
  const x = new Date(t);
  return `${x.getMonth() + 1}월 ${x.getDate()}일`;
}

export const av = (nick) => `<span class="avatar b-av">${esc(String(nick || '?').charAt(0))}</span>`;

/** 카카오·네이버 로그인에서 돌아왔으면(#ct=…) 값을 챙겨 두고 원래 화면으로 보낸다. app.js 가 맨 처음 부른다. */
export function takeSocialReturn() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has('ct') && !h.has('error')) return;
  sessionStorage.setItem(PENDING_KEY, JSON.stringify({ ct: h.get('ct'), state: h.get('state'), error: h.get('error') }));
  const back = sessionStorage.getItem(RETURN_KEY) || '#/lounge';
  sessionStorage.removeItem(RETURN_KEY);
  history.replaceState(null, '', location.pathname + location.search + (back.startsWith('#/') ? back : '#/lounge'));
}

let ready = null;
/** 저장소를 준비하고, 소셜 로그인에서 돌아온 경우 로그인까지 마친다(한 번만). */
export function api(toast) {
  if (!ready) {
    ready = getApi().then(async (a) => {
      await finishSocial(a, toast);
      return a;
    });
  }
  return ready;
}

async function finishSocial(a, toast) {
  const raw = sessionStorage.getItem(PENDING_KEY);
  if (!raw) return;
  sessionStorage.removeItem(PENDING_KEY);
  const expected = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(STATE_KEY);
  let h;
  try { h = JSON.parse(raw); } catch { return; }
  if (h.error) { if (h.error !== 'cancelled') toast('로그인하지 못했어요. 다시 해 주세요'); return; }
  if (!expected || h.state !== expected) { toast('로그인 확인에 실패했어요. 다시 해 주세요'); return; }
  try { await a.loginCustom(h.ct); } catch (e) { console.error(e); toast('로그인하지 못했어요. 다시 해 주세요'); }
}

export async function login(a, provider, toast) {
  if (a.demo) return a.login();
  if (provider === 'toss') return loginToss(a, toast);
  if (provider === 'google') {
    try { await a.login(); } catch (e) {
      console.error(e);
      if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') return;
      toast('로그인하지 못했어요. 팝업 차단을 확인하거나 카카오·네이버로 해 주세요');
    }
    return;
  }
  const arr = new Uint8Array(18);
  crypto.getRandomValues(arr);
  // modu_ 로 시작하면 로그인 서버가 이 앱으로 돌려보낸다
  const st = 'modu_' + btoa(String.fromCharCode(...arr)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  sessionStorage.setItem(STATE_KEY, st);
  sessionStorage.setItem(RETURN_KEY, location.hash || '#/');
  location.href = `${window.SOCIAL_AUTH_URL.replace(/\/$/, '')}/${provider}/start?state=${st}`;
}

/** 토스 로그인: 토스 앱에서 인가 코드를 받아 로그인 서버에서 Firebase 로그인 토큰으로 바꾼다 */
async function loginToss(a, toast) {
  const T = window.TOSS;
  if (!T || !T.inToss) { toast('토스 앱에서 열어 주세요'); return; }
  let res;
  try { res = await T.login(); } catch (e) { console.error(e); return; } // 사용자가 닫으면 조용히 끝낸다
  try {
    const r = await fetch(`${window.SOCIAL_AUTH_URL.replace(/\/$/, '')}/toss/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authorizationCode: res.authorizationCode, referrer: res.referrer, app: 'modu-birthday' }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.token) throw new Error(j.error || 'login_failed');
    await a.loginCustom(j.token);
  } catch (e) {
    console.error(e);
    toast('로그인하지 못했어요. 잠시 뒤 다시 해 주세요');
  }
}

/** 로그인 카드. 버튼은 data-b="login" data-p="kakao|naver|google|toss" */
export function loginCard(a, title, desc) {
  const btn = { kakao: ['b-kakao', '카카오로 시작하기'], naver: ['b-naver', '네이버로 시작하기'], google: ['b-google', '구글로 시작하기'], toss: ['b-toss', '토스로 로그인하기'] };
  return `
    <div class="card b-login">
      <p class="b-login-t">${title}</p>
      <p class="muted small">${desc}</p>
      <div class="b-login-btns">${a.providers
        .map((p) => `<button class="b-sns ${btn[p][0]}" data-b="login" data-p="${p}">${btn[p][1]}</button>`)
        .join('')}</div>
      ${a.demo ? '<p class="muted small">미리보기 모드예요. 이 기기에만 저장돼요.</p>' : ''}
    </div>`;
}

/* ---------- 아래에서 올라오는 창 ---------- */
export function openSheet(html, onClick) {
  const el = document.getElementById('sheet');
  el.innerHTML = `<div class="sheet-bg" data-action="close-sheet"></div><div class="sheet" role="dialog"><span class="tape-top"></span>${html}</div>`;
  el.hidden = false;
  el.onclick = (ev) => {
    const b = ev.target.closest('[data-s]');
    if (b) onClick(b, el);
  };
  return el;
}
export function closeSheet() {
  const el = document.getElementById('sheet');
  el.hidden = true;
  el.onclick = null;
}

/**
 * 닉네임 정하기 창
 * @param {{ a: object, current?: object|null, room?: string|null, toast: Function, onSaved: (p: object) => void }} o
 */
export function openNickSheet({ a, current, room, toast, onSaved }) {
  const cur = current?.nick || '';
  const el = openSheet(
    `<p class="sheet-title">내 닉네임</p>
     <p>라운지와 미니홈 방명록에 보일 이름이에요. 2~12자로 정해 주세요.</p>
     <input id="bdNick" maxlength="12" value="${esc(cur)}" placeholder="예) 오월의케이크">
     <p class="error" id="bdNickErr"></p>
     <button class="btn" data-s="save">저장</button>
     <button class="btn secondary" data-action="close-sheet">나중에</button>`,
    async (b) => {
      if (b.dataset.s !== 'save') return;
      const nick = document.getElementById('bdNick').value.trim().replace(/\s+/g, ' ');
      const err = document.getElementById('bdNickErr');
      if (nick.length < 2 || nick.length > 12) { err.textContent = '닉네임은 2~12자로 써 주세요.'; return; }
      b.disabled = true;
      const p = { nick };
      const r = room || current?.room;
      if (r) p.room = r;
      try {
        await a.saveProfile(p);
        closeSheet();
        toast(cur ? '닉네임을 바꿨어요' : `${nick}님, 반가워요!`);
        onSaved(p);
      } catch (e) {
        console.error(e);
        err.textContent = '저장하지 못했어요. 다시 해 주세요.';
        b.disabled = false;
      }
    },
  );
  setTimeout(() => el.querySelector('#bdNick')?.focus(), 50);
}
