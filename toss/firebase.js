// 토스 미니앱에서는 Firebase를 앱 안에 묶어서 써요 (외부 스크립트를 불러오지 않게)
import * as appMod from "firebase/app";
import * as A from "firebase/auth";
import * as F from "firebase/firestore";
export { appMod, A, F };
