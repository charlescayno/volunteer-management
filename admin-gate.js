// Admin sign-in gate for monitor.html and previous-logs.html (Google sign-in).
// Enabled by ADMIN_GATE_ENABLED in firebase-config.js; only emails listed in ADMIN_EMAILS are let in.
// Fails closed: the page stays covered until an allowed admin is signed in.
(function () {
  const gateOn = typeof ADMIN_GATE_ENABLED !== "undefined" && ADMIN_GATE_ENABLED;
  // Admin pages load their main script through this so, when the gate is on, it only starts AFTER sign-in:
  // database listeners then always begin with a valid auth token.
  let startPage = null, started = false;
  const runPage = () => { if (started || !startPage) return; started = true; startPage(); };
  window.loadAdminPage = function (src) {
    startPage = () => { const sc = document.createElement("script"); sc.src = src; sc.async = false; document.body.appendChild(sc); };
    if (!gateOn) runPage();
    else if (window.__adminReady) runPage();
  };
  if (!gateOn) return;
  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const allowed = (typeof ADMIN_EMAILS !== "undefined" ? ADMIN_EMAILS : []).map((e) => String(e).trim().toLowerCase()).filter(Boolean);
  const isAdmin = (u) => !!u && !!u.email && allowed.includes(u.email.toLowerCase());

  const overlay = document.createElement("div");
  overlay.id = "admin-gate";
  overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:#0a0a0a;display:flex;align-items:center;justify-content:center;font-family:Inter,sans-serif;padding:16px";
  overlay.innerHTML = `
    <div style="width:100%;max-width:340px;background:#171717;border:1px solid #262626;border-radius:16px;padding:24px;color:#fafafa">
      <div style="font-size:18px;font-weight:800">Admin sign-in</div>
      <div style="font-size:12px;color:#a3a3a3;margin:4px 0 20px">Live Production · Administrator Mode</div>
      <button id="admin-gate-google" type="button" style="width:100%;display:flex;align-items:center;justify-content:center;gap:10px;padding:11px;border:0;border-radius:8px;background:#ffffff;color:#1f1f1f;font-weight:600;font-size:14px;cursor:pointer">
        <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.5 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
        Sign in with Google
      </button>
      <div id="admin-gate-error" style="min-height:18px;font-size:12px;color:#f87171;margin-top:12px"></div>
    </div>`;

  const signOutBtn = document.createElement("button");
  signOutBtn.id = "admin-signout-btn";
  signOutBtn.textContent = "Sign out";
  signOutBtn.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:9999;display:none;padding:6px 12px;border-radius:999px;border:1px solid #404040;background:#171717;color:#d4d4d4;font-size:11px;font-weight:600;cursor:pointer;opacity:.85";
  signOutBtn.addEventListener("click", () => auth.signOut().then(() => location.reload()));

  document.documentElement.appendChild(overlay);
  document.documentElement.appendChild(signOutBtn);
  const errEl = overlay.querySelector("#admin-gate-error");
  window.__adminReady = false;

  overlay.querySelector("#admin-gate-google").addEventListener("click", () => {
    errEl.textContent = "";
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    auth.signInWithPopup(provider).catch((e) => {
      const code = (e && e.code) || "";
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        auth.signInWithRedirect(provider); // phones / strict browsers: full-page flow
      } else if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        if (code === "auth/unauthorized-domain") {
          const isFile = location.protocol === "file:";
          const host = location.hostname || location.origin;
          errEl.innerHTML = isFile
            ? `Google Sign-In cannot run from a <code>file://</code> URL. Open this page via <code>http://localhost</code> (e.g. Live Server) or your hosted site.`
            : `<code>${host}</code> is not authorised in Firebase. <a href="https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings" target="_blank" rel="noopener" style="color:#93c5fd;text-decoration:underline">Add it in Authentication &gt; Settings &gt; Authorized domains</a>.`;
        } else {
          errEl.textContent = "Sign-in failed. Please try again.";
        }
      }
    });
  });

  auth.onAuthStateChanged((user) => {
    if (user && !isAdmin(user)) {
      errEl.textContent = `${user.email || "This account"} is not allowed. Use an authorised Google account.`;
      auth.signOut();
      return;
    }
    if (user) {
      // Make sure the database really accepts this account before starting the page.
      user.getIdToken().then(() => firebase.database().ref("auditLogs").limitToFirst(1).once("value")).then(() => {
        overlay.style.display = "none";
        signOutBtn.style.display = "block";
        window.__adminReady = true;
        runPage();
      }).catch((e) => {
        overlay.style.display = "flex";
        signOutBtn.style.display = "block";
        errEl.textContent = `Signed in as ${user.email}, but the database rejected this account (${(e && e.code) || (e && e.message) || "error"}). Check database.rules.json is published with this email.`;
      });
    } else {
      window.__adminReady = false;
      overlay.style.display = "flex";
      signOutBtn.style.display = "none";
    }
  });
})();
