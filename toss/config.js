// 토스 미니앱용 설정 (dist/config.js 로 들어가요)
window.TOSS_BUILD = true;
window.FIREBASE_BUNDLE = new URL('vendor/firebase.js', location.href).href;
// 단계별 알림 템플릿 코드 (콘솔 푸시알림 캠페인 승인 뒤 채워요. 비어 있으면 알림 설정이 '준비 중'으로 보여요)
window.TOSS_NOTIFY_TEMPLATE = 'modu-birthday-remind';
