// 공유: 아래에서 올라오는 창에서 카카오톡 · 다른 앱 · 링크 복사를 고른다.
// 안드로이드의 카톡·네이버 같은 앱 안 브라우저에는 휴대폰 공유 창이 없어서, 카카오톡 보내기를 따로 둔다.
import { formatSolarDate, nextOccurrence } from './birthday.js';

export const APP_LINK = 'https://omnicanvas.kr/modu-birthday/';
const CARD = (n) => APP_LINK + `icons/card/${n}.jpg`; // 카톡 카드 그림 (invite · me · home)
const KAKAO_SDK = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.4/kakao.min.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let kakaoP = null;
function loadKakao() {
  if (!window.KAKAO_JS_KEY) return Promise.reject(new Error('no key'));
  if (kakaoP) return kakaoP;
  kakaoP = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = KAKAO_SDK;
    s.crossOrigin = 'anonymous';
    s.onload = () => {
      try { if (!window.Kakao.isInitialized()) window.Kakao.init(window.KAKAO_JS_KEY); ok(window.Kakao); } catch (e) { no(e); }
    };
    s.onerror = () => { kakaoP = null; no(new Error('load')); };
    document.head.appendChild(s);
  });
  return kakaoP;
}

async function copyText(text, url) {
  try {
    await navigator.clipboard.writeText(`${text}\n\n${url}`);
    return 'copied';
  } catch {
    try { window.prompt('아래 링크를 길게 눌러 복사해 주세요', url); return 'copied'; } catch { return 'failed'; }
  }
}

/**
 * 공유 창을 띄운다.
 * @returns {Promise<'shared'|'copied'|'cancelled'|'failed'>}
 */
/** 토스 미니앱: 토스 공유 링크를 만들어 토스 공유 창으로 보낸다 */
async function shareInToss(text, url) {
  const T = window.TOSS;
  try {
    const go = url.includes('#/') ? url.split('#/')[1] : '';
    let link = '';
    try { link = await T.link(go); } catch (e) { console.error(e); }
    await T.send(text + (link ? `\n${link}` : ''));
    T.track?.('share', { go });
    return 'shared';
  } catch (e) {
    console.error(e);
    return 'failed';
  }
}

function share(text, url = APP_LINK, card = {}) {
  if (window.TOSS?.inToss) return shareInToss(text, url);
  const c = {
    title: card.title || '모두의 생일',
    desc: card.desc || '나랑 생일 같은 사람, 여기 다 모였다',
    btn: card.btn || '모두의 생일 열기',
    hint: card.hint || '카카오톡으로 보내거나 링크를 복사할 수 있어요.',
    image: card.image || 'invite',
  };
  const canNative = typeof navigator.share === 'function';
  if (window.KAKAO_JS_KEY) loadKakao().catch(() => {}); // 미리 불러 두면 누르자마자 열린다

  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'share-sheet';
    root.innerHTML = `
      <div class="sheet-bg" data-sh="close"></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="shTitle">
        <span class="tape-top" aria-hidden="true"></span>
        <p class="sheet-title" id="shTitle">친구에게 보내기</p>
        <p>${esc(c.hint)}</p>
        <div class="sh-grid">
          <button type="button" data-sh="kakao"><span class="sh-ic kakao" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path fill="#191600" d="M12 3.5c-5 0-9 3.1-9 7 0 2.5 1.7 4.7 4.2 5.9l-.9 3.4c-.1.3.3.6.6.4l4-2.6h1.1c5 0 9-3.1 9-7s-4-7.1-9-7.1z"/></svg></span>카카오톡</button>
          ${canNative ? '<button type="button" data-sh="more"><span class="sh-ic" aria-hidden="true">⋯</span>다른 앱</button>' : ''}
          <button type="button" data-sh="copy"><span class="sh-ic" aria-hidden="true">🔗</span>링크 복사</button>
        </div>
        <button type="button" class="btn light" data-sh="close">닫기</button>
      </div>`;
    document.body.appendChild(root);

    let finished = false;
    const finish = (r) => {
      if (finished) return;
      finished = true;
      root.remove();
      document.removeEventListener('keydown', onKey);
      resolve(r);
    };
    const onKey = (e) => { if (e.key === 'Escape') finish('cancelled'); };
    document.addEventListener('keydown', onKey);

    root.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-sh]');
      if (!b) return;
      const k = b.dataset.sh;
      if (k === 'close') return finish('cancelled');
      if (k === 'copy') return finish(await copyText(text, url));
      if (k === 'more') {
        try { await navigator.share({ title: '모두의 생일', text, url }); return finish('shared'); }
        catch (err) { return finish(err && err.name === 'AbortError' ? 'cancelled' : await copyText(text, url)); }
      }
      if (k === 'kakao') {
        try {
          const K = await loadKakao();
          K.Share.sendDefault({
            objectType: 'feed',
            content: {
              title: c.title,
              description: c.desc,
              imageUrl: CARD(c.image || 'invite'),
              imageWidth: 1200,
              imageHeight: 630,
              link: { mobileWebUrl: url, webUrl: url },
            },
            buttons: [
              { title: c.btn, link: { mobileWebUrl: url, webUrl: url } },
              ...(url !== APP_LINK ? [{ title: '나도 해 보기', link: { mobileWebUrl: APP_LINK, webUrl: APP_LINK } }] : []),
            ],
          });
          return finish('shared');
        } catch (err) {
          console.error(err);
          // 카카오를 못 불러오면 휴대폰 공유 창이나 복사로 대신한다
          if (canNative) {
            try { await navigator.share({ title: '모두의 생일', text, url }); return finish('shared'); } catch {}
          }
          return finish(await copyText(text, url));
        }
      }
    });
  });
}

/** 친구가 누르면 '생일 추가' 화면이 이름·날짜가 채워진 채로 열리는 링크 (연도는 넣지 않는다) */
export function addLink({ name, calendar, month, day }) {
  const q = new URLSearchParams({ add: '1', n: String(name || '').slice(0, 30), c: calendar === 'lunar' ? 'lunar' : 'solar', m: String(month), d: String(day) });
  return `${APP_LINK}#/edit?${q.toString()}`;
}

// 첫 화면·앱 소개 공유: 내 이름·생일 같은 정보는 전혀 담지 않는다 (SNS·게시판에 올려도 되게)
export function shareApp() {
  return share(
    '🎂 "모두의 생일" 같이 써요!\n' +
      '나랑 생일 같은 사람들이 다 모여 있어요. 같은 날 태어난 사람끼리 맞아맞아!\n' +
      '사주·별자리·탄생화까지, 내 생일로 노는 앱이에요.',
    APP_LINK,
    {
      title: '나랑 생일 같은 사람, 여기 다 모였다',
      desc: '같은 날 태어난 사람끼리 맞아맞아! 사주·별자리·탄생화까지 내 생일로 노는 곳',
      btn: '모두의 생일 구경하기',
      image: 'invite',
    },
  );
}

export function shareMyBirthday(profile) {
  const occ = nextOccurrence(profile);
  const date =
    profile.calendar === 'lunar'
      ? `음력 ${profile.month}월 ${profile.day}일${occ ? ` (올해는 양력 ${formatSolarDate(occ.date)})` : ''}`
      : `${profile.month}월 ${profile.day}일`;
  const who = profile.name || '저';
  return share(
    `🎉 ${who}의 생일은 ${date}이에요!\n링크를 누르면 내 생일이 채워진 채로 열려요. 저장해 두고 잊지 말고 축하해 주세요 😊`,
    addLink(profile),
    {
      title: `🎉 ${who}의 생일은 ${date}이에요!`,
      desc: '누르면 내 생일이 채워진 채로 열려요. 저장만 하면 끝!',
      btn: '내 생일 목록에 저장하기',
      hint: '친구가 링크를 누르면 내 이름과 생일이 채워진 채로 열려요. 태어난 해는 보내지 않아요.',
      image: 'me',
    },
  );
}

/** 내 미니홈 링크 보내기 */
export function shareHome(nick, uid) {
  const url = `${APP_LINK}#/home/${encodeURIComponent(uid)}`;
  return share(`🎂 ${nick}의 생일 미니홈이에요!\n방명록에 축하 한마디 남겨 주고, 위시리스트도 구경해 주세요 😊`, url, {
    title: `🎂 ${nick}의 생일 미니홈`,
    desc: '방명록에 축하 한마디 남겨 주고, 위시리스트도 구경해 주세요',
    btn: '미니홈 놀러 가기',
    hint: '내 미니홈 링크를 친구에게 보내 주세요.',
    image: 'home',
  });
}

/** 새해 운세 자랑: 점수·키워드만 담고 생일은 보내지 않는다 */
export function shareYear(f) {
  return share(
    `🎍 내 ${f.year}년 운세는 ${f.score}점, 키워드는 "${f.word}"!\n“${f.line}”\n내 생일로 보는 새해 운세, 너도 확인해 봐 👇`,
    APP_LINK + '#/fun',
    {
      title: `🎍 내 ${f.year}년 운세는 ${f.score}점!`,
      desc: `올해의 키워드는 "${f.word}". 내 생일로 보는 새해 운세, 너도 확인해 봐`,
      btn: '내 새해 운세 보기',
      hint: '점수와 키워드만 보내요. 생일은 보내지 않아요.',
      image: 'invite',
    },
  );
}
