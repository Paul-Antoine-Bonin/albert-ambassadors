/*
 * Albert Ambassadors plugin for albertschool.com.
 *
 * Paste once in the site's custom code (Webflow: Project settings > Custom code > Footer):
 *
 *   <script src="https://AMBASSADORS-HOST/embed.js" defer></script>
 *
 * Options (attributes on the script tag):
 *   data-label="Parler aux étudiants"   text of the floating button
 *   data-button="false"                 no floating button; open it from your own links instead
 *   data-lang="fr"                      reserved for a French version of the platform
 *
 * Any link or button with the attribute data-albert-ambassadors also opens the window:
 *   <a href="#" data-albert-ambassadors>Parler à un étudiant</a>
 *
 * And it can be opened from code: window.AlbertAmbassadors.open()
 */
(function () {
  if (window.AlbertAmbassadors) return
  var script = document.currentScript
  var origin = new URL(script.src).origin
  var label = script.getAttribute("data-label") || "Parler aux étudiants"
  var withButton = script.getAttribute("data-button") !== "false"
  var NAVY = "#202448", SKY = "#2EAEE0"

  var style = document.createElement("style")
  style.textContent = [
    ".aa-btn{position:fixed;right:20px;bottom:20px;z-index:2147483000;display:flex;align-items:center;gap:10px;",
    "padding:12px 18px 12px 12px;border:0;border-radius:999px;background:" + NAVY + ";color:#fff;cursor:pointer;",
    "font:600 15px/1 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 12px 30px -8px rgba(32,36,72,.55);transition:transform .2s}",
    ".aa-btn:hover{transform:translateY(-2px)}",
    ".aa-btn i{width:28px;height:28px;border-radius:50%;background:" + SKY + ";display:grid;place-items:center}",
    ".aa-ov{position:fixed;inset:0;z-index:2147483001;background:rgba(22,25,53,.55);display:flex;align-items:flex-end;justify-content:center;",
    "opacity:0;transition:opacity .25s}",
    ".aa-ov.on{opacity:1}",
    ".aa-win{position:relative;width:min(420px,100vw);height:min(820px,100dvh);background:#fff;border-radius:24px 24px 0 0;overflow:hidden;",
    "transform:translateY(30px);transition:transform .3s;box-shadow:0 30px 80px rgba(0,0,0,.35)}",
    ".aa-ov.on .aa-win{transform:none}",
    "@media(min-width:640px){.aa-ov{align-items:center}.aa-win{border-radius:28px}}",
    ".aa-win{display:flex;flex-direction:column}",
    ".aa-bar{flex:0 0 44px;display:flex;align-items:center;justify-content:space-between;padding:0 8px 0 16px;background:" + NAVY + ";",
    "color:#fff;font:600 13px/1 system-ui,-apple-system,sans-serif;letter-spacing:.02em}",
    ".aa-bar span{opacity:.85}",
    ".aa-win iframe{flex:1;width:100%;border:0;display:block}",
    ".aa-x{width:32px;height:32px;border-radius:50%;border:0;cursor:pointer;background:rgba(255,255,255,.14);color:#fff;font:20px/1 system-ui}",
    ".aa-x:hover{background:rgba(255,255,255,.25)}",
    "@media(prefers-reduced-motion:reduce){.aa-ov,.aa-win,.aa-btn{transition:none}}",
  ].join("")
  document.head.appendChild(style)

  var overlay = null, lastFocus = null

  function open() {
    if (overlay) return
    lastFocus = document.activeElement
    overlay = document.createElement("div")
    overlay.className = "aa-ov"
    overlay.setAttribute("role", "dialog")
    overlay.setAttribute("aria-modal", "true")
    overlay.setAttribute("aria-label", label)
    overlay.innerHTML =
      '<div class="aa-win"><div class="aa-bar"><span>Albert School · Ambassadeurs</span>' +
      '<button class="aa-x" type="button" aria-label="Fermer">×</button></div>' +
      '<iframe title="' + label + '" src="' + origin + '/platform" allow="clipboard-write"></iframe></div>'
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close() })
    overlay.querySelector(".aa-x").addEventListener("click", close)
    document.body.appendChild(overlay)
    document.documentElement.style.overflow = "hidden"
    requestAnimationFrame(function () { overlay.classList.add("on") })
    overlay.querySelector(".aa-x").focus()
  }

  function close() {
    if (!overlay) return
    var el = overlay
    overlay = null
    el.classList.remove("on")
    document.documentElement.style.overflow = ""
    setTimeout(function () { el.remove() }, 250)
    if (lastFocus && lastFocus.focus) lastFocus.focus()
  }

  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close() })
  // The platform can ask to close itself (e.g. after the request is sent).
  window.addEventListener("message", function (e) {
    if (e.origin === origin && e.data === "albert-ambassadors:close") close()
  })
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-albert-ambassadors]")
    if (t) { e.preventDefault(); open() }
  })

  if (withButton) {
    var btn = document.createElement("button")
    btn.type = "button"
    btn.className = "aa-btn"
    btn.innerHTML =
      '<i aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></i>' + label
    btn.addEventListener("click", open)
    document.body.appendChild(btn)
  }

  window.AlbertAmbassadors = { open: open, close: close }
})()
