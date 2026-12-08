# 생일 라운지 서버 설정 (한 번만)

모두의 생일 라운지는 MBTI 광장과 같은 Firebase 프로젝트(mbti-all)와 같은 카카오·네이버 로그인 서버를 같이 씁니다.
라운지·미니홈 데이터는 `bd_users`, `bd_rooms`, `bd_homes` 에만 저장되어 MBTI 광장 글과 섞이지 않아요.

1. **보안 규칙**: Firebase 콘솔 › mbti-all › Firestore Database › 규칙 탭 → 기존 내용을 모두 지우고 `firestore.rules` 를 붙여 넣은 뒤 [게시].
   (MBTI 광장 규칙 + 라운지 규칙이 한 파일에 들어 있어요.)
2. **로그인 서버**: Cloudflare › Workers › mbti-auth › 코드 편집 → `auth-worker.js` 내용으로 바꾸고 [배포].
3. 같은 Worker › 설정 › 변수 및 비밀 → 변수 추가: `RETURN_URL_MODU` = `https://omnicanvas.kr/modu-birthday/`

카카오·네이버 개발자 콘솔, Firebase 로그인 도메인은 바꿀 것이 없어요(같은 서버, 같은 omnicanvas.kr 도메인).
