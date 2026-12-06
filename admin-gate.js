// Admin sign-in gate for monitor.html and previous-logs.html.
// Enabled by ADMIN_GATE_ENABLED in firebase-config.js. Fails closed: the page stays covered until an admin is signed in.
(function () {
  if (typeof ADMIN_GATE_ENABLED === "undefined" || !ADMIN_GATE_ENABLED) return;
  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const adminEmail = (typeof ADMIN_EMAIL === "string" ? ADMIN_EMAIL : "").trim().toLowerCase();
  const isAdmin = (u) => !!u && (!adminEmail || (u.email || "").toLowerCase() === adminEmail);

  const overlay = document.createElement("div");
  overlay.id = "admin-gate";
  overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:#0a0a0a;display:flex;align-items:center;justify-content:center;font-family:Inter,sans-serif;padding:16px";
  overlay.innerHTML = `
    <form id="admin-gate-form" style="width:100%;max-width:340px;background:#171717;border:1px solid #262626;border-radius:16px;padding:24px;color:#fafafa">
      <div style="font-size:18px;font-weight:800">Admin sign-in</div>
      <div style="font-size:12px;color:#a3a3a3;margin:4px 0 16px">Live Production · Administrator Mode</div>
      <input id="admin-gate-email" type="email" autocomplete="username" placeholder="Email" required style="width:100%;box-sizing:border-box;margin-bottom:8px;padding:10px 12px;border-radius:8px;border:1px solid #404040;background:#0a0a0a;color:#fafafa;font-size:14px" />
      <input id="admin-gate-password" type="password" autocomplete="current-password" placeholder="Password" required style="width:100%;box-sizing:border-box;margin-bottom:8px;padding:10px 12px;border-radius:8px;border:1px solid #404040;background:#0a0a0a;color:#fafafa;font-size:14px" />
      <div id="admin-gate-error" style="min-height:18px;font-size:12px;color:#f87171;margin-bottom:8px"></div>
      <button id="admin-gate-submit" type="submit" style="width:100%;padding:10px;border:0;border-radius:8px;background:#22c55e;color:#052e16;font-weight:700;font-size:14px;cursor:pointer">Sign in</button>
    </form>`;

  const signOutBtn = document.createElement("button");
  signOutBtn.id = "admin-signout-btn";
  signOutBtn.textContent = "Sign out";
  signOutBtn.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:9999;display:none;padding:6px 12px;border-radius:999px;border:1px solid #404040;background:#171717;color:#d4d4d4;font-size:11px;font-weight:600;cursor:pointer;opacity:.85";
  signOutBtn.addEventListener("click", () => auth.signOut().then(() => location.reload()));

  document.documentElement.appendChild(overlay);
  document.documentElement.appendChild(signOutBtn);
  const errEl = overlay.querySelector("#admin-gate-error");
  let signedInViaForm = false;

  overlay.querySelector("#admin-gate-form").addEventListener("submit", (e) => {
    e.preventDefault();
    errEl.textContent = "";
    signedInViaForm = true;
    auth.signInWithEmailAndPassword(overlay.querySelector("#admin-gate-email").value.trim(), overlay.querySelector("#admin-gate-password").value)
      .catch(() => { signedInViaForm = false; errEl.textContent = "Wrong email or password."; });
  });

  auth.onAuthStateChanged((user) => {
    if (user && !isAdmin(user)) {
      signedInViaForm = false;
      errEl.textContent = "This account is not an admin.";
      auth.signOut();
      return;
    }
    if (user) {
      overlay.style.display = "none";
      signOutBtn.style.display = "block";
      // Database listeners started before sign-in were rejected; reload so they start with the auth token.
      if (signedInViaForm) location.reload();
    } else {
      overlay.style.display = "flex";
      signOutBtn.style.display = "none";
    }
  });
})();
