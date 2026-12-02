import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "./firebase";
import {
  buildSeedDataset,
  DEMO_TEACHERS,
  getDefaultSchoolSettings
} from "./seed-data";
import { formatProperName, normalizeStudentName } from "./utils";
import type {
  AllowedTeacherEmail,
  AwardResult,
  CreateEventInput,
  CreateRegistrationInput,
  EventPhoto,
  EventStatus,
  RegistrationRecord,
  SchoolEvent,
  SchoolSettings,
  TeacherProfile
} from "@/types/models";

// ============================================================================
// LOCAL REALTIME STORE (Dùng khi chưa điền .env.local Firebase — hỗ trợ nhảy số Real-time đa tab)
// ============================================================================
const LOCAL_STORAGE_KEY = "thcs_nextjs_realtime_v1";
const LOCAL_AUTH_KEY = "thcs_nextjs_auth_uid_v1";
const CHANNEL_NAME = "thcs_nextjs_realtime_channel";

interface LocalStoreShape {
  settings: SchoolSettings;
  allowedEmails?: AllowedTeacherEmail[];
  teachers: TeacherProfile[];
  events: SchoolEvent[];
  registrations: (RegistrationRecord & { pin: string; contactPhone: string })[];
  photos: EventPhoto[];
}

const localListeners = new Set<() => void>();
let broadcastChannel: BroadcastChannel | null = null;

function initLocalChannel() {
  if (typeof window === "undefined" || broadcastChannel) return;
  if ("BroadcastChannel" in window) {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    broadcastChannel.onmessage = () => {
      localListeners.forEach((fn) => fn());
    };
  }
  window.addEventListener("storage", (ev) => {
    if (ev.key === LOCAL_STORAGE_KEY || ev.key === LOCAL_AUTH_KEY) {
      localListeners.forEach((fn) => fn());
    }
  });
}

function readLocalStore(): LocalStoreShape {
  if (typeof window === "undefined") {
    const seeded = buildSeedDataset();
    return {
      settings: getDefaultSchoolSettings(),
      teachers: DEMO_TEACHERS,
      events: seeded.events,
      registrations: seeded.registrations.map((r) => ({
        ...r,
        contactPhone: r.contactPhone || ""
      })),
      photos: seeded.photos
    };
  }
  initLocalChannel();
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalStoreShape;
    }
  } catch {
    // ignore corrupted storage
  }
  const seeded = buildSeedDataset();
  const initial: LocalStoreShape = {
    settings: getDefaultSchoolSettings(),
    teachers: DEMO_TEACHERS,
    events: seeded.events,
    registrations: seeded.registrations.map((r) => ({
      ...r,
      contactPhone: r.contactPhone || ""
    })),
    photos: seeded.photos
  };
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // ignore quota
  }
  return initial;
}

function writeLocalStore(next: LocalStoreShape) {
  if (typeof window === "undefined") return;
  initLocalChannel();
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
  broadcastChannel?.postMessage({ ts: Date.now() });
  localListeners.forEach((fn) => fn());
}

function subscribeLocal(listener: () => void): () => void {
  initLocalChannel();
  localListeners.add(listener);
  listener();
  return () => {
    localListeners.delete(listener);
  };
}

// ============================================================================
// 1. SCHOOL SETTINGS (CẤU HÌNH LỚP HỌC TOÀN TRƯỜNG ĐỘNG)
// ============================================================================
export function subscribeSchoolSettings(
  callback: (settings: SchoolSettings) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal(() => {
      callback(readLocalStore().settings);
    });
  }

  const ref = doc(db, "settings", "school");
  return onSnapshot(
    ref,
    (snap) => {
      const defaults = getDefaultSchoolSettings();
      if (snap.exists()) {
        const raw = snap.data() as Partial<SchoolSettings>;
        callback({
          ...defaults,
          ...raw,
          portalName: raw.portalName || defaults.portalName,
          schoolName:
            typeof raw.schoolName === "string"
              ? raw.schoolName
              : defaults.schoolName
        });
      } else {
        callback(defaults);
      }
    },
    () => {
      callback(getDefaultSchoolSettings());
    }
  );
}

export async function saveSchoolSettings(
  settings: SchoolSettings
): Promise<void> {
  const payload: SchoolSettings = {
    ...settings,
    updatedAt: Date.now()
  };

  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    store.settings = payload;
    writeLocalStore(store);
    return;
  }

  await setDoc(doc(db, "settings", "school"), payload);
}

// ============================================================================
// 2. AUTHENTICATION & PHÂN QUYỀN ĐA GIÁO VIÊN (TEACHER / SUPER_ADMIN)
// ============================================================================
export function subscribeAuthTeacher(
  callback: (teacher: TeacherProfile | null, loading: boolean) => void
): () => void {
  if (!isFirebaseConfigured || !auth || !db) {
    return subscribeLocal(() => {
      if (typeof window === "undefined") {
        callback(null, false);
        return;
      }
      const uid = window.localStorage.getItem(LOCAL_AUTH_KEY);
      if (!uid) {
        callback(null, false);
        return;
      }
      const found =
        readLocalStore().teachers.find((t) => t.uid === uid) || null;
      callback(found, false);
    });
  }

  let unsubProfile: (() => void) | null = null;
  const unsubAuth = onAuthStateChanged(auth, (user) => {
    if (unsubProfile) {
      unsubProfile();
      unsubProfile = null;
    }
    if (!user || !db) {
      callback(null, false);
      return;
    }
    unsubProfile = onSnapshot(
      doc(db, "teachers", user.uid),
      (snap) => {
        if (snap.exists()) {
          callback(snap.data() as TeacherProfile, false);
        } else {
          callback(null, false);
        }
      },
      () => callback(null, false)
    );
  });

  return () => {
    if (unsubProfile) unsubProfile();
    unsubAuth();
  };
}

function translateFirebaseError(err: unknown): Error {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: string }).code)
      : "";
  const msg = err instanceof Error ? err.message : String(err);

  if (code === "auth/operation-not-allowed" || msg.includes("auth/operation-not-allowed")) {
    return new Error(
      "Chưa bật đăng nhập Email/Password trên Firebase! Bạn hãy vào Firebase Console -> Authentication -> tab Sign-in method -> bấm vào Email/Password -> gạt Enable -> Save."
    );
  }
  if (code === "auth/email-already-in-use" || msg.includes("auth/email-already-in-use")) {
    return new Error("Email này đã được đăng ký rồi! Hãy chuyển sang tab Đăng nhập.");
  }
  if (
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found"
  ) {
    return new Error("Email hoặc mật khẩu chưa chính xác.");
  }
  if (code === "auth/unauthorized-domain") {
    return new Error(
      "Tên miền Vercel chưa được thêm vào Firebase! Vào Firebase Console -> Authentication -> Settings -> Authorized domains -> Add domain (info-demo.vercel.app)."
    );
  }
  if (code === "permission-denied" || msg.includes("Missing or insufficient permissions")) {
    return new Error(
      "Chưa cập nhật Firestore Rules! Hãy vào Firebase Console -> Firestore Database -> tab Rules -> dán nội dung file firestore.rules và bấm Publish."
    );
  }
  return err instanceof Error ? err : new Error(msg);
}

export const ROOT_SUPERADMIN_AUTH_EMAIL = "admin@thcs-portal.local";

export function resolveLoginEmail(identifier: string): string {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return "";
  if (!clean.includes("@")) {
    return `${clean}@thcs-portal.local`;
  }
  return clean;
}

export async function signInTeacher(
  emailOrUsername: string,
  password: string
): Promise<TeacherProfile> {
  const resolvedEmail = resolveLoginEmail(emailOrUsername);
  const rawIdentifier = emailOrUsername.trim().toLowerCase();

  if (!isFirebaseConfigured || !auth || !db) {
    const store = readLocalStore();
    if (rawIdentifier === "admin" && password === "Abcd1234@") {
      let adminDoc = store.teachers.find((t) => t.email === "admin");
      if (!adminDoc) {
        adminDoc = {
          uid: "t_superadmin_root",
          email: "admin",
          fullName: "Quản trị viên (Super Admin)",
          department: "Quản trị hệ thống",
          role: "SUPER_ADMIN",
          active: true,
          createdAt: Date.now()
        };
        store.teachers.unshift(adminDoc);
        writeLocalStore(store);
      }
      window.localStorage.setItem(LOCAL_AUTH_KEY, adminDoc.uid);
      broadcastChannel?.postMessage({ ts: Date.now() });
      localListeners.forEach((fn) => fn());
      return adminDoc;
    }

    const found = store.teachers.find(
      (t) =>
        t.email.toLowerCase() === rawIdentifier ||
        t.email.toLowerCase() === resolvedEmail
    );
    if (!found || !found.active) {
      throw new Error(
        "⛔ Tài khoản này không nằm trong danh sách Giáo viên hoạt động của nhà trường!"
      );
    }
    window.localStorage.setItem(LOCAL_AUTH_KEY, found.uid);
    broadcastChannel?.postMessage({ ts: Date.now() });
    localListeners.forEach((fn) => fn());
    return found;
  }

  try {
    const cred = await signInWithEmailAndPassword(
      auth,
      resolvedEmail,
      password
    );
    const snap = await getDoc(doc(db, "teachers", cred.user.uid));

    if (!snap.exists()) {
      // Tự động khởi tạo hồ sơ Firestore cho tài khoản Super Admin gốc (admin) nếu chưa có hồ sơ
      if (resolvedEmail === ROOT_SUPERADMIN_AUTH_EMAIL) {
        const rootProfile: TeacherProfile = {
          uid: cred.user.uid,
          email: "admin",
          fullName: "Quản trị viên (Super Admin)",
          department: "Quản trị toàn trường",
          role: "SUPER_ADMIN",
          active: true,
          createdAt: Date.now()
        };
        await setDoc(doc(db, "teachers", cred.user.uid), rootProfile);
        const schoolSnap = await getDoc(doc(db, "settings", "school"));
        if (!schoolSnap.exists()) {
          await setDoc(doc(db, "settings", "school"), getDefaultSchoolSettings());
        }
        return rootProfile;
      }

      await signOut(auth);
      throw new Error(
        "⛔ Tài khoản này không thuộc Danh sách Giáo viên của nhà trường!"
      );
    }

    const profile = snap.data() as TeacherProfile;
    if (!profile.active) {
      await signOut(auth);
      throw new Error(
        "⛔ Tài khoản giáo viên này hiện đang tạm khóa. Vui lòng liên hệ Quản trị viên nhà trường."
      );
    }
    return profile;
  } catch (err) {
    throw translateFirebaseError(err);
  }
}

export async function checkIsFirstTimeSetup(): Promise<boolean> {
  if (!isFirebaseConfigured || !db) {
    return readLocalStore().teachers.length === 0;
  }
  try {
    const snap = await getDoc(doc(db, "settings", "school"));
    return !snap.exists();
  } catch {
    return false;
  }
}

export async function lookupAllowedEmail(
  email: string
): Promise<AllowedTeacherEmail | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return null;

  if (!isFirebaseConfigured || !db) {
    const list = readLocalStore().allowedEmails || [];
    return list.find((x) => x.email.toLowerCase() === cleanEmail) || null;
  }

  const snap = await getDoc(doc(db, "allowed_teachers", cleanEmail));
  if (!snap.exists()) return null;
  return snap.data() as AllowedTeacherEmail;
}

export function subscribeAllowedTeacherEmails(
  callback: (list: AllowedTeacherEmail[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal(() => {
      const list = [...(readLocalStore().allowedEmails || [])].sort(
        (a, b) => b.createdAt - a.createdAt
      );
      callback(list);
    });
  }

  return onSnapshot(
    collection(db, "allowed_teachers"),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as AllowedTeacherEmail)
        .sort((a, b) => b.createdAt - a.createdAt);
      callback(list);
    },
    () => callback([])
  );
}

export async function addAllowedTeacherEmail(
  entry: Omit<AllowedTeacherEmail, "createdAt">
): Promise<void> {
  const cleanEmail = entry.email.trim().toLowerCase();
  const payload: AllowedTeacherEmail = {
    email: cleanEmail,
    fullName: formatProperName(entry.fullName),
    department: entry.department.trim() || "Giáo viên bộ môn",
    role: entry.role,
    addedBy: entry.addedBy,
    createdAt: Date.now()
  };

  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    const list = (store.allowedEmails || []).filter(
      (x) => x.email !== cleanEmail
    );
    list.unshift(payload);
    store.allowedEmails = list;
    writeLocalStore(store);
    return;
  }

  await setDoc(doc(db, "allowed_teachers", cleanEmail), payload);
}

export async function removeAllowedTeacherEmail(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    store.allowedEmails = (store.allowedEmails || []).filter(
      (x) => x.email !== cleanEmail
    );
    writeLocalStore(store);
    return;
  }
  await deleteDoc(doc(db, "allowed_teachers", cleanEmail));
}

export async function registerTeacherAccount(params: {
  email: string;
  password: string;
  fullName: string;
  department: string;
}): Promise<TeacherProfile> {
  const cleanEmail = params.email.trim().toLowerCase();

  if (!isFirebaseConfigured || !auth || !db) {
    const store = readLocalStore();
    if (store.teachers.some((t) => t.email.toLowerCase() === cleanEmail)) {
      throw new Error("Email này đã được kích hoạt! Hãy chuyển sang tab Đăng nhập.");
    }
    const isFirst = store.teachers.length === 0;
    const allowed = (store.allowedEmails || []).find(
      (x) => x.email === cleanEmail
    );
    if (!isFirst && !allowed) {
      throw new Error(
        "⛔ Email này chưa được Quản trị viên nhà trường cấp quyền trong Danh sách Giáo viên!"
      );
    }
    const newTeacher: TeacherProfile = {
      uid: "t_" + Date.now(),
      email: cleanEmail,
      fullName: formatProperName(params.fullName || allowed?.fullName || "Giáo viên"),
      department: (params.department || allowed?.department || "Giáo viên").trim(),
      role: isFirst ? "SUPER_ADMIN" : allowed!.role,
      active: true,
      createdAt: Date.now()
    };
    store.teachers.push(newTeacher);
    window.localStorage.setItem(LOCAL_AUTH_KEY, newTeacher.uid);
    writeLocalStore(store);
    return newTeacher;
  }

  try {
    // 1. Kiểm tra xem hệ thống đã có cấu hình trường (Super Admin đầu tiên) chưa
    const schoolSnap = await getDoc(doc(db, "settings", "school"));
    const isFirstAdmin = !schoolSnap.exists();

    // 2. Nếu trường đã hoạt động, BẮT BUỘC kiểm tra Whitelist TRƯỚC KHI tạo Firebase Auth user
    let allowedData: AllowedTeacherEmail | null = null;
    if (!isFirstAdmin) {
      const allowedSnap = await getDoc(doc(db, "allowed_teachers", cleanEmail));
      if (!allowedSnap.exists()) {
        throw new Error(
          "⛔ Email này không nằm trong Danh sách Giáo viên của nhà trường! Chỉ những email đã được Quản trị viên thêm vào Whitelist mới được kích hoạt tài khoản."
        );
      }
      allowedData = allowedSnap.data() as AllowedTeacherEmail;
    }

    const cred = await createUserWithEmailAndPassword(
      auth,
      cleanEmail,
      params.password
    );

    const profile: TeacherProfile = {
      uid: cred.user.uid,
      email: cleanEmail,
      fullName: formatProperName(
        params.fullName || allowedData?.fullName || "Giáo viên"
      ),
      department: (
        params.department ||
        allowedData?.department ||
        "Giáo viên phụ trách"
      ).trim(),
      role: isFirstAdmin ? "SUPER_ADMIN" : allowedData!.role,
      active: true,
      createdAt: Date.now()
    };

    try {
      await setDoc(doc(db, "teachers", cred.user.uid), profile);
      if (isFirstAdmin) {
        await setDoc(doc(db, "settings", "school"), getDefaultSchoolSettings());
      }
    } catch (innerErr) {
      // Dọn dẹp tài khoản Auth nếu bị Firestore Rules chặn
      await deleteUser(cred.user).catch(() => { });
      throw innerErr;
    }

    return profile;
  } catch (err) {
    throw translateFirebaseError(err);
  }
}

export async function demoQuickLogin(uid: string): Promise<void> {
  if (isFirebaseConfigured) return;
  window.localStorage.setItem(LOCAL_AUTH_KEY, uid);
  broadcastChannel?.postMessage({ ts: Date.now() });
  localListeners.forEach((fn) => fn());
}

export async function signOutTeacher(): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(LOCAL_AUTH_KEY);
      broadcastChannel?.postMessage({ ts: Date.now() });
      localListeners.forEach((fn) => fn());
    }
    return;
  }
  await signOut(auth);
}

export function subscribeAllTeachers(
  callback: (teachers: TeacherProfile[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal(() => {
      callback(readLocalStore().teachers);
    });
  }

  return onSnapshot(
    collection(db, "teachers"),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as TeacherProfile)
        .sort((a, b) => a.createdAt - b.createdAt);
      callback(list);
    },
    () => callback([])
  );
}

export async function updateTeacherAccess(
  uid: string,
  patch: Partial<Pick<TeacherProfile, "role" | "active">>
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    store.teachers = store.teachers.map((t) =>
      t.uid === uid ? { ...t, ...patch } : t
    );
    writeLocalStore(store);
    return;
  }
  await updateDoc(doc(db, "teachers", uid), patch);
}

export function canTeacherManageEvent(
  teacher: TeacherProfile | null,
  event: SchoolEvent | null
): boolean {
  if (!teacher || !teacher.active || !event) return false;
  return teacher.role === "SUPER_ADMIN" || event.ownerId === teacher.uid;
}

// ============================================================================
// 3. EVENTS (TẠO, QUẢN LÝ & LẮNG NGHE SỰ KIỆN REAL-TIME)
// ============================================================================
export function subscribeEvents(
  callback: (events: SchoolEvent[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal(() => {
      const sorted = [...readLocalStore().events].sort(
        (a, b) => b.createdAt - a.createdAt
      );
      callback(sorted);
    });
  }

  return onSnapshot(
    collection(db, "events"),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as SchoolEvent), id: d.id }))
        .sort((a, b) => b.createdAt - a.createdAt);
      callback(list);
    },
    () => callback([])
  );
}

export function subscribeEventById(
  eventId: string,
  callback: (event: SchoolEvent | null) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal(() => {
      const found =
        readLocalStore().events.find((e) => e.id === eventId) || null;
      callback(found);
    });
  }

  return onSnapshot(
    doc(db, "events", eventId),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      callback({ ...(snap.data() as SchoolEvent), id: snap.id });
    },
    () => callback(null)
  );
}

export async function createSchoolEvent(
  teacher: TeacherProfile,
  input: CreateEventInput
): Promise<string> {
  const now = Date.now();
  const id = "ev-" + now.toString(36) + "-" + Math.random().toString(36).slice(2, 6);
  const newEvent: SchoolEvent = {
    id,
    title: input.title.trim(),
    category: input.category,
    description: input.description.trim(),
    eventDate: input.eventDate.trim(),
    location: input.location.trim(),
    deadline: input.deadline.trim() || "Trước giờ diễn ra",
    registrationType: input.registrationType,
    targetGrades: [...input.targetGrades].sort((a, b) => a - b),
    maxSlots: Number(input.maxSlots),
    maxPerClass: input.maxPerClass ? Number(input.maxPerClass) : null,
    allowWaitlist: input.allowWaitlist,
    status: "OPEN",
    confirmedCount: 0,
    waitlistCount: 0,
    ownerId: teacher.uid,
    teacherName: teacher.fullName,
    teacherDept: teacher.department,
    resultSummary: "",
    results: [],
    createdAt: now,
    updatedAt: now
  };

  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    store.events.unshift(newEvent);
    writeLocalStore(store);
    return id;
  }

  await setDoc(doc(db, "events", id), newEvent);
  return id;
}

export async function updateEventStatus(
  eventId: string,
  status: EventStatus
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    store.events = store.events.map((e) =>
      e.id === eventId ? { ...e, status, updatedAt: Date.now() } : e
    );
    writeLocalStore(store);
    return;
  }
  await updateDoc(doc(db, "events", eventId), {
    status,
    updatedAt: Date.now()
  });
}

export async function deleteSchoolEvent(eventId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    store.events = store.events.filter((e) => e.id !== eventId);
    store.registrations = store.registrations.filter(
      (r) => r.eventId !== eventId
    );
    store.photos = store.photos.filter((p) => p.eventId !== eventId);
    writeLocalStore(store);
    return;
  }
  await deleteDoc(doc(db, "events", eventId));
}

export async function saveEventResults(
  eventId: string,
  results: AwardResult[],
  resultSummary: string,
  publishNow: boolean
): Promise<void> {
  const patch: Partial<SchoolEvent> = {
    results,
    resultSummary: resultSummary.trim(),
    updatedAt: Date.now(),
    ...(publishNow ? { status: "PUBLISHED" as EventStatus } : {})
  };

  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    store.events = store.events.map((e) =>
      e.id === eventId ? { ...e, ...patch } : e
    );
    writeLocalStore(store);
    return;
  }

  await updateDoc(doc(db, "events", eventId), patch);
}

// ============================================================================
// 4. REGISTRATIONS (ĐIỀN FORM TỰ DO, CHỐNG TRÙNG, PIN 4 SỐ & TỰ ĐÔN DỰ BỊ)
// ============================================================================
export function subscribeEventRegistrations(
  eventId: string,
  callback: (regs: RegistrationRecord[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal(() => {
      const list = readLocalStore()
        .registrations.filter(
          (r) => r.eventId === eventId && r.status !== "CANCELLED"
        )
        .sort((a, b) => a.createdAt - b.createdAt)
        .map(({ pin: _pin, contactPhone: _phone, ...pub }) => pub);
      callback(list);
    });
  }

  const q = query(
    collection(db, "registrations"),
    where("eventId", "==", eventId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as RegistrationRecord), id: d.id }))
        .filter((r) => r.status !== "CANCELLED")
        .sort((a, b) => a.createdAt - b.createdAt);
      callback(list);
    },
    () => callback([])
  );
}

export async function fetchPrivateContactsForEvent(
  event: SchoolEvent,
  teacher: TeacherProfile
): Promise<Record<string, string>> {
  if (!canTeacherManageEvent(teacher, event)) return {};

  if (!isFirebaseConfigured || !db) {
    const map: Record<string, string> = {};
    readLocalStore()
      .registrations.filter((r) => r.eventId === event.id)
      .forEach((r) => {
        map[r.id] = r.contactPhone;
      });
    return map;
  }

  const constraints =
    teacher.role === "SUPER_ADMIN"
      ? [where("eventId", "==", event.id)]
      : [
        where("eventId", "==", event.id),
        where("ownerId", "==", teacher.uid)
      ];

  const snap = await getDocs(
    query(collection(db, "registration_contacts"), ...constraints)
  );
  const map: Record<string, string> = {};
  snap.docs.forEach((d) => {
    const data = d.data() as { contactPhone?: string };
    if (data.contactPhone) map[d.id] = data.contactPhone;
  });
  return map;
}

export async function registerStudentForEvent(
  input: CreateRegistrationInput
): Promise<{ status: "CONFIRMED" | "WAITLIST"; regId: string }> {
  const cleanName = formatProperName(input.studentName);
  const normName = normalizeStudentName(input.studentName);
  const cleanPhone = input.contactPhone.trim();
  const cleanPin = input.pin.trim();
  const cleanTeam = (input.teamName || "").trim();
  const cleanMembers = (input.teamMembers || "").trim();
  const cleanNote = (input.note || "").trim();

  if (!/^[0-9]{4}$/.test(cleanPin)) {
    throw new Error("Mã PIN phải gồm đúng 4 chữ số (VD: 1234).");
  }
  if (!/^[0-9]{9,11}$/.test(cleanPhone)) {
    throw new Error("Số điện thoại liên hệ cần từ 9–11 chữ số.");
  }

  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    const ev = store.events.find((e) => e.id === input.eventId);
    if (!ev || ev.status !== "OPEN") {
      throw new Error("Hoạt động này hiện đã đóng cổng đăng ký.");
    }
    if (!ev.targetGrades.includes(input.grade)) {
      throw new Error(`Sự kiện không áp dụng cho Khối ${input.grade}.`);
    }

    const activeRegs = store.registrations.filter(
      (r) => r.eventId === ev.id && r.status !== "CANCELLED"
    );
    if (
      activeRegs.some(
        (r) => r.normalizedName === normName && r.className === input.className
      )
    ) {
      throw new Error(
        `Bạn ${cleanName} (${input.className}) đã có tên trong danh sách sự kiện này rồi!`
      );
    }

    const confirmedAll = activeRegs.filter((r) => r.status === "CONFIRMED");
    const confirmedCls = confirmedAll.filter(
      (r) => r.className === input.className
    ).length;

    let status: "CONFIRMED" | "WAITLIST" = "CONFIRMED";
    if (ev.maxPerClass && confirmedCls >= ev.maxPerClass) {
      if (!ev.allowWaitlist) {
        throw new Error(
          `Lớp ${input.className} đã đủ tối đa ${ev.maxPerClass} đại diện!`
        );
      }
      status = "WAITLIST";
    } else if (confirmedAll.length >= ev.maxSlots) {
      if (!ev.allowWaitlist) {
        throw new Error("Sự kiện đã nhận đủ số lượng tối đa!");
      }
      status = "WAITLIST";
    }

    const regId = "reg-" + Date.now().toString(36);
    store.registrations.push({
      id: regId,
      eventId: ev.id,
      ownerId: ev.ownerId,
      studentName: cleanName,
      normalizedName: normName,
      grade: input.grade,
      className: input.className,
      teamName: cleanTeam,
      teamMembers: cleanMembers,
      note: cleanNote,
      status,
      attended: false,
      contactPhone: cleanPhone,
      pin: cleanPin,
      createdAt: Date.now()
    });

    const updatedActive = store.registrations.filter(
      (r) => r.eventId === ev.id && r.status !== "CANCELLED"
    );
    ev.confirmedCount = updatedActive.filter(
      (r) => r.status === "CONFIRMED"
    ).length;
    ev.waitlistCount = updatedActive.filter(
      (r) => r.status === "WAITLIST"
    ).length;
    ev.updatedAt = Date.now();
    writeLocalStore(store);
    return { status, regId };
  }

  // Firebase Firestore Mode
  const evSnap = await getDoc(doc(db, "events", input.eventId));
  if (!evSnap.exists()) {
    throw new Error("Không tìm thấy hoạt động này.");
  }
  const ev = { ...(evSnap.data() as SchoolEvent), id: evSnap.id };
  if (ev.status !== "OPEN") {
    throw new Error("Hoạt động này đã đóng cổng đăng ký.");
  }
  if (!ev.targetGrades.includes(input.grade)) {
    throw new Error(`Sự kiện không áp dụng cho Khối ${input.grade}.`);
  }

  const regSnap = await getDocs(
    query(collection(db, "registrations"), where("eventId", "==", ev.id))
  );
  const activeRegs = regSnap.docs
    .map((d) => ({ ...(d.data() as RegistrationRecord), id: d.id }))
    .filter((r) => r.status !== "CANCELLED");

  if (
    activeRegs.some(
      (r) => r.normalizedName === normName && r.className === input.className
    )
  ) {
    throw new Error(
      `Bạn ${cleanName} (${input.className}) đã có tên trong danh sách sự kiện này rồi!`
    );
  }

  const confirmedAll = activeRegs.filter((r) => r.status === "CONFIRMED");
  const confirmedCls = confirmedAll.filter(
    (r) => r.className === input.className
  ).length;

  let status: "CONFIRMED" | "WAITLIST" = "CONFIRMED";
  if (ev.maxPerClass && confirmedCls >= ev.maxPerClass) {
    if (!ev.allowWaitlist) {
      throw new Error(
        `Lớp ${input.className} đã đủ tối đa ${ev.maxPerClass} đại diện!`
      );
    }
    status = "WAITLIST";
  } else if (confirmedAll.length >= ev.maxSlots) {
    if (!ev.allowWaitlist) {
      throw new Error("Sự kiện đã nhận đủ số lượng tối đa!");
    }
    status = "WAITLIST";
  }

  const now = Date.now();
  const regRef = doc(collection(db, "registrations"));
  const regId = regRef.id;

  const batch = writeBatch(db);
  batch.set(regRef, {
    eventId: ev.id,
    ownerId: ev.ownerId,
    studentName: cleanName,
    normalizedName: normName,
    grade: input.grade,
    className: input.className,
    teamName: cleanTeam,
    teamMembers: cleanMembers,
    note: cleanNote,
    status,
    attended: false,
    createdAt: now
  });

  // Lưu riêng SĐT liên hệ vào collection bảo mật (chỉ giáo viên tạo sự kiện & Super Admin đọc được)
  batch.set(doc(db, "registration_contacts", regId), {
    eventId: ev.id,
    ownerId: ev.ownerId,
    contactPhone: cleanPhone,
    createdAt: now
  });

  // Lưu khóa xác thực PIN 4 số (không ai được phép đọc/liệt kê từ client)
  batch.set(doc(db, "registration_pins", `${regId}_${cleanPin}`), {
    regId,
    createdAt: now
  });

  const nextConfirmed =
    confirmedAll.length + (status === "CONFIRMED" ? 1 : 0);
  const nextWaitlist =
    activeRegs.filter((r) => r.status === "WAITLIST").length +
    (status === "WAITLIST" ? 1 : 0);

  batch.update(doc(db, "events", ev.id), {
    confirmedCount: nextConfirmed,
    waitlistCount: nextWaitlist,
    updatedAt: now
  });

  await batch.commit();
  return { status, regId };
}

export async function cancelRegistrationWithPin(
  eventId: string,
  regId: string,
  enteredPin: string
): Promise<{ promotedName: string | null }> {
  const cleanPin = enteredPin.trim();
  if (!/^[0-9]{4}$/.test(cleanPin)) {
    throw new Error("Vui lòng nhập đúng Mã PIN 4 chữ số.");
  }

  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    const ev = store.events.find((e) => e.id === eventId);
    const target = store.registrations.find(
      (r) => r.id === regId && r.status !== "CANCELLED"
    );
    if (!ev || !target) throw new Error("Không tìm thấy đơn đăng ký.");
    if (target.pin !== cleanPin) {
      throw new Error("Mã PIN không chính xác! Không thể hủy đơn của bạn khác.");
    }

    const wasConfirmed = target.status === "CONFIRMED";
    target.status = "CANCELLED";

    let promotedName: string | null = null;
    const activeRegs = store.registrations
      .filter((r) => r.eventId === eventId && r.status !== "CANCELLED")
      .sort((a, b) => a.createdAt - b.createdAt);

    if (wasConfirmed) {
      const confirmedNow = activeRegs.filter((r) => r.status === "CONFIRMED");
      if (confirmedNow.length < ev.maxSlots) {
        const candidate = activeRegs.find((r) => {
          if (r.status !== "WAITLIST") return false;
          if (!ev.maxPerClass) return true;
          const clsCount = confirmedNow.filter(
            (c) => c.className === r.className
          ).length;
          return clsCount < ev.maxPerClass;
        });
        if (candidate) {
          candidate.status = "CONFIRMED";
          promotedName = `${candidate.studentName} (${candidate.className})`;
        }
      }
    }

    ev.confirmedCount = activeRegs.filter(
      (r) => r.status === "CONFIRMED"
    ).length;
    ev.waitlistCount = activeRegs.filter((r) => r.status === "WAITLIST").length;
    ev.updatedAt = Date.now();
    writeLocalStore(store);
    return { promotedName };
  }

  // Firebase Mode: Rule Engine sẽ tự động từ chối (permission-denied) nếu PIN sai!
  try {
    await updateDoc(doc(db, "registrations", regId), {
      status: "CANCELLED",
      cancelPinUsed: cleanPin,
      cancelledAt: Date.now()
    });
  } catch {
    throw new Error("Mã PIN không chính xác! Không thể hủy đơn.");
  }

  return await syncEventSlotsAndPromoteWaitlist(eventId);
}

export async function removeRegistrationAsTeacher(
  eventId: string,
  regId: string
): Promise<{ promotedName: string | null }> {
  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    const ev = store.events.find((e) => e.id === eventId);
    const idx = store.registrations.findIndex((r) => r.id === regId);
    if (!ev || idx < 0) return { promotedName: null };
    const wasConfirmed = store.registrations[idx].status === "CONFIRMED";
    store.registrations.splice(idx, 1);

    let promotedName: string | null = null;
    const activeRegs = store.registrations
      .filter((r) => r.eventId === eventId && r.status !== "CANCELLED")
      .sort((a, b) => a.createdAt - b.createdAt);

    if (wasConfirmed) {
      const confirmedNow = activeRegs.filter((r) => r.status === "CONFIRMED");
      if (confirmedNow.length < ev.maxSlots) {
        const candidate = activeRegs.find((r) => {
          if (r.status !== "WAITLIST") return false;
          if (!ev.maxPerClass) return true;
          return (
            confirmedNow.filter((c) => c.className === r.className).length <
            ev.maxPerClass
          );
        });
        if (candidate) {
          candidate.status = "CONFIRMED";
          promotedName = `${candidate.studentName} (${candidate.className})`;
        }
      }
    }

    ev.confirmedCount = activeRegs.filter(
      (r) => r.status === "CONFIRMED"
    ).length;
    ev.waitlistCount = activeRegs.filter((r) => r.status === "WAITLIST").length;
    ev.updatedAt = Date.now();
    writeLocalStore(store);
    return { promotedName };
  }

  const batch = writeBatch(db);
  batch.delete(doc(db, "registrations", regId));
  batch.delete(doc(db, "registration_contacts", regId));
  await batch.commit();

  return await syncEventSlotsAndPromoteWaitlist(eventId);
}

async function syncEventSlotsAndPromoteWaitlist(
  eventId: string
): Promise<{ promotedName: string | null }> {
  if (!db) return { promotedName: null };
  const evSnap = await getDoc(doc(db, "events", eventId));
  if (!evSnap.exists()) return { promotedName: null };
  const ev = evSnap.data() as SchoolEvent;

  const regSnap = await getDocs(
    query(collection(db, "registrations"), where("eventId", "==", eventId))
  );
  const active = regSnap.docs
    .map((d) => ({ ...(d.data() as RegistrationRecord), id: d.id }))
    .filter((r) => r.status !== "CANCELLED")
    .sort((a, b) => a.createdAt - b.createdAt);

  let promotedName: string | null = null;
  const confirmed = active.filter((r) => r.status === "CONFIRMED");

  if (confirmed.length < ev.maxSlots) {
    const candidate = active.find((r) => {
      if (r.status !== "WAITLIST") return false;
      if (!ev.maxPerClass) return true;
      return (
        confirmed.filter((c) => c.className === r.className).length <
        ev.maxPerClass
      );
    });
    if (candidate) {
      await updateDoc(doc(db, "registrations", candidate.id), {
        status: "CONFIRMED"
      });
      candidate.status = "CONFIRMED";
      promotedName = `${candidate.studentName} (${candidate.className})`;
    }
  }

  const finalConfirmed = active.filter((r) => r.status === "CONFIRMED").length;
  const finalWaitlist = active.filter((r) => r.status === "WAITLIST").length;
  await updateDoc(doc(db, "events", eventId), {
    confirmedCount: finalConfirmed,
    waitlistCount: finalWaitlist,
    updatedAt: Date.now()
  });

  return { promotedName };
}

export async function setRegistrationAttendance(
  regId: string,
  attended: boolean
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    store.registrations = store.registrations.map((r) =>
      r.id === regId ? { ...r, attended } : r
    );
    writeLocalStore(store);
    return;
  }
  await updateDoc(doc(db, "registrations", regId), { attended });
}

// ============================================================================
// 5. EVENT PHOTOS (ALBUM ẢNH KỶ NIỆM TÙY CHỌN — NÉN WEBP GỌN NHẸ)
// ============================================================================
export function subscribeEventPhotos(
  eventId: string,
  callback: (photos: EventPhoto[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    return subscribeLocal(() => {
      const list = readLocalStore()
        .photos.filter((p) => p.eventId === eventId)
        .sort((a, b) => a.createdAt - b.createdAt);
      callback(list);
    });
  }

  const q = query(
    collection(db, "event_photos"),
    where("eventId", "==", eventId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as EventPhoto), id: d.id }))
        .sort((a, b) => a.createdAt - b.createdAt);
      callback(list);
    },
    () => callback([])
  );
}

export async function addEventPhoto(params: {
  eventId: string;
  ownerId: string;
  dataUrl: string;
  caption: string;
}): Promise<void> {
  const now = Date.now();
  const id = "ph-" + now.toString(36) + "-" + Math.random().toString(36).slice(2, 5);
  const photo: EventPhoto = {
    id,
    eventId: params.eventId,
    ownerId: params.ownerId,
    dataUrl: params.dataUrl,
    caption: params.caption.trim(),
    createdAt: now
  };

  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    store.photos.push(photo);
    writeLocalStore(store);
    return;
  }

  await setDoc(doc(db, "event_photos", id), photo);
}

export async function deleteEventPhoto(photoId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const store = readLocalStore();
    store.photos = store.photos.filter((p) => p.id !== photoId);
    writeLocalStore(store);
    return;
  }
  await deleteDoc(doc(db, "event_photos", photoId));
}

// ============================================================================
// 6. KHỞI TẠO NHANH DỮ LIỆU MẪU TRÊN FIREBASE HOẶC RESET LOCAL
// ============================================================================
export async function seedSampleEvents(
  currentTeacher: TeacherProfile
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const seeded = buildSeedDataset();
    writeLocalStore({
      settings: getDefaultSchoolSettings(),
      teachers: DEMO_TEACHERS,
      events: seeded.events,
      registrations: seeded.registrations.map((r) => ({
        ...r,
        contactPhone: r.contactPhone || ""
      })),
      photos: seeded.photos
    });
    return;
  }

  const seeded = buildSeedDataset(currentTeacher);
  const schoolRef = doc(db, "settings", "school");
  const schoolSnap = await getDoc(schoolRef);
  const defaults = getDefaultSchoolSettings();

  const batch = writeBatch(db);

  if (!schoolSnap.exists()) {
    batch.set(schoolRef, defaults);
  } else {
    const existing = schoolSnap.data() as Partial<SchoolSettings>;
    if (!existing.portalName) {
      batch.set(
        schoolRef,
        { ...defaults, ...existing, portalName: defaults.portalName },
        { merge: true }
      );
    }
  }

  for (const ev of seeded.events) {
    batch.set(doc(db, "events", ev.id), ev);
  }
  for (const r of seeded.registrations) {
    const { id: regId, pin, contactPhone, ...pub } = r;
    batch.set(doc(db, "registrations", regId), pub);
    batch.set(doc(db, "registration_contacts", regId), {
      eventId: r.eventId,
      ownerId: r.ownerId,
      contactPhone: contactPhone || "",
      createdAt: r.createdAt
    });
    batch.set(doc(db, "registration_pins", `${regId}_${pin}`), {
      regId,
      createdAt: r.createdAt
    });
  }
  for (const ph of seeded.photos) {
    batch.set(doc(db, "event_photos", ph.id), ph);
  }

  await batch.commit();
}
