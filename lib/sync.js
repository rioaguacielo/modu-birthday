// 내 생일·생일 목록을 로그인한 계정에 백업하고, 다른 브라우저나 새 기기에서 불러온다.
// 아이폰은 Safari, 홈 화면 앱, 카톡·스레드 안 브라우저가 저장 공간을 따로 써서 생일이 사라진 것처럼 보일 수 있다.
import * as store from './store.js';
import { api } from './account.js';
import * as notify from './notify.js';

const FLAG = 'modu.cloud.v1'; // 한 번이라도 로그인했으면 다음부터 자동으로 백업을 켠다
let started = false;
let a = null;
let uid = null;
let timer = null;
let ctx = { toast: () => {}, onRestore: () => {}, refresh: () => {} };
let loading = false; // 로그인은 돼 있고 서버에서 내 생일을 불러오는 중

/** 로그인돼 있는데 아직 내 생일을 못 불러왔으면 true (화면에서 "불러오는 중"으로 보여 준다) */
export const isLoading = () => loading;

// 이 브라우저에 Firebase 로그인 기록이 남아 있는지 (SDK를 받지 않고 바로 확인)
// MBTI 광장과 같은 Firebase·같은 주소(omnicanvas.kr)를 써서, 한쪽에서 로그인하면 다른 쪽도 로그인된 상태가 된다
function hasSavedLogin() {
  return new Promise((ok) => {
    try {
      const req = indexedDB.open('firebaseLocalStorageDb');
      req.onupgradeneeded = () => { req.transaction.abort(); ok(false); };
      req.onerror = () => ok(false);
      req.onsuccess = () => {
        const db = req.result;
        try {
          const all = db.transaction('firebaseLocalStorage', 'readonly').objectStore('firebaseLocalStorage').getAllKeys();
          all.onsuccess = () => { db.close(); ok(all.result.some((k) => String(k).startsWith('firebase:authUser:'))); };
          all.onerror = () => { db.close(); ok(false); };
        } catch { db.close(); ok(false); }
      };
    } catch { ok(false); }
  });
}

const clean = (v) => JSON.parse(JSON.stringify(v ?? null));

/** 앱 시작 때 한 번 부른다 */
export function initSync(c) {
  ctx = c;
  navigator.storage?.persist?.().catch(() => {});
  store.onChange(schedule);
  notify.onChange(schedule);
  if (localStorage.getItem(FLAG) || sessionStorage.getItem('bd_pending') || location.hash.startsWith('#/restore')) startSync();
  // 백업 표시가 없어도 로그인 기록이 있으면 서버에서 내 생일을 불러온다
  else hasSavedLogin().then((yes) => { if (yes) startSync(); });
}

/** 로그인 화면이 열릴 때도 부른다 */
export async function startSync() {
  if (started) return;
  started = true;
  const wasLoading = !store.getProfile();
  if (wasLoading) { loading = true; ctx.refresh?.(); }
  const done = () => { if (loading) { loading = false; ctx.refresh?.(); } };
  setTimeout(done, 8000); // 인터넷이 느려도 '불러오는 중'에 멈춰 있지 않게
  try { a = await api(ctx.toast); } catch (e) { console.error(e); started = false; done(); return; }
  a.onAuth((u) => { uid = u?.uid || null; if (uid) pull().finally(done); else done(); });
}

async function pull() {
  const me = uid;
  let remote = null;
  try { remote = await a.getPrivate(); } catch (e) { console.error(e); ctx.toast('저장해 둔 생일을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요'); return; }
  if (me !== uid) return;
  try { localStorage.setItem(FLAG, '1'); } catch {}
  const localProfile = store.getProfile();
  const localList = store.getBirthdays();
  const remoteList = remote?.birthdays || [];
  // 합치기: 내 생일은 이 기기 것이 우선, 목록은 둘 다(같은 항목은 이 기기 것)
  const ids = new Set(localList.map((b) => b.id));
  const merged = [...localList, ...remoteList.filter((b) => !ids.has(b.id))];
  const profile = localProfile || remote?.profile || null;
  const restored = (!localProfile && remote?.profile) || merged.length > localList.length;
  if (restored) {
    store.replaceAll(profile, merged);
    ctx.toast('저장해 둔 내 생일과 생일 목록을 불러왔어요');
    loading = false;
    ctx.onRestore();
  }
  // 알림 설정: 이 기기에 없으면 서버 것을 쓴다
  if (remote?.notify && !notify.hasLocal()) notify.set(remote.notify, true);
  const sameNotify = JSON.stringify(clean(remote?.notify)) === JSON.stringify(clean(notify.hasLocal() ? notify.get() : null));
  const same = sameNotify && remote && JSON.stringify(clean(remote.profile)) === JSON.stringify(clean(profile)) && remoteList.length === merged.length;
  if (!same && (profile || merged.length)) push();
}

function schedule() {
  if (!uid) return;
  clearTimeout(timer);
  timer = setTimeout(push, 800);
}

async function push() {
  if (!uid || !a) return;
  try {
    await a.savePrivate({ profile: clean(store.getProfile()), birthdays: clean(store.getBirthdays()), notify: notify.hasLocal() ? clean(notify.get()) : null });
  } catch (e) { console.error(e); }
}

export const isSignedIn = () => !!uid;
