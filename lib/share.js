// 공유: 폰에서는 공유 창, 안 되면 글을 복사한다.
import { formatSolarDate, nextOccurrence } from './birthday.js';

export const APP_LINK = 'https://omnicanvas.kr/modu-birthday/';

/** @returns {Promise<'shared'|'copied'|'cancelled'|'failed'>} */
async function share(text, url = APP_LINK) {
  if (navigator.share) {
    try {
      await navigator.share({ title: '모두의 생일', text, url });
      return 'shared';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n\n${url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}

export function shareApp() {
  return share(
    '🎂 "모두의 생일" 같이 써요!\n' +
      '가족·친구 생일을 한곳에 모아 D-day로 알려 주고, 음력 생일도 매년 양력 날짜로 바꿔 줘요.\n' +
      '나와 생일이 같은 사람들도 만날 수 있어요.',
  );
}

export function shareMyBirthday(profile) {
  const occ = nextOccurrence(profile);
  const date =
    profile.calendar === 'lunar'
      ? `음력 ${profile.month}월 ${profile.day}일${occ ? ` (올해는 양력 ${formatSolarDate(occ.date)})` : ''}`
      : `${profile.month}월 ${profile.day}일`;
  return share(`🎉 제 생일은 ${date}이에요!\n"모두의 생일"에 제 생일 페이지를 만들었어요. 잊지 말고 축하해 주세요 😊`);
}

/** 내 미니홈 링크 보내기 */
export function shareHome(nick, uid) {
  return share(`🎂 ${nick}의 생일 미니홈이에요!\n방명록에 축하 한마디 남겨 주고, 위시리스트도 구경해 주세요 😊`, `${APP_LINK}#/home/${encodeURIComponent(uid)}`);
}
