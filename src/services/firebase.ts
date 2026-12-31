import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInAnonymously,
  updateProfile,
  User,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs,
  getDocFromServer,
  serverTimestamp,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Test initial connection as required by Firebase guide
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.warn("[Firebase] Offline or connectivity notice:", error.message);
    }
  }
}
testConnection();

// Structured Firestore error handling
export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface CustomerProfile {
  id: string;
  name: string;
  email?: string;
  phoneNumber?: string;
  phoneVerified?: boolean;
  isGuest?: boolean;
  guestTrialExpiresAt?: string;
  role: "customer" | "creator" | "admin";
  createdAt?: string;
  updatedAt?: string;
  aadhaarVerified?: boolean;
  aadhaarVerifiedAt?: string;
  maskedAadhaar?: string;
  age?: number;
  dob?: string;
}

export interface CustomerInquiryItem {
  id: string;
  customerId: string;
  customerName: string;
  query: string;
  response: string;
  createdAt: string;
}

// Fetch Customer Profile from Firestore
export async function getCustomerProfile(uid: string): Promise<CustomerProfile | null> {
  const docRef = doc(db, "users", uid);
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return snap.data() as CustomerProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }
}

// Remove undefined fields so Firestore setDoc never throws "Unsupported field value: undefined"
function stripUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned as Partial<T>;
}

// Create or update Customer Profile in Firestore
export async function createOrUpdateCustomerProfile(
  uid: string,
  data: {
    name: string;
    email?: string;
    phoneNumber?: string;
    phoneVerified?: boolean;
    isGuest?: boolean;
    guestTrialExpiresAt?: string;
    role?: "customer" | "creator" | "admin";
  }
): Promise<CustomerProfile> {
  const docRef = doc(db, "users", uid);
  const now = new Date().toISOString();

  // If email or name matches Abhishek, set creator role
  const isAbhishek =
    (data.name && data.name.toLowerCase().includes("abhishek")) ||
    (data.email && data.email.toLowerCase().includes("angurabhishek")) ||
    (data.email && data.email.toLowerCase().includes("abhishek"));

  const profile: CustomerProfile = {
    id: uid,
    name: data.name,
    email: data.email || (data.phoneNumber ? `${data.phoneNumber.replace(/\+/g, "")}@phone.zoya.ai` : ""),
    phoneNumber: data.phoneNumber || "",
    phoneVerified: data.phoneVerified ?? false,
    isGuest: data.isGuest ?? false,
    ...(data.guestTrialExpiresAt ? { guestTrialExpiresAt: data.guestTrialExpiresAt } : {}),
    role: isAbhishek ? "creator" : data.role || "customer",
    createdAt: now,
    updatedAt: now,
  };

  try {
    const existing = await getDoc(docRef);
    const existingData = existing.exists() ? (existing.data() as Partial<CustomerProfile>) : {};
    const profileToWrite = stripUndefined({
      ...profile,
      createdAt: existingData.createdAt || now,
      aadhaarVerified: existingData.aadhaarVerified,
      aadhaarVerifiedAt: existingData.aadhaarVerifiedAt,
      maskedAadhaar: existingData.maskedAadhaar,
      age: existingData.age,
      dob: existingData.dob,
    }) as CustomerProfile;
    await setDoc(docRef, profileToWrite, { merge: true });
    return profileToWrite;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

// Update Aadhaar 18+ verification in Firestore
export async function updateCustomerAadhaarVerification(
  uid: string,
  verification: {
    maskedAadhaar: string;
    age: number;
    dob?: string;
  }
): Promise<void> {
  const docRef = doc(db, "users", uid);
  const now = new Date().toISOString();
  try {
    await setDoc(
      docRef,
      stripUndefined({
        aadhaarVerified: true,
        aadhaarVerifiedAt: now,
        maskedAadhaar: verification.maskedAadhaar,
        age: verification.age,
        dob: verification.dob ?? null,
        updatedAt: now,
      }),
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

// Save customer interaction / inquiry log
export async function saveCustomerInquiry(
  uid: string,
  item: { customerName: string; query: string; response: string }
): Promise<void> {
  const colRef = collection(db, "users", uid, "inquiries");
  try {
    await addDoc(colRef, {
      ...item,
      customerId: uid,
      createdAt: new Date().toISOString(),
      timestamp: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/inquiries`);
  }
}

// Fetch past inquiries for the customer
export async function getCustomerInquiries(uid: string): Promise<CustomerInquiryItem[]> {
  const colRef = collection(db, "users", uid, "inquiries");
  try {
    const q = query(colRef, orderBy("createdAt", "desc"), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/inquiries`);
  }
}

export {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInAnonymously,
  updateProfile,
};
export type { User };
