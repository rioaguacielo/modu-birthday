// 토스 앱 기능 연결 (window.TOSS). 토스 밖에서는 inToss=false
import { TossAuth, appLogin, Share, getTossShareLink, share, getOperationalEnvironment, Notification, requestNotificationAgreement } from "@apps-in-toss/web-framework";

const inToss = (() => { try { return !!getOperationalEnvironment(); } catch (e) { return false; } })();

window.TOSS = {
  inToss,
  async login() {
    try { return await TossAuth.login(); } catch (e) { if (e && /not a function|undefined/i.test(e.message || "")) return await appLogin(); throw e; }
  },
  /** go: 앱 안 화면 주소(#/ 뒤 부분, 예: "home/uid", "edit?add=1&...") */
  async link(go) {
    const p = "intoss://modu-birthday" + (go ? "?go=" + encodeURIComponent(go) : "");
    try { return await Share.createLink({ path: p }); } catch (e) { return await getTossShareLink(p); }
  },
  /** 알림 동의 화면. 결과: "newAgreement" | "alreadyAgreed" | "agreementRejected" */
  agree(templateCode) {
    return new Promise((ok, fail) => {
      const req = (Notification && Notification.requestAgreement) || requestNotificationAgreement;
      let off = () => {};
      try {
        off = req({ options: { templateCode }, onEvent: (r) => { try { off(); } catch (e) {} ok(r && r.type); }, onError: (e) => { try { off(); } catch (x) {} fail(e); } });
      } catch (e) { fail(e); }
    });
  },
  async send(message) {
    try { return await Share.sendMessage({ message }); } catch (e) { return await share({ message }); }
  }
};

// 토스 공유 링크로 들어오면(?go=...) 그 화면으로 보낸다
try {
  const go = new URLSearchParams(location.search).get("go");
  if (go && !location.hash) history.replaceState(null, "", location.pathname + "#/" + go.replace(/^#?\/?/, ""));
} catch (e) {}
