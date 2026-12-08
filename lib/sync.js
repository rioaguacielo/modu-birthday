// 내 생일·생일 목록을 로그인한 계정에 백업하고, 다른 브라우저나 새 기기에서 불러온다.
// 아이폰은 Safari, 홈 화면 앱, 카톡·스레드 안 브라우저가 저장 공간을 따로 써서 생일이 사라진 것처럼 보일 수 있다.
import * as store from './store.js';
import { api } from './account.js';

const FLAG = 'modu.cloud.v1'; // 한 번이라도 로그인했으면 다음부터 자동으로 백업을 켠다
let started = false;
let a = null;
let uid = null;
let timer = null;
let ctx = { toast: () => {}, onRestore: () => {} };

const clean = (v) => JSON.parse(JSON.stringify(v ?? null));

/** 앱 시작 때 한 번 부른다 */
export function initSync(c) {
  ctx = c;
  navigator.storage?.persist?.().catch(() => {});
  store.onChange(schedule);
  if (localStorage.getItem(FLAG) || sessionStorage.getItem('bd_pending') || location.hash.startsWith('#/restore')) startSync();
}

/** 로그인 화면이 열릴 때도 부른다 */
export async function startSync() {
  if (started) return;
  started = true;
  try { a = await api(ctx.toast); } catch (e) { console.error(e); started = false; return; }
  a.onAuth((u) => { uid = u?.uid || null; if (uid) pull(); });
}

async function pull() {
  const me = uid;
  let remote = null;
  try { remote = await a.getPrivate(); } catch (e) { console.error(e); return; }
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
    ctx.onRestore();
  }
  const same = remote && JSON.stringify(clean(remote.profile)) === JSON.stringify(clean(profile)) && remoteList.length === merged.length;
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
    await a.savePrivate({ profile: clean(store.getProfile()), birthdays: clean(store.getBirthdays()) });
  } catch (e) { console.error(e); }
}

export const isSignedIn = () => !!uid;
