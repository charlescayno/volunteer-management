// Single source of truth for the Firebase web config (shared by every page).
// Loaded after the Firebase SDK scripts and before the page's own JS.
// NOTE: these keys are public client identifiers; access is controlled by Firebase security rules.
const firebaseConfig = {
  apiKey: "AIzaSyAopT_3aZ07Jg2NIcfx-z14AvTwASTTp94",
  authDomain: "volunteer-management-f22fa.firebaseapp.com",
  databaseURL:
    "https://volunteer-management-f22fa-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "volunteer-management-f22fa",
  storageBucket: "volunteer-management-f22fa.firebasestorage.app",
  messagingSenderId: "213540250",
  appId: "1:213540250:web:f5fd4e03af271fe532ae23",
  measurementId: "G-SDXRQS2HH9",
};

// Admin sign-in gate for monitor.html / previous-logs.html (see SECURITY_SETUP.md).
// Leave false until the admin user exists in Firebase Authentication, otherwise the admin pages will be locked.
const ADMIN_GATE_ENABLED = false;
// Google accounts allowed into the admin pages (must match the emails in database.rules.json).
const ADMIN_EMAILS = ["cfcayno@gmail.com"];
