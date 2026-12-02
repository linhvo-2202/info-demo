import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

function cleanEnv(val?: string): string {
  return (val || "").trim().replace(/^["']|["']$/g, "");
}

const rawAuthDomain = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN);
const rawProjectId = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);

// Tự động bảo vệ nếu người dùng lỡ dán thiếu ký tự cuối của PROJECT_ID so với AUTH_DOMAIN (.firebaseapp.com)
const inferredProjectId = rawAuthDomain.endsWith(".firebaseapp.com")
  ? rawAuthDomain.replace(/\.firebaseapp\.com$/, "")
  : rawProjectId;

const firebaseConfig = {
  apiKey: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
  authDomain: rawAuthDomain,
  projectId:
    inferredProjectId &&
    rawProjectId &&
    inferredProjectId.startsWith(rawProjectId) &&
    inferredProjectId !== rawProjectId
      ? inferredProjectId
      : rawProjectId,
  storageBucket: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnv(
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
  ),
  appId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_APP_ID)
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.apiKey !== "your_api_key_here"
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export { app, auth, db, firebaseConfig };
