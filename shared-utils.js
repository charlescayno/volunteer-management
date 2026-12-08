// Shared utilities across index.html, register.html, monitor.html, and previous-logs.html.

function vmEscapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function vmGetPHDate() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

// Non-blocking toast notification for pages that don't define their own showToast
let _vmToastTimer = null;
function vmShowToast(message, type = "info", duration = 3500) {
  let el = document.getElementById("vm-shared-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "vm-shared-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.className = "fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-opacity duration-200 opacity-0";
    el.innerHTML = `<div class="bg-neutral-900 border border-neutral-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 max-w-[90vw]">
      <span id="vm-shared-toast-icon" class="material-icons-round text-base flex-shrink-0"></span>
      <span id="vm-shared-toast-msg" class="leading-snug"></span>
    </div>`;
    document.body.appendChild(el);
  }
  const iconEl = el.querySelector("#vm-shared-toast-icon");
  const msgEl = el.querySelector("#vm-shared-toast-msg");
  const iconMap = {
    error: { name: "error_outline", color: "text-red-400" },
    warning: { name: "warning_amber", color: "text-amber-400" },
    success: { name: "check_circle", color: "text-green-400" },
    info: { name: "info", color: "text-sky-400" },
  };
  const cfg = iconMap[type] || iconMap.info;
  iconEl.textContent = cfg.name;
  iconEl.className = `material-icons-round text-base flex-shrink-0 ${cfg.color}`;
  msgEl.textContent = message;

  el.classList.remove("opacity-0");
  el.classList.add("opacity-100");
  if (_vmToastTimer) clearTimeout(_vmToastTimer);
  _vmToastTimer = setTimeout(() => {
    el.classList.remove("opacity-100");
    el.classList.add("opacity-0");
  }, duration);
}

// Accessible modal close helper: Escape key + backdrop click for all .fixed modals
function vmInitModalDismiss() {
  if (window.__vmModalDismissInit) return;
  window.__vmModalDismissInit = true;

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const openModals = Array.from(document.querySelectorAll('[id$="-modal"]:not(.hidden)'));
    const topModal = openModals[openModals.length - 1];
    if (!topModal) return;
    const closeBtn =
      topModal.querySelector('[id$="-close"]') ||
      topModal.querySelector('[id$="-cancel"]') ||
      topModal.querySelector('[id$="-done-btn"]');
    if (closeBtn) closeBtn.click();
    else topModal.classList.add("hidden");
  });

  document.addEventListener("click", (e) => {
    const target = e.target;
    if (!target || !target.id || !target.id.endsWith("-modal")) return;
    if (target.classList.contains("hidden")) return;
    const closeBtn =
      target.querySelector('[id$="-close"]') ||
      target.querySelector('[id$="-cancel"]') ||
      target.querySelector('[id$="-done-btn"]');
    if (closeBtn) closeBtn.click();
    else target.classList.add("hidden");
  });
}

// Theme toggle helper for dark-first admin pages (monitor.html & previous-logs.html)
function vmInitAdminThemeToggle(btnId = "theme-toggle-btn", iconId = "theme-toggle-icon") {
  const btn = document.getElementById(btnId);
  const icon = document.getElementById(iconId);
  const syncIcon = () => {
    if (!icon) return;
    const isLight = document.documentElement.classList.contains("light-theme");
    icon.textContent = isLight ? "dark_mode" : "light_mode";
  };
  syncIcon();
  if (!btn || btn.dataset.vmThemeBound) return;
  btn.dataset.vmThemeBound = "1";
  btn.addEventListener("click", () => {
    document.documentElement.classList.toggle("light-theme");
    const isLight = document.documentElement.classList.contains("light-theme");
    localStorage.setItem("vm-theme", isLight ? "light" : "dark");
    syncIcon();
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", vmInitModalDismiss);
  } else {
    vmInitModalDismiss();
  }
}
