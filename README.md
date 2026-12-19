# 모두의 생일

생일을 중심으로 사람을 잇는 미니홈 커뮤니티 웹앱입니다. 폰에서 주소로 바로 열고, "홈 화면에 추가"하면 앱처럼 쓸 수 있어요.

주소: https://omnicanvas.kr/modu-birthday/

## 구조

빌드 과정 없는 정적 웹페이지입니다. `main`에 올리면 GitHub Pages로 자동 배포됩니다(`.github/workflows/pages.yml`).

| 파일 | 내용 |
| --- | --- |
| `index.html`, `style.css` | 화면 틀과 디자인 (연두 테마, 다크 모드 지원) |
| `app.js` | 화면 그리기: 홈, 생일 모음, 라운지, 내 미니홈, 생일 추가·수정 |
| `lib/birthday.js` | 생일 계산 (음력→양력, 다가오는 생일, 나이) |
| `lib/fun.js` | 별자리, 띠, 태어난 지 며칠째 |
| `lib/store.js`, `lib/sync.js` | 저장 (이 기기 + 로그인하면 Firebase에 백업) |
| `lib/births.js` | 연도별 출생아 수로 '같은 생년월일' 어림값 |
| `lib/notify.js` | 단계별 알림 설정 (토스 미니앱 전용) |
| `lib/share.js` | 공유 (폰 공유 창, 안 되면 복사) |
| `vendor/` | 음력 변환 라이브러리 [korean-lunar-calendar](https://www.npmjs.com/package/korean-lunar-calendar) 0.4.0 (MIT) |
| `sw.js`, `manifest.webmanifest` | 홈 화면 추가·오프라인용 |

## 미리 보기·검사

```bash
python3 -m http.server 8000   # 브라우저에서 http://localhost:8000
npm test                      # 생일 계산 테스트 (Node 22 이상)
```

## 음력 처리 기준

- 음력 변환은 korean-lunar-calendar(한국천문연구원 기준, 2050년까지 지원)를 씁니다.
- 윤달 생일은 평달 같은 날짜로 챙깁니다.
- 그해 음력 그 달에 30일이 없으면 29일로 챙깁니다.
- 양력 2월 29일생은 평년에 2월 28일로 챙깁니다.

## 진행 단계

- [x] 1차: 웹앱으로 다시 만들기 (생일 등록·음력 계산·생일 모음·재미 요소·공유)
- [x] 2차: 로그인(카카오·네이버·구글·토스), 생일 라운지, 미니홈, 날짜 종류(기념일·기일 등)
- [x] 3차: 토스 미니앱 출시(2026-12-18), 단계별 푸시 알림

예전 Expo(React Native) 버전은 커밋 `34ab8c0`에 남아 있습니다.

---

## 토스 미니앱 '모두의 생일' 빌드

웹 버전과 같은 코드를 쓰고, 토스 전용 파일은 `toss/` 폴더와 빌드 스크립트에만 있어요. 웹 버전(`main` → GitHub Pages)에는 영향이 없어요.

| 파일 | 하는 일 |
| --- | --- |
| `apps-in-toss.config.ts` | 미니앱 설정 (appName `modu-birthday`, 결과물 폴더 `dist`) |
| `build.mjs` | 웹 파일을 `dist/`로 모으고, 구글 애널리틱스·카카오 키를 빼고, `toss/config.js`를 붙이고, SDK·Firebase를 묶음 |
| `toss/toss.js` | 토스 연동 (토스 로그인, 공유 링크 `intoss://modu-birthday?go=…`, 알림 동의) → `dist/vendor/toss.js` |
| `toss/firebase.js` | Firebase SDK 묶음 → `dist/vendor/firebase.js` |
| `toss/config.js` | 토스 빌드 표시, 알림 템플릿 코드(`modu-birthday-remind`, 비밀 아님) |
| `store/` | 스토어 로고·스크린샷 |
| `tools/bdraw.py`, `tools/bdmake.py` | 스토어 이미지 만들기 (화면 캡처 → 꾸미기) |

### 빌드하고 올리기

```bash
npm install
cp .env.example .env            # 값 채우기 (아래 '비밀 값' 참고)
npm test                        # 생일 계산 테스트
npm run toss                    # dist/ 만들고 modu-birthday.ait 생성
# 앱인토스 콘솔 > 앱 출시 > 버전 등록하기 에서 .ait 업로드, 또는
AIT_API_KEY=... npx ait deploy -m "메모"
```

업로드한 뒤 콘솔에서 **테스트**(토스 앱으로 테스트 푸시) → **검토 요청하기** → 승인되면 **출시하기**.

### 서버 (로그인·알림)

토스 로그인, 연결 끊기 콜백, 매일 오전 10시 단계별 알림 발송은 MBTI와 함께 쓰는 Cloudflare Worker가 해요.
소스는 [`rioaguacielo/mbti_all`의 `apps-in-toss` 브랜치 `auth-worker/`](https://github.com/rioaguacielo/mbti_all/tree/apps-in-toss/auth-worker)에 있어요.
알림 계산에 쓰는 `lib/birthday.js`, `lib/notify.js`, `vendor/korean-lunar-calendar.mjs`는 그쪽 `auth-worker/bd/`에 복사해 두었으니, 여기서 고치면 그쪽에도 복사해 주세요.

### 비밀 값 (저장소에 없음)

| 값 | 어디에 있나 | 예시 파일 |
| --- | --- | --- |
| 토스 mTLS 인증서(.crt/.key) | Cloudflare `mtls_certificates`에 올려 둠 (binding `TOSS_MTLS_BD`) | — |
| 토스 연결 끊기 Basic 값, Firebase 서비스 계정 키, 관리자 키 | Cloudflare Worker 비밀 값 (`wrangler secret put`) | mbti_all `auth-worker/.dev.vars.example` |
| 앱인토스 콘솔 API 키 | 배포하는 사람 컴퓨터의 `.env` | `.env.example` |

`.gitignore`가 `.env`, `*.pem`, `*.key`, `*.crt`, `mTLS_*.zip` 등을 막고 있어요.
Firebase 웹 설정과 카카오 JavaScript 키는 공개용 값이라 올라가 있어도 괜찮아요.
