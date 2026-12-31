import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from "firebase/auth";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  orderBy,
  Firestore
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: (import.meta as any).env?.VITE_FIREBASE_API_KEY,
  authDomain: (import.meta as any).env?.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: (import.meta as any).env?.VITE_FIREBASE_PROJECT_ID,
  storageBucket: (import.meta as any).env?.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: (import.meta as any).env?.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: (import.meta as any).env?.VITE_FIREBASE_APP_ID,
};

// Check if we have standard config values populated
const hasConfig = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

let app: any;
let auth: any;
let db: any;
let isMock = true;

if (hasConfig) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
    isMock = false;
    console.log("Firebase initialized successfully with credentials.");
  } catch (error) {
    console.warn("Firebase init notice: Falling back to secure local emulation.", error);
    isMock = true;
  }
} else {
  console.log("No Firebase config detected. Running on secure local storage emulation.");
  isMock = true;
}

// SIMULATED EMBEDDED ENGINE
class MockAuth {
  private listeners: ((user: any) => void)[] = [];
  private currentUser: any = null;

  constructor() {
    // Check if user is cached in local session
    try {
      const savedUser = localStorage.getItem("zoya_mock_user");
      if (savedUser) {
        this.currentUser = JSON.parse(savedUser);
      }
    } catch {
      this.currentUser = null;
    }
    // Async trigger
    setTimeout(() => {
      this.triggerListeners();
    }, 100);
  }

  private triggerListeners() {
    this.listeners.forEach(cb => cb(this.currentUser));
  }

  onAuthStateChanged(callback: (user: any) => void) {
    this.listeners.push(callback);
    callback(this.currentUser);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  async signInWithPopup() {
    // Prompt-simulation or auto-sign in
    const mockUser = {
      uid: "mock-user-123",
      displayName: "Abhishek",
      email: "angurabhishek8@gmail.com",
      photoURL: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&h=200&fit=crop",
    };
    this.currentUser = mockUser;
    try {
      localStorage.setItem("zoya_mock_user", JSON.stringify(mockUser));
    } catch {
      // ignore storage restrictions
    }
    this.triggerListeners();
    return { user: mockUser };
  }

  async signOut() {
    this.currentUser = null;
    try {
      localStorage.removeItem("zoya_mock_user");
    } catch {
      // ignore storage restrictions
    }
    this.triggerListeners();
  }

  get user() {
    return this.currentUser;
  }
}

class MockFirestore {
  addDoc(collName: string, data: any) {
    const key = `mock_firestore_${collName}`;
    const items = this.getItems(collName);
    const sanitizedUrl = typeof data?.url === "string" && data.url.startsWith("blob:") ? "" : data?.url;
    const newDoc = {
      id: Math.random().toString(36).substring(2, 11),
      ...data,
      ...(sanitizedUrl !== undefined ? { url: sanitizedUrl } : {}),
      createdAt: new Date().toISOString(),
    };
    items.push(newDoc);
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // Prune oldest items until the new record fits inside localStorage quota
      while (items.length > 1) {
        items.shift();
        try {
          localStorage.setItem(key, JSON.stringify(items));
          return newDoc;
        } catch {
          // continue pruning
        }
      }
      console.warn("[Local Vault] Record too large for browser storage quota; kept in memory for this session.");
    }
    return newDoc;
  }

  getItems(collName: string) {
    const key = `mock_firestore_${collName}`;
    try {
      const saved = localStorage.getItem(key);
      if (!saved) return [];
      return JSON.parse(saved);
    } catch {
      return [];
    }
  }

  query(collName: string, ...constraints: any[]) {
    let items = this.getItems(collName);
    // Apply sorting/filtering constraint mocks
    for (const cons of constraints) {
      if (cons.type === "where") {
        items = items.filter((item: any) => {
          const val = item[cons.field];
          if (cons.op === "==") return val === cons.val;
          return true;
        });
      }
    }
    // Sort descending by default
    items.sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return items;
  }
}

const mockAuthInstance = new MockAuth();
const mockDbInstance = new MockFirestore();

// Unified API Wrappers
export const getActiveUser = () => {
  return isMock ? mockAuthInstance.user : auth?.currentUser;
};

export const subscribeToAuth = (callback: (user: any) => void) => {
  if (isMock) {
    return mockAuthInstance.onAuthStateChanged(callback);
  } else {
    return onAuthStateChanged(auth, callback);
  }
};

export const loginWithGoogle = async () => {
  if (isMock) {
    return mockAuthInstance.signInWithPopup();
  } else {
    const provider = new GoogleAuthProvider();
    return signInWithPopup(auth, provider);
  }
};

export const logoutUser = async () => {
  if (isMock) {
    return mockAuthInstance.signOut();
  } else {
    return signOut(auth);
  }
};

export const saveDocument = async (collName: string, data: any) => {
  if (isMock) {
    return mockDbInstance.addDoc(collName, data);
  } else {
    return addDoc(collection(db, collName), {
      ...data,
      createdAt: new Date()
    });
  }
};

export const getDocuments = async (collName: string, userId?: string) => {
  if (isMock) {
    const constraints = userId ? [{ type: "where", field: "userId", op: "==", val: userId }] : [];
    return mockDbInstance.query(collName, ...constraints);
  } else {
    try {
      let q = collection(db, collName);
      const docsSnap = await getDocs(q);
      const results: any[] = [];
      docsSnap.forEach((doc) => {
        results.push({ id: doc.id, ...doc.data() });
      });
      // Sort client side for compatibility
      results.sort((a: any, b: any) => {
        const aTime = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.createdAt || 0).getTime();
        const bTime = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.createdAt || 0).getTime();
        return bTime - aTime;
      });
      if (userId) {
        return results.filter(item => item.userId === userId);
      }
      return results;
    } catch (e) {
      console.warn("Firestore read notice, falling back to read local mock", e);
      const constraints = userId ? [{ type: "where", field: "userId", op: "==", val: userId }] : [];
      return mockDbInstance.query(collName, ...constraints);
    }
  }
};
