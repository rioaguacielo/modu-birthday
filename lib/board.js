// 생일 라운지 게시판 화면: 같은 생일끼리 글쓰기 · 맞아맞아 · 댓글 · 신고
import { getApi, roomOf } from './board-api.js';

const COOLDOWN_MS = 30_000;
const REPORT_HIDE = 3;
const PROMPTS = [
  '생일이 공휴일·방학이랑 겹쳐요',
  '생일마다 꼭 하는 나만의 의식',
  '같은 생일 연예인 자랑',
  '생일 케이크는 무조건 이거',
  '생일 때 들었던 최고의 말',
];
const REASONS = ['욕설·비방', '광고·스팸', '개인정보 노출', '음란·불쾌한 내용', '기타'];
const STATE_KEY = 'bd_state';
const PENDING_KEY = 'bd_pending';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let S = null;

/** 카카오·네이버 로그인에서 돌아왔으면(#ct=…) 값을 챙겨 두고 라운지로 보낸다. app.js 가 맨 처음 부른다. */
export function takeSocialReturn() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has('ct') && !h.has('error')) return;
  sessionStorage.setItem(PENDING_KEY, JSON.stringify({ ct: h.get('ct'), state: h.get('state'), error: h.get('error') }));
  history.replaceState(null, '', location.pathname + location.search + '#/lounge');
}

export function unmountBoard() {
  if (!S) return;
  S.alive = false;
  S.unsubs.forEach((f) => f && f());
  Object.values(S.commentUnsubs).forEach((f) => f && f());
  S = null;
}

/**
 * @param {HTMLElement} root
 * @param {{ appProfile: object, toast: (m: string) => void }} ctx
 */
export async function mountBoard(root, ctx) {
  unmountBoard();
  const s = (S = {
    alive: true, root, toast: ctx.toast, room: roomOf(ctx.appProfile),
    api: null, user: undefined, profile: null, admin: false, blocks: new Set(),
    posts: null, error: false, open: new Set(), reveal: new Set(), comments: {}, commentUnsubs: {},
    liked: new Map(), lastPostAt: 0, draft: '', unsubs: [],
  });
  root.innerHTML = `<div data-part="me"></div><div data-part="compose"></div><div data-part="feed"><div class="card empty"><p class="muted">불러오는 중…</p></div></div>`;
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('keydown', onKey);
  s.unsubs.push(() => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('input', onInput);
    root.removeEventListener('keydown', onKey);
  });

  try {
    s.api = await getApi();
  } catch (e) {
    console.error(e);
    root.querySelector('[data-part="feed"]').innerHTML = errorCard();
    return;
  }
  if (!s.alive) return;
  await handleSocialReturn(s);
  if (!s.alive) return;

  s.api.onAuth(async (user) => {
    if (S !== s) return;
    s.user = user;
    s.profile = null; s.admin = false; s.blocks = new Set(); s.liked.clear();
    if (user) {
      try {
        const [p, admin, blocks] = await Promise.all([s.api.getProfile(), s.api.isAdmin(), s.api.loadBlocks()]);
        s.profile = p; s.admin = admin; s.blocks = blocks;
        // 내 생일을 바꿨으면 방도 따라 옮긴다
        if (p && p.room !== s.room) {
          s.profile = { ...p, room: s.room };
          await s.api.saveProfile(s.profile);
        }
      } catch (e) { console.error(e); }
      if (S !== s) return;
      if (!s.profile) openNickSheet();
    }
    renderMe(); renderCompose(); renderFeed();
  });

  const off = s.api.watchPosts(
    s.room,
    (posts) => { if (S !== s) return; s.posts = posts; s.error = false; renderFeed(); },
    (e) => { console.error(e); if (S !== s) return; s.error = true; renderFeed(); },
  );
  s.unsubs.push(off);
}

/* ---------- 로그인 ---------- */
async function handleSocialReturn(s) {
  const raw = sessionStorage.getItem(PENDING_KEY);
  if (!raw) return;
  sessionStorage.removeItem(PENDING_KEY);
  const expected = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(STATE_KEY);
  let h;
  try { h = JSON.parse(raw); } catch { return; }
  if (h.error) { if (h.error !== 'cancelled') s.toast('로그인하지 못했어요. 다시 해 주세요'); return; }
  if (!expected || h.state !== expected) { s.toast('로그인 확인에 실패했어요. 다시 해 주세요'); return; }
  try { await s.api.loginCustom(h.ct); } catch (e) { console.error(e); s.toast('로그인하지 못했어요. 다시 해 주세요'); }
}

async function login(provider) {
  const s = S;
  if (s.api.demo) return s.api.login();
  if (provider === 'google') {
    try { await s.api.login(); } catch (e) {
      console.error(e);
      if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') return;
      s.toast('로그인하지 못했어요. 팝업 차단을 확인하거나 카카오·네이버로 해 주세요');
    }
    return;
  }
  const arr = new Uint8Array(18);
  crypto.getRandomValues(arr);
  // modu_ 로 시작하면 로그인 서버가 이 앱으로 돌려보낸다
  const st = 'modu_' + btoa(String.fromCharCode(...arr)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  sessionStorage.setItem(STATE_KEY, st);
  location.href = `${window.SOCIAL_AUTH_URL.replace(/\/$/, '')}/${provider}/start?state=${st}`;
}

function needLogin() {
  const s = S;
  if (s.user && s.profile) return false;
  if (s.user) { openNickSheet(); return true; }
  s.toast('로그인하면 함께할 수 있어요');
  s.root.querySelector('.b-login')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  return true;
}

/* ---------- 그리기 ---------- */
function part(name) { return S.root.querySelector(`[data-part="${name}"]`); }

function av(nick) {
  return `<span class="avatar b-av">${esc(String(nick || '?').charAt(0))}</span>`;
}

function ago(t) {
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

function renderMe() {
  const s = S;
  const el = part('me');
  if (!s.user || !s.profile) { el.innerHTML = ''; return; }
  el.innerHTML = `
    <div class="b-me">
      ${av(s.profile.nick)}
      <span class="flex"><b>${esc(s.profile.nick)}</b><span class="muted small">${s.api.demo ? '미리보기 모드' : '로그인 중'}</span></span>
      <button class="b-link" data-b="nick">닉네임 바꾸기</button>
      <button class="b-link" data-b="logout">로그아웃</button>
    </div>`;
}

function renderCompose() {
  const s = S;
  const el = part('compose');
  if (s.user === undefined) { el.innerHTML = ''; return; }
  if (!s.user) {
    const btn = { kakao: ['b-kakao', '카카오로 시작하기'], naver: ['b-naver', '네이버로 시작하기'], google: ['b-google', '구글로 시작하기'] };
    el.innerHTML = `
      <div class="card b-login">
        <p class="b-login-t">같은 날 태어난 사람들과 수다 떨기</p>
        <p class="muted small">로그인하면 글을 쓰고 “맞아맞아”와 댓글을 남길 수 있어요.</p>
        <div class="b-login-btns">${s.api.providers
          .map((p) => `<button class="b-sns ${btn[p][0]}" data-b="login" data-p="${p}">${btn[p][1]}</button>`)
          .join('')}</div>
        ${s.api.demo ? '<p class="muted small">미리보기 모드예요. 이 기기에만 저장돼요.</p>' : ''}
      </div>`;
    return;
  }
  if (!s.profile) {
    el.innerHTML = `<div class="card b-login"><p class="b-login-t">라운지에서 쓸 닉네임을 정해 주세요</p><button class="btn" data-b="nick">닉네임 정하기</button></div>`;
    return;
  }
  el.innerHTML = `
    <div class="card b-compose">
      <textarea data-b="draft" maxlength="500" rows="3" placeholder="${esc(s.profile.nick)}님, 같은 생일끼리만 아는 이야기를 들려주세요">${esc(s.draft)}</textarea>
      <div class="b-prompts">${PROMPTS.map((p) => `<button class="chip" data-b="prompt">${esc(p)}</button>`).join('')}</div>
      <div class="b-compose-foot"><span class="muted small" data-b="count">${s.draft.length}/500</span><button class="b-post" data-b="post">올리기</button></div>
    </div>`;
}

function errorCard() {
  return `<div class="card empty"><p class="empty-title">라운지를 불러오지 못했어요</p><p class="muted">잠시 뒤 다시 열어 주세요.</p></div>`;
}

function visiblePosts() {
  return (S.posts || []).filter((p) => !S.blocks.has(p.uid));
}

function renderFeed() {
  const s = S;
  const el = part('feed');
  if (s.error) { el.innerHTML = errorCard(); return; }
  if (!s.posts) return;
  // 쓰던 댓글 지키기
  const drafts = {};
  el.querySelectorAll('[data-b="cdraft"]').forEach((i) => { drafts[i.dataset.pid] = i.value; });
  const focused = document.activeElement?.dataset?.b === 'cdraft' ? document.activeElement.dataset.pid : null;

  const posts = visiblePosts();
  el.innerHTML = posts.length
    ? `<div class="b-feed">${posts.map(postCard).join('')}</div>`
    : `<div class="card empty"><p class="empty-title">첫 이야기를 남겨 주세요</p><p class="muted">같은 날 태어난 사람들이 “맞아맞아” 해 줄 거예요.</p></div>`;

  el.querySelectorAll('[data-b="cdraft"]').forEach((i) => {
    if (drafts[i.dataset.pid]) i.value = drafts[i.dataset.pid];
    if (i.dataset.pid === focused) i.focus();
  });
  if (s.user) {
    posts.forEach((p) => {
      if (s.liked.has(p.id)) return;
      s.api.isLiked(p.id).then((v) => { if (S !== s) return; s.liked.set(p.id, v); paintLike(p.id); }).catch(() => {});
    });
  }
}

function paintLike(pid) {
  const b = S.root.querySelector(`.bpost[data-pid="${pid}"] .b-like`);
  if (b) b.classList.toggle('on', !!S.liked.get(pid));
}

function postCard(p) {
  const s = S;
  if (p.reportCount >= REPORT_HIDE && !s.reveal.has(p.id)) {
    return `<article class="card bpost b-hidden" data-pid="${p.id}"><span class="muted small">${
      s.admin ? `신고 ${p.reportCount}건으로 가려진 글이에요` : '신고가 많아 가려진 글이에요'
    }</span><button class="b-link" data-b="reveal">보기</button></article>`;
  }
  const mine = s.user && p.uid === s.user.uid;
  const open = s.open.has(p.id);
  return `
    <article class="card bpost" data-pid="${p.id}">
      <header class="bp-head">
        ${av(p.nick)}
        <span class="bp-nick">${esc(p.nick)}</span>${mine ? '<span class="bp-me">나</span>' : ''}
        <span class="bp-time">${ago(p.createdAt)}</span>
        <button class="bp-more" data-b="more" aria-label="더 보기">⋯</button>
      </header>
      ${s.admin && p.reportCount > 0 ? `<p class="bp-flag">신고 ${p.reportCount}건</p>` : ''}
      <p class="bp-text">${esc(p.text)}</p>
      <div class="bp-act">
        <button class="b-like${s.liked.get(p.id) ? ' on' : ''}" data-b="like">👏 맞아맞아 <b>${p.likeCount || 0}</b></button>
        <button class="b-cm${open ? ' on' : ''}" data-b="cm">💬 댓글 <b>${p.commentCount || 0}</b></button>
      </div>
      ${open ? commentBox(p) : ''}
    </article>`;
}

function commentBox(p) {
  const s = S;
  const list = (s.comments[p.id] || []).filter((c) => !s.blocks.has(c.uid));
  const items = list
    .map((c) => {
      const canDel = (s.user && c.uid === s.user.uid) || s.admin;
      return `<li class="bc"><b>${esc(c.nick)}</b> <span>${esc(c.text)}</span> <span class="bp-time">${ago(c.createdAt)}</span>${
        canDel ? ` <button class="b-link" data-b="cdel" data-cid="${c.id}">지우기</button>` : ''
      }</li>`;
    })
    .join('');
  const form =
    s.user && s.profile
      ? `<div class="bc-form"><input data-b="cdraft" data-pid="${p.id}" maxlength="300" placeholder="댓글 달기"><button class="b-post sm" data-b="csend">등록</button></div>`
      : `<button class="b-link" data-b="needlogin">로그인하고 댓글 달기</button>`;
  return `<div class="bc-box">${items ? `<ul class="bc-list">${items}</ul>` : ''}${form}</div>`;
}

/* ---------- 시트(아래에서 올라오는 창) ---------- */
function openSheet(html, onClick) {
  const el = document.getElementById('sheet');
  el.innerHTML = `<div class="sheet-bg" data-action="close-sheet"></div><div class="sheet" role="dialog"><span class="tape-top"></span>${html}</div>`;
  el.hidden = false;
  el.onclick = (ev) => {
    const b = ev.target.closest('[data-s]');
    if (b) onClick(b, el);
  };
  return el;
}
function closeSheet() {
  const el = document.getElementById('sheet');
  el.hidden = true;
  el.onclick = null;
}

function openNickSheet() {
  const s = S;
  const cur = s.profile?.nick || '';
  const el = openSheet(
    `<p class="sheet-title">라운지 닉네임</p>
     <p>같은 생일 친구들에게 보일 이름이에요. 2~12자로 정해 주세요.</p>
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
      try {
        await s.api.saveProfile({ nick, room: s.room });
        if (S !== s) return;
        s.profile = { nick, room: s.room };
        closeSheet();
        s.toast(cur ? '닉네임을 바꿨어요' : `${nick}님, 반가워요!`);
        renderMe(); renderCompose(); renderFeed();
      } catch (e) {
        console.error(e);
        err.textContent = '저장하지 못했어요. 다시 해 주세요.';
        b.disabled = false;
      }
    },
  );
  setTimeout(() => el.querySelector('#bdNick')?.focus(), 50);
}

function openMore(p) {
  const s = S;
  const mine = s.user && p.uid === s.user.uid;
  const rows = [];
  if (!mine) rows.push(['report', '신고하기'], ['block', '이 사람 글 안 보기']);
  if (mine || s.admin) rows.push(['delete', '글 지우기']);
  openSheet(
    `<p class="sheet-title">이 글을</p>${rows
      .map(([k, l]) => `<button class="btn ${k === 'delete' ? 'danger' : 'secondary'}" data-s="${k}">${l}</button>`)
      .join('')}<button class="btn secondary" data-action="close-sheet">닫기</button>`,
    async (b) => {
      const k = b.dataset.s;
      if (k === 'report') return openReport(p);
      closeSheet();
      if (k === 'block') {
        if (needLogin()) return;
        try { await s.api.block(p.uid); s.blocks.add(p.uid); renderFeed(); s.toast('이제 이 사람 글은 안 보여요'); } catch (e) { console.error(e); s.toast('처리하지 못했어요'); }
      }
      if (k === 'delete') {
        try { await s.api.deletePost(p.id); s.toast('글을 지웠어요'); } catch (e) { console.error(e); s.toast('지우지 못했어요'); }
      }
    },
  );
}

function openReport(p) {
  const s = S;
  if (needLogin()) { closeSheet(); return; }
  openSheet(
    `<p class="sheet-title">신고 이유</p>${REASONS.map((r) => `<button class="btn secondary" data-s="r" data-r="${r}">${r}</button>`).join('')}
     <button class="btn danger" data-action="close-sheet">취소</button>`,
    async (b) => {
      closeSheet();
      try { await s.api.report(p.id, b.dataset.r); s.toast('신고했어요. 확인해 볼게요'); } catch (e) { console.error(e); s.toast('이미 신고한 글이에요'); }
    },
  );
}

/* ---------- 동작 ---------- */
function onInput(ev) {
  if (ev.target.dataset.b !== 'draft') return;
  S.draft = ev.target.value;
  const c = part('compose').querySelector('[data-b="count"]');
  if (c) c.textContent = `${S.draft.length}/500`;
}

function onKey(ev) {
  if (ev.key !== 'Enter' || ev.isComposing || ev.target.dataset.b !== 'cdraft') return;
  ev.preventDefault();
  ev.target.closest('.bc-form').querySelector('[data-b="csend"]').click();
}

async function onClick(ev) {
  const s = S;
  if (!s) return;
  const b = ev.target.closest('[data-b]');
  if (!b) return;
  const k = b.dataset.b;
  const card = b.closest('.bpost');
  const post = card && (s.posts || []).find((x) => x.id === card.dataset.pid);

  if (k === 'login') return login(b.dataset.p);
  if (k === 'logout') { await s.api.logout(); s.toast('로그아웃했어요'); return; }
  if (k === 'nick') return openNickSheet();
  if (k === 'needlogin') return needLogin();
  if (k === 'prompt') {
    const ta = part('compose').querySelector('textarea');
    s.draft = `${b.textContent} — `;
    ta.value = s.draft;
    ta.focus();
    onInput({ target: ta });
    return;
  }
  if (k === 'post') return submitPost(b);
  if (!post) return;
  if (k === 'reveal') { s.reveal.add(post.id); renderFeed(); return; }
  if (k === 'more') return openMore(post);
  if (k === 'like') {
    if (needLogin()) return;
    const on = !s.liked.get(post.id);
    s.liked.set(post.id, on);
    b.classList.toggle('on', on);
    b.querySelector('b').textContent = Math.max(0, (post.likeCount || 0) + (on ? 1 : -1));
    if (on) b.classList.add('pop'), setTimeout(() => b.classList.remove('pop'), 400);
    try { await s.api.setLike(post.id, on); } catch (e) {
      console.error(e);
      s.liked.set(post.id, !on);
      renderFeed();
      s.toast('잠시 뒤 다시 눌러 주세요');
    }
    return;
  }
  if (k === 'cm') {
    if (s.open.has(post.id)) {
      s.open.delete(post.id);
      s.commentUnsubs[post.id]?.();
      delete s.commentUnsubs[post.id];
    } else {
      s.open.add(post.id);
      s.commentUnsubs[post.id] = s.api.watchComments(post.id, (items) => {
        if (S !== s) return;
        s.comments[post.id] = items;
        renderFeed();
      });
    }
    renderFeed();
    return;
  }
  if (k === 'csend') {
    if (needLogin()) return;
    const input = card.querySelector('[data-b="cdraft"]');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    try { await s.api.addComment(post.id, text, s.profile); } catch (e) {
      console.error(e);
      const again = S?.root.querySelector(`[data-b="cdraft"][data-pid="${post.id}"]`);
      if (again) again.value = text;
      s.toast('댓글을 달지 못했어요');
    }
    return;
  }
  if (k === 'cdel') {
    try { await s.api.deleteComment(post.id, b.dataset.cid); } catch (e) { console.error(e); s.toast('지우지 못했어요'); }
  }
}

async function submitPost(b) {
  const s = S;
  if (needLogin()) return;
  const text = s.draft.trim();
  if (!text) { s.toast('내용을 써 주세요'); return; }
  const wait = s.lastPostAt + COOLDOWN_MS - Date.now();
  if (wait > 0) { s.toast(`${Math.ceil(wait / 1000)}초 뒤에 다시 올릴 수 있어요`); return; }
  b.disabled = true;
  try {
    await s.api.addPost(text, s.profile);
    s.lastPostAt = Date.now();
    s.draft = '';
    renderCompose();
    s.toast('올렸어요!');
  } catch (e) {
    console.error(e);
    s.toast('올리지 못했어요. 다시 해 주세요');
    b.disabled = false;
  }
}
