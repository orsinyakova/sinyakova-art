(function () {
  const header = document.querySelector(".os03-header");
  if (!header || header.classList.contains("om-fixed")) return;
  const nav = header.querySelector("nav"),
    box = header.querySelector(".os-inner");
  if (!nav || !box) return;
  const desktop = window.matchMedia("(min-width:1024px)");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "om-toggle";
  button.textContent = "Меню";
  button.setAttribute("aria-label", "Открыть меню");
  button.setAttribute("aria-expanded", "false");
  nav.prepend(button);
  header.classList.add("om-fixed");
  let frame = 0,
    compact = false,
    closeTimer;
  function expand(on) {
    clearTimeout(closeTimer);
    header.classList.toggle("om-expanded", on);
    button.setAttribute("aria-expanded", String(on || !compact));
  }
  function align() {
    frame = 0;
    const next = desktop.matches && window.scrollY > 32;
    if (next !== compact) {
      compact = next;
      header.classList.toggle("om-small", compact);
      expand(false);
    }
    const about = document.querySelector(".os03-about");
    const rect = about && about.getBoundingClientRect();
    header.classList.toggle("om-invert", !!rect && rect.top < 30 && rect.bottom > 30);
  }
  function tick() {
    if (!frame) frame = requestAnimationFrame(align);
  }
  function show() {
    if (compact) expand(true);
  }
  nav.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") show();
  });
  nav.addEventListener("pointerleave", () => {
    if (!nav.contains(document.activeElement)) closeTimer = setTimeout(() => expand(false), 170);
  });
  button.addEventListener("click", () => {
    show();
    nav.querySelector("a")?.focus({ preventScroll: true });
  });
  nav.addEventListener("focusout", (e) => {
    if (!nav.contains(e.relatedTarget)) expand(false);
  });
  nav.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && compact) {
      expand(false);
      button.focus({ preventScroll: true });
    }
  });
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) expand(false);
  });
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (compact && !nav.contains(e.target)) expand(false);
    },
    { passive: true },
  );
  window.addEventListener("scroll", tick, { passive: true });
  window.addEventListener("resize", tick);
  window.addEventListener("pageshow", tick);
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", tick, { once: true });
  align();
})();

(function () {
  const section = document.querySelector(".os03-about");
  const line = section && section.querySelector("p");
  if (!line || line.querySelector(".os-word")) return;
  const revealByTop = section.hasAttribute("data-reveal-by-top");
  if (!revealByTop && !matchMedia("(min-width:1024px)").matches) return;
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  if (reduced.matches) return;
  const tokens = line.textContent.split(/([ \n\t]+)/);
  const frag = document.createDocumentFragment(),
    words = [];
  for (const token of tokens) {
    if (!token) continue;
    if (!token.trim()) {
      frag.appendChild(document.createTextNode(token));
      continue;
    }
    const part = document.createElement("span");
    part.className = "os-word";
    part.textContent = token;
    frag.appendChild(part);
    words.push(part);
  }
  if (!words.length) return;
  line.replaceChildren(frag);
  let frame = 0,
    last = -1;
  function render() {
    frame = 0;
    const b = line.getBoundingClientRect();
    let start = innerHeight * 0.84;
    let distance = innerHeight * 0.64 + b.height * 0.36;
    // Keep the entire introduction readable when arriving at its menu anchor.
    if (revealByTop) {
      const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const end = b.top - section.getBoundingClientRect().top + inset;
      start = Math.max(start, end + innerHeight * 0.25);
      distance = start - end;
    }
    const progress = reduced.matches
      ? 1
      : Math.max(0, Math.min(1, (start - b.top) / distance));
    if (progress === last) return;
    last = progress;
    const front = progress * (words.length + 2);
    for (let i = 0; i < words.length; i++) {
      const ratio = Math.max(0, Math.min(1, (front - i) / 3));
      words[i].style.opacity = (0.14 + 0.86 * ratio).toFixed(3);
    }
  }
  function update() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("pageshow", update);
  reduced.addEventListener("change", update);
  if ("ResizeObserver" in window) {
    const obs = new ResizeObserver(update);
    obs.observe(line);
  }
  render();
})();
