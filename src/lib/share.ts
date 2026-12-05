import { Share } from 'react-native';

import { formatSolarDate, nextOccurrence, type BirthdayInput } from '@/lib/birthday';

/** 스토어 출시 후 다운로드 링크를 넣는다. 비어 있으면 공유 글에서 빠진다. */
export const APP_LINK = '';

function withLink(text: string): string {
  return APP_LINK ? `${text}\n\n${APP_LINK}` : text;
}

/** 친구에게 앱을 알린다. */
export async function shareApp(): Promise<void> {
  await Share.share({
    message: withLink(
      '🎂 "모두의 생일" 같이 써요!\n' +
        '가족·친구 생일을 한곳에 모아 D-day로 알려 주고, 음력 생일도 매년 양력 날짜로 바꿔 줘요.\n' +
        '나와 생일이 같은 사람들도 만날 수 있어요.',
    ),
  });
}

/** 내 생일을 친구에게 알린다. */
export async function shareMyBirthday(profile: BirthdayInput): Promise<void> {
  const occ = nextOccurrence(profile);
  const date =
    profile.calendar === 'lunar'
      ? `음력 ${profile.month}월 ${profile.day}일${occ ? ` (올해는 양력 ${formatSolarDate(occ.date)})` : ''}`
      : `${profile.month}월 ${profile.day}일`;
  await Share.share({
    message: withLink(`🎉 제 생일은 ${date}이에요!\n"모두의 생일"에 제 생일 페이지를 만들었어요. 잊지 말고 축하해 주세요 😊`),
  });
}
