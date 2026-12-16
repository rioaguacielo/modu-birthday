// 생일 라운지 서버 설정 (MBTI 광장과 같은 Firebase 프로젝트를 같이 씀)
// 이 값들은 공개돼도 괜찮은 값이에요. 실제 보호는 Firestore 보안 규칙이 해요.
window.FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDT_tE0gLrtGl-ZCS0DbmOxdVkIThvIki0',
  authDomain: 'mbti-all.firebaseapp.com',
  projectId: 'mbti-all',
  storageBucket: 'mbti-all.firebasestorage.app',
  messagingSenderId: '920965792909',
  appId: '1:920965792909:web:6419833de47cee56ae0ec4',
};
// 카카오·네이버 로그인 중계 서버 (비워 두면 구글 로그인만 보여요)
window.SOCIAL_AUTH_URL = 'https://mbti-auth.rio-agua-cielo.workers.dev';
// 카카오톡 공유하기 (MBTI 광장과 같은 카카오 앱 키 · omnicanvas.kr 도메인 등록됨)
window.KAKAO_JS_KEY = 'a4fea15bcb52d3a66d58eb09045a0f9a';
