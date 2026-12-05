# 모두의 생일

생일을 중심으로 사람을 잇는 미니홈 커뮤니티 앱입니다. React Native + Expo(SDK 58)로 만듭니다.

## 실행하기

```bash
npm install
npx expo start
```

휴대폰에 **Expo Go** 앱을 설치하고, 터미널에 나온 QR 코드를 찍으면 바로 실행됩니다. 웹 브라우저로 보려면 터미널에서 `w`를 누르세요.

## 검사

```bash
npm test          # 생일 계산(음력 변환, D-day, 나이) 테스트
npm run typecheck # 타입 검사
```

## 폴더 구조

| 경로 | 내용 |
| --- | --- |
| `src/app/(tabs)/` | 탭 화면: 홈, 생일 모음, 라운지, 내 미니홈 |
| `src/app/birthday.tsx` | 생일 추가·수정 화면 |
| `src/lib/birthday.ts` | 생일 계산 (음력→양력, 다가오는 생일, 나이) |
| `src/context/birthdays.tsx` | 생일 목록과 내 정보 저장 (기기 안 저장) |
| `src/components/ui.tsx` | 공통 화면 부품 |

## 음력 처리 기준

- 음력 변환은 [korean-lunar-calendar](https://www.npmjs.com/package/korean-lunar-calendar)(한국천문연구원 기준, 2050년까지 지원)를 씁니다.
- 윤달 생일은 평달 같은 날짜로 챙깁니다.
- 그해 음력 그 달에 30일이 없으면 29일로 챙깁니다.
- 양력 2월 29일생은 평년에 2월 28일로 챙깁니다.

## 진행 단계

- [x] 1. 기본 틀 (탭 화면)
- [x] 2. 생일 통합 목록, 음력 변환, D-day (기기 안 저장)
- [ ] 3. 간편 로그인 (카카오, 네이버, 구글, 애플)
- [ ] 4. 서버 연결
- [ ] 5. 미니홈과 방명록
- [ ] 6. 알림
- [ ] 7. 폰 연락처 불러오기
- [ ] 8. 생일 라운지
- [ ] 9. 테스트와 스토어 출시
