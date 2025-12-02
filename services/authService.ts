import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  signOut,
  sendPasswordResetEmail,
  fetchSignInMethodsForEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  UserCredential
} from 'firebase/auth';
import { doc, setDoc, getDoc, getDocs, collection, serverTimestamp, updateDoc, addDoc } from 'firebase/firestore';
import { auth, googleProvider, db } from './firebase';

export interface UserData {
  uid?: string; 
  email: string;
  name: string;
  division?: string | null;
  team?: string | null;
  position?: string | null;
  title?: string | null;
  role: string;
  isAdmin?: boolean; // Added for Admin role
  provider: string;
  photoURL?: string | null; 
}

export interface LoginLog {
  uid: string;
  email: string;
  timestamp: any;
  userAgent: string;
  provider: string;
}

// Internal helper to log login events
const logLoginEvent = async (user: any, provider: string) => {
  try {
    await addDoc(collection(db, 'login_logs'), {
      uid: user.uid,
      email: user.email,
      timestamp: serverTimestamp(),
      userAgent: navigator.userAgent,
      provider: provider
    });
  } catch (error) {
    console.error("Failed to log login event:", error);
    // Logging failure should not block the user
  }
};

// Get All Users (for mapping IDs to Names and Photos)
export const getAllUsers = async (): Promise<UserData[]> => {
    try {
        const querySnapshot = await getDocs(collection(db, 'users'));
        const users: UserData[] = [];
        querySnapshot.forEach((doc) => {
            users.push({ uid: doc.id, ...doc.data() } as UserData);
        });
        return users;
    } catch (error) {
        console.error("Error fetching users:", error);
        return [];
    }
};

// Update User Profile by Admin
export const updateUserByAdmin = async (targetUid: string, updates: Partial<UserData>) => {
    try {
        const userRef = doc(db, 'users', targetUid);
        await updateDoc(userRef, {
            ...updates,
            updatedAt: serverTimestamp()
        });
    } catch (error: any) {
        console.error("Error updating user by admin:", error.code, error.message);
        throw error;
    }
};

// Check if email already exists with a different provider
export const checkEmailExists = async (email: string) => {
    try {
        const methods = await fetchSignInMethodsForEmail(auth, email);
        if (methods.length > 0) {
             if (methods.includes('google.com')) {
                 return { exists: true, provider: 'google' };
             }
             if (methods.includes('password')) {
                 return { exists: true, provider: 'password' };
             }
             return { exists: true, provider: 'other' };
        }
        return { exists: false, provider: null };
    } catch (error: any) {
        console.error("Error fetching sign in methods", error);
        return { exists: false, provider: null };
    }
}

// Sign up with Email/Password
export const signUpWithEmail = async (email: string, password: string, additionalData: Omit<UserData, 'email' | 'provider' | 'role' | 'uid'>) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    const userData: UserData = {
      email: user.email!,
      name: additionalData.name,
      division: additionalData.division || null,
      team: additionalData.team || null,
      position: additionalData.position || null,
      title: additionalData.title || null,
      role: 'user',
      isAdmin: false, // Default to false
      provider: 'password',
      photoURL: user.photoURL || null, 
    };

    await setDoc(doc(db, 'users', user.uid), {
      ...userData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Log the sign up (which is also a login)
    await logLoginEvent(user, 'password');

    return user;
  } catch (error) {
    throw error;
  }
};

// Sign in with Email/Password
export const signInWithEmail = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    
    // Log the login
    await logLoginEvent(userCredential.user, 'password');

    return userCredential.user;
  } catch (error) {
    throw error;
  }
};

// Sign in with Google
export const signInWithGoogle = async () => {
  try {
    const userCredential = await signInWithPopup(auth, googleProvider);
    
    // Log the login
    await logLoginEvent(userCredential.user, 'google');

    return userCredential.user;
  } catch (error) {
    throw error;
  }
};

// Check if user profile exists and handle creation/completion
export const handleGoogleUserProfile = async (user: any, additionalData?: Partial<UserData>) => {
  const userDocRef = doc(db, 'users', user.uid);
  const userDoc = await getDoc(userDocRef);

  if (!userDoc.exists()) {
    if (additionalData && additionalData.name) {
       const userData: UserData = {
        email: user.email!,
        name: additionalData.name,
        division: additionalData.division || null,
        team: additionalData.team || null,
        position: additionalData.position || null,
        title: additionalData.title || null,
        role: 'user',
        isAdmin: false, // Default to false
        provider: 'google',
        photoURL: user.photoURL || null, 
      };

      await setDoc(userDocRef, {
        ...userData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { status: 'created', userProfile: userData };
    } else {
        return { status: 'needs_completion' };
    }
  } else {
    const data = userDoc.data();
    if (!data.name) {
       return { status: 'needs_completion' };
    }
    // Update photoURL if changed in google (optional, or just use what's in DB)
    // For now we trust DB. But we might want to sync if DB is empty.
    if (!data.photoURL && user.photoURL) {
        await updateDoc(userDocRef, { photoURL: user.photoURL });
        data.photoURL = user.photoURL;
    }
    return { status: 'exists', userProfile: data };
  }
};


// Password Reset Email
export const resetPassword = async (email: string) => {
  try {
    const actionCodeSettings = {
      url: window.location.origin + '/reset-password',
      handleCodeInApp: false,
    };
    await sendPasswordResetEmail(auth, email, actionCodeSettings);
  } catch (error) {
    throw error;
  }
};

// Verify Reset Code
export const verifyResetCode = async (code: string) => {
    try {
        return await verifyPasswordResetCode(auth, code);
    } catch (error) {
        throw error;
    }
}

// Confirm Password Reset
export const confirmReset = async (code: string, newPassword: string) => {
    try {
        await confirmPasswordReset(auth, code, newPassword);
    } catch (error) {
        throw error;
    }
}

// Sign Out
export const logout = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
};
