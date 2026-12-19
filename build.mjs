// 토스 미니앱용 빌드: dist/ 에 정적 파일을 모으고, 토스 SDK·Firebase를 묶어요.
// 웹 버전(GitHub Pages)은 이 빌드 없이 저장소 파일을 그대로 써요.
import { build } from "esbuild";
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/vendor", { recursive: true });

for (const f of ["index.html", "style.css", "app.js", "manifest.webmanifest", "privacy.html", "terms.html"]) cpSync(f, "dist/" + f);
for (const d of ["lib", "icons"]) cpSync(d, "dist/" + d, { recursive: true });
cpSync("vendor/korean-lunar-calendar.mjs", "dist/vendor/korean-lunar-calendar.mjs");

// 설정: 웹 설정(Firebase·로그인 서버)에 토스용 설정을 덧붙이고, 카카오 공유 키는 뺀다
const cfg = readFileSync("config.js", "utf8").replace(/window\.KAKAO_JS_KEY\s*=.*\n?/, "");
const tag = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
writeFileSync("dist/config.js", cfg + "\n" + readFileSync("toss/config.js", "utf8") + `\nwindow.BUILD_TAG = "${tag}";\n`);

// index.html: 구글 애널리틱스와 서비스 워커(홈 화면 앱용)는 토스 안에서 쓰지 않아요
let html = readFileSync("index.html", "utf8");
html = html.replace(/<!-- Google tag[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>\s*/i, "").replace(/<script async src="https:\/\/www\.googletagmanager\.com[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>\s*/i, "");
html = html.replace('<script src="config.js"></script>', '<script src="config.js"></script>\n  <script src="vendor/toss.js"></script>');
// 토스 내비게이션 바에 뒤로가기 버튼이 있으니 앱 자체 뒤로가기 버튼은 숨겨요 (검수 반려 사유)
html = html.replace(/<html([^>]*)>/, '<html$1 class="toss">');
writeFileSync("dist/index.html", html);

await build({ entryPoints: ["toss/toss.js"], bundle: true, minify: true, format: "iife", target: "es2018", outfile: "dist/vendor/toss.js" });
await build({ entryPoints: ["toss/firebase.js"], bundle: true, minify: true, format: "esm", target: "es2018", outfile: "dist/vendor/firebase.js" });
console.log("built:", readdirSync("dist").join(" "));
