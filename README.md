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
| `lib/store.js` | 저장 (지금은 이 기기 브라우저 안에만) |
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

- [x] 1차: 웹앱으로 다시 만들기 (생일 등록·음력 계산·생일 모음·재미 요소·공유·샘플 광고)
- [ ] 2차: 로그인(카카오/구글), 같은 생일 모으기, 라운지 글쓰기
- [ ] 3차: 실제 광고, 알림, 다듬기

예전 Expo(React Native) 버전은 커밋 `34ab8c0`에 남아 있습니다.
