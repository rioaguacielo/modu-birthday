// 생일 라운지 게시판 저장소
// config.js 에 Firebase 값이 있으면 실제 서버, 없으면 이 기기에만 저장되는 미리보기 모드
const FB_VER = '10.12.2';

/** 같은 생일 방 이름: 양력 5월 5일 → s0505, 음력 12월 1일 → l1201 */
export function roomOf(p) {
  return `${p.calendar === 'lunar' ? 'l' : 's'}${String(p.month).padStart(2, '0')}${String(p.day).padStart(2, '0')}`;
}
export function roomLabel(room) {
  const lunar = room[0] === 'l';
  return `${lunar ? '음력 ' : ''}${Number(room.slice(1, 3))}월 ${Number(room.slice(3, 5))}일`;
}

/* ---------- 미리보기 ---------- */
function makeDemo() {
  const KEY = 'modu.board.demo.v1';
  const now = Date.now();
  const seed = (room) => [
    { id: 'd1', uid: 'u1', nick: '생일요정', text: '생일이 공휴일이랑 겹치면 친구들 다 여행 가서 축하를 못 받아요… 다들 그래요? 😂', createdAt: now - 36e5 * 2, likeCount: 7, commentCount: 1, reportCount: 0 },
    { id: 'd2', uid: 'u2', nick: '케이크러버', text: '같은 날 태어난 사람들 만나니까 신기하다! 다들 생일에 꼭 하는 거 있어요?', createdAt: now - 36e5 * 20, likeCount: 4, commentCount: 0, reportCount: 0 },
  ];
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)) || { me: null, profile: null, posts: [], comments: {}, likes: {}, reports: {}, blocks: {}, seeded: {} }; } catch { db = null; }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
  db.homes ||= {}; db.guest ||= {}; db.wishes ||= {}; db.claims ||= {};
  if (!db.homes.friend1) {
    db.homes.friend1 = { nick: '케이크러버', calendar: 'solar', month: 5, day: 5, intro: '선물보다 축하 한마디가 더 좋아요 🎂' };
    db.wishes.friend1 = [
      { id: 'w1', title: '향 좋은 핸드크림', createdAt: now - 3e8 },
      { id: 'w2', title: '필름 카메라', createdAt: now - 2e8 },
      { id: 'w3', title: '조각 케이크 기프티콘', createdAt: now - 1e8 },
    ];
    db.guest.friend1 = [{ id: 'g1', uid: 'u1', nick: '생일요정', text: '미리 생일 축하해요! 올해는 꼭 같이 케이크 먹어요 🍰', createdAt: now - 5e6 }];
    db.claims.friend1 = { w2: { uid: 'u1' } };
  }
  const authCbs = new Set();
  const authCb = (u) => authCbs.forEach((f) => f(u));
  const watchers = new Set();
  const notify = () => watchers.forEach((f) => f());
  const watch = (f) => { watchers.add(f); f(); return () => watchers.delete(f); };
  const postCbs = new Set();
  const commentCbs = {};
  const emit = () => postCbs.forEach((f) => f());
  const post = (pid) => db.posts.find((p) => p.id === pid);
  return {
    demo: true,
    providers: window.TOSS_BUILD ? ['toss'] : ['kakao', 'naver', 'google'],
    onAuth(cb) { authCbs.add(cb); setTimeout(() => cb(db.me ? { uid: db.me } : null), 0); return () => authCbs.delete(cb); },
    uid() { return db.me; },
    async getPrivate() { return db.private || null; },
    async savePrivate(d) { db.private = d; persist(); },
    async getHome(uid) { return db.homes[uid] || null; },
    async saveHome(h) { db.homes[db.me] = { ...h }; persist(); },
    watchGuestbook(uid, cb) { return watch(() => cb([...(db.guest[uid] || [])].sort((a, b) => b.createdAt - a.createdAt))); },
    async addGuest(uid, text, profile) { (db.guest[uid] ||= []).push({ id: `g${Date.now()}`, uid: db.me, nick: profile.nick, text, createdAt: Date.now() }); persist(); notify(); },
    async deleteGuest(uid, gid) { db.guest[uid] = (db.guest[uid] || []).filter((g) => g.id !== gid); persist(); notify(); },
    watchWishes(uid, cb) { return watch(() => cb([...(db.wishes[uid] || [])])); },
    async addWish(title) { (db.wishes[db.me] ||= []).push({ id: `w${Date.now()}`, title, createdAt: Date.now() }); persist(); notify(); },
    async deleteWish(wid) { db.wishes[db.me] = (db.wishes[db.me] || []).filter((w) => w.id !== wid); persist(); notify(); },
    watchClaims(uid, cb) { return watch(() => cb(Object.entries(db.claims[uid] || {}).map(([id, c]) => ({ id, ...c })))); },
    async claim(uid, wid, on) { db.claims[uid] ||= {}; if (on) db.claims[uid][wid] = { uid: db.me }; else delete db.claims[uid][wid]; persist(); notify(); },
    async login() { db.me = 'me'; persist(); authCb({ uid: 'me' }); },
    async loginCustom() { db.me = 'me'; persist(); authCb({ uid: 'me' }); },
    async logout() { db.me = null; persist(); authCb(null); },
    async getProfile() { return db.profile; },
    async saveProfile(p) { db.profile = p; persist(); },
    async isAdmin() { return false; },
    async loadBlocks() { return new Set(Object.keys(db.blocks)); },
    async block(other) { db.blocks[other] = 1; persist(); },
    watchPosts(room, cb) {
      if (!db.seeded[room]) { db.posts.push(...seed(room).map((p) => ({ ...p, room, id: `${p.id}-${room}` }))); db.comments[`d1-${room}`] = [{ id: 'c1', uid: 'u2', nick: '케이크러버', text: '맞아요ㅋㅋ 저도 늘 연휴라 생일 파티는 미리 해요', createdAt: now - 36e5 }]; db.seeded[room] = 1; persist(); }
      const f = () => cb(db.posts.filter((p) => p.room === room).sort((a, b) => b.createdAt - a.createdAt));
      postCbs.add(f); f();
      return () => postCbs.delete(f);
    },
    async addPost(text, profile) {
      db.posts.push({ id: `p${Date.now()}`, uid: db.me, nick: profile.nick, room: profile.room, text, createdAt: Date.now(), likeCount: 0, commentCount: 0, reportCount: 0 });
      persist(); emit();
    },
    async deletePost(pid) { db.posts = db.posts.filter((p) => p.id !== pid); persist(); emit(); },
    async isLiked(pid) { return !!db.likes[pid]; },
    async setLike(pid, on) { if (!!db.likes[pid] === on) return; db.likes[pid] = on ? 1 : 0; post(pid).likeCount += on ? 1 : -1; persist(); emit(); },
    watchComments(pid, cb) {
      const f = () => cb([...(db.comments[pid] || [])]);
      commentCbs[pid] = f; f();
      return () => delete commentCbs[pid];
    },
    async addComment(pid, text, profile) {
      (db.comments[pid] = db.comments[pid] || []).push({ id: `c${Date.now()}`, uid: db.me, nick: profile.nick, text, createdAt: Date.now() });
      post(pid).commentCount++; persist(); commentCbs[pid]?.(); emit();
    },
    async deleteComment(pid, cid) {
      db.comments[pid] = (db.comments[pid] || []).filter((c) => c.id !== cid);
      post(pid).commentCount--; persist(); commentCbs[pid]?.(); emit();
    },
    async report(pid) { if (db.reports[pid]) throw new Error('already'); db.reports[pid] = 1; post(pid).reportCount++; persist(); emit(); },
  };
}

/* ---------- Firebase ---------- */
// 글은 bd_rooms/{방}/posts 아래에 저장 → 따로 색인을 만들 필요가 없다
async function makeFirebase(cfg) {
  let initializeApp, A, F;
  if (window.FIREBASE_BUNDLE) {
    // 토스 미니앱: 앱 안에 묶어 둔 Firebase
    const m = await import(window.FIREBASE_BUNDLE);
    ({ initializeApp } = m.appMod);
    A = m.A;
    F = m.F;
  } else {
    const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
    [{ initializeApp }, A, F] = await Promise.all([
      import(base + 'firebase-app.js'),
      import(base + 'firebase-auth.js'),
      import(base + 'firebase-firestore.js'),
    ]);
  }
  const app = initializeApp(cfg);
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);
  const { doc, collection, getDoc, getDocs, setDoc, addDoc, deleteDoc, query, orderBy, limit, onSnapshot, serverTimestamp, writeBatch, increment } = F;
  const me = () => auth.currentUser?.uid;
  const ms = (ts) => (ts?.toMillis ? ts.toMillis() : Date.now());
  const liked = new Map();
  let room = null; // 지금 보고 있는 방
  const posts = () => collection(db, 'bd_rooms', room, 'posts');
  const postRef = (pid) => doc(db, 'bd_rooms', room, 'posts', pid);
  const rows = (s) => s.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: ms(d.data().createdAt) }));
  return {
    demo: false,
    // 토스 미니앱은 토스 로그인만 쓸 수 있어요
    providers: window.TOSS_BUILD ? ['toss'] : window.SOCIAL_AUTH_URL ? ['kakao', 'naver', 'google'] : ['google'],
    onAuth(cb) { return A.onAuthStateChanged(auth, cb); },
    uid: me,
    async getPrivate() { const s = await getDoc(doc(db, 'bd_private', me())); return s.exists() ? s.data() : null; },
    async savePrivate(d) {
      await setDoc(doc(db, 'bd_private', me()), { profile: d.profile || null, birthdays: d.birthdays || [], ...(d.notify ? { notify: d.notify } : {}), updatedAt: serverTimestamp() }, { merge: true });
    },
    async getHome(uid) { const s = await getDoc(doc(db, 'bd_homes', uid)); return s.exists() ? s.data() : null; },
    async saveHome(h) {
      await setDoc(doc(db, 'bd_homes', me()), { nick: h.nick, calendar: h.calendar, month: h.month, day: h.day, intro: h.intro || '', updatedAt: serverTimestamp() });
    },
    watchGuestbook(uid, cb, onErr) {
      return onSnapshot(query(collection(db, 'bd_homes', uid, 'guestbook'), orderBy('createdAt', 'desc'), limit(100)), (s) => cb(rows(s)), onErr);
    },
    async addGuest(uid, text, profile) {
      await addDoc(collection(db, 'bd_homes', uid, 'guestbook'), { uid: me(), nick: profile.nick, text, createdAt: serverTimestamp() });
    },
    async deleteGuest(uid, gid) { await deleteDoc(doc(db, 'bd_homes', uid, 'guestbook', gid)); },
    watchWishes(uid, cb, onErr) {
      return onSnapshot(query(collection(db, 'bd_homes', uid, 'wishes'), orderBy('createdAt', 'asc'), limit(30)), (s) => cb(rows(s)), onErr);
    },
    async addWish(title) { await addDoc(collection(db, 'bd_homes', me(), 'wishes'), { title, createdAt: serverTimestamp() }); },
    async deleteWish(wid) { await deleteDoc(doc(db, 'bd_homes', me(), 'wishes', wid)); },
    watchClaims(uid, cb, onErr) { return onSnapshot(collection(db, 'bd_homes', uid, 'claims'), (s) => cb(rows(s)), onErr); },
    async claim(uid, wid, on) {
      const ref = doc(db, 'bd_homes', uid, 'claims', wid);
      if (on) await setDoc(ref, { uid: me(), createdAt: serverTimestamp() }); else await deleteDoc(ref);
    },
    async login() { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); },
    async loginCustom(token) { await A.signInWithCustomToken(auth, token); },
    async logout() { liked.clear(); await A.signOut(auth); },
    async getProfile() { const s = await getDoc(doc(db, 'bd_users', me())); return s.exists() ? s.data() : null; },
    async saveProfile(p) {
      const ref = doc(db, 'bd_users', me());
      const s = await getDoc(ref);
      const data = { nick: p.nick, createdAt: s.exists() ? s.data().createdAt : serverTimestamp(), updatedAt: serverTimestamp() };
      if (p.room) data.room = p.room;
      await setDoc(ref, data);
    },
    async isAdmin() { try { return (await getDoc(doc(db, 'admins', me()))).exists(); } catch { return false; } },
    async loadBlocks() { const s = await getDocs(collection(db, 'bd_users', me(), 'blocks')); return new Set(s.docs.map((d) => d.id)); },
    async block(other) { await setDoc(doc(db, 'bd_users', me(), 'blocks', other), { at: serverTimestamp() }); },
    watchPosts(r, cb, onErr) {
      room = r;
      return onSnapshot(query(posts(), orderBy('createdAt', 'desc'), limit(100)), (s) => cb(rows(s)), onErr);
    },
    async addPost(text, profile) {
      await addDoc(posts(), { uid: me(), nick: profile.nick, text, createdAt: serverTimestamp(), likeCount: 0, commentCount: 0, reportCount: 0 });
    },
    async deletePost(pid) { await deleteDoc(postRef(pid)); },
    async isLiked(pid) {
      if (!me()) return false;
      if (liked.has(pid)) return liked.get(pid);
      const v = (await getDoc(doc(postRef(pid), 'likes', me()))).exists();
      liked.set(pid, v);
      return v;
    },
    async setLike(pid, on) {
      const b = writeBatch(db);
      const ref = doc(postRef(pid), 'likes', me());
      if (on) b.set(ref, { uid: me(), at: serverTimestamp() }); else b.delete(ref);
      b.update(postRef(pid), { likeCount: increment(on ? 1 : -1) });
      // 목록이 저장 완료보다 먼저 다시 그려지므로 내 공감 상태를 먼저 바꿔 둬요
      const prev = liked.get(pid);
      liked.set(pid, on);
      try { await b.commit(); } catch (e) { if (prev === undefined) liked.delete(pid); else liked.set(pid, prev); throw e; }
    },
    watchComments(pid, cb) {
      const q = query(collection(postRef(pid), 'comments'), orderBy('createdAt', 'asc'), limit(200));
      return onSnapshot(q, (s) => cb(rows(s)));
    },
    async addComment(pid, text, profile) {
      const b = writeBatch(db);
      b.set(doc(collection(postRef(pid), 'comments')), { uid: me(), nick: profile.nick, text, createdAt: serverTimestamp() });
      b.update(postRef(pid), { commentCount: increment(1) });
      await b.commit();
    },
    async deleteComment(pid, cid) {
      const b = writeBatch(db);
      b.delete(doc(postRef(pid), 'comments', cid));
      b.update(postRef(pid), { commentCount: increment(-1) });
      await b.commit();
    },
    async report(pid, reason) {
      const b = writeBatch(db);
      b.set(doc(postRef(pid), 'reports', me()), { uid: me(), reason, createdAt: serverTimestamp() });
      b.update(postRef(pid), { reportCount: increment(1) });
      await b.commit();
    },
  };
}

let apiPromise = null;
/** 저장소를 한 번만 만든다 */
export function getApi() {
  if (!apiPromise) {
    const cfg = new URLSearchParams(location.search).has('demo') ? null : window.FIREBASE_CONFIG;
    apiPromise = cfg ? makeFirebase(cfg) : Promise.resolve(makeDemo());
  }
  return apiPromise;
}
