// Single source of truth for the Firebase web config (shared by every page).
// Loaded after the Firebase SDK scripts and before the page's own JS.
// NOTE: these keys are public client identifiers; access is controlled by Firebase security rules.
const firebaseConfig = {
  apiKey: "AIzaSyB8ahT56WbEUaGAymsRNNA-DrfZnUnWIwk",
  authDomain: "test-database-55379.firebaseapp.com",
  databaseURL:
    "https://test-database-55379-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "test-database-55379",
  storageBucket: "test-database-55379.firebasestorage.app",
  messagingSenderId: "933688602756",
  appId: "1:933688602756:web:392a3a4ce040cb9d4452d1",
  measurementId: "G-1LSTC0N3NJ",
};

// Admin sign-in gate for monitor.html / previous-logs.html (see SECURITY_SETUP.md).
// Leave false until the admin user exists in Firebase Authentication, otherwise the admin pages will be locked.
const ADMIN_GATE_ENABLED = false;
// Email of the admin account (must match the email in database.rules.json). Empty = any signed-in user.
const ADMIN_EMAIL = "";
