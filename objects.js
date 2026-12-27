(() => {
  const strip = document.querySelector(".strip");
  const items = [...strip.querySelectorAll(".piece")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const portrait = document.querySelector(".about-portrait video");
  const toggle = document.querySelector(".about-portrait button");
  let inView = false;
  let playPortrait = !reduced.matches;

  function updateToggle() {
    toggle.hidden = false;
    toggle.classList.toggle("playing", !portrait.paused);
    toggle.setAttribute("aria-label", portrait.paused ? "Воспроизвести видео" : "Приостановить видео");
  }
  function syncPortrait() {
    if (inView && playPortrait && !document.hidden) {
      portrait.play().catch(updateToggle);
    } else {
      portrait.pause();
      updateToggle();
    }
  }
  toggle.addEventListener("click", () => {
    playPortrait = portrait.paused;
    syncPortrait();
  });
  portrait.addEventListener("playing", updateToggle);
  portrait.addEventListener("pause", updateToggle);
  reduced.addEventListener("change", () => {
    playPortrait = !reduced.matches;
    syncPortrait();
  });
  document.addEventListener("visibilitychange", syncPortrait);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPortrait();
  }).observe(portrait);

  for (const link of document.querySelectorAll(".home-link")) {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(null, "", location.pathname + location.search);
      window.scrollTo({ top: 0, behavior: "instant" });
      location.reload();
    });
  }

  const narrow = matchMedia("(max-width: 1023px)");
  const header = document.querySelector(".os03-header");
  const menuToggle = header.querySelector(".mobile-toggle");
  const nav = header.querySelector("nav");
  const about = document.querySelector("#about");
  const content = [document.querySelector("main"), document.querySelector("footer")];

  function alignMobileHeader() {
    if (!narrow.matches) return;
    const progress = Math.min(1, Math.max(0, scrollY / 144));
    const rect = about.getBoundingClientRect();
    header.style.setProperty("--start", reduced.matches ? Number(scrollY <= 0) : 1 - progress);
    header.classList.toggle("on-about", rect.top <= 48 && rect.bottom > 49);
  }

  function setMenu(open) {
    header.classList.toggle("menu-open", open);
    menuToggle.textContent = open ? "Закрыть" : "Меню";
    menuToggle.setAttribute("aria-expanded", String(open));
    for (const section of content) section.inert = open;
    nav.inert = narrow.matches && !open;
    if (open) nav.scrollTop = 0;
  }

  menuToggle.addEventListener("click", () => setMenu(!header.classList.contains("menu-open")));
  header.addEventListener("click", event => {
    if (header.classList.contains("menu-open") && event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && header.classList.contains("menu-open")) {
      setMenu(false);
      menuToggle.focus({ preventScroll: true });
    }
  });
  narrow.addEventListener("change", () => {
    setMenu(false);
    alignMobileHeader();
  });
  window.addEventListener("scroll", alignMobileHeader, { passive: true });
  window.addEventListener("resize", alignMobileHeader);
  window.addEventListener("pageshow", alignMobileHeader);
  reduced.addEventListener("change", alignMobileHeader);
  new ResizeObserver(alignMobileHeader).observe(document.querySelector("main"));
  setMenu(false);
  alignMobileHeader();

  const filters = [...document.querySelectorAll(".project-filters button")];
  const picker = document.querySelector(".category-picker select");
  const pickerLabel = document.querySelector(".category-picker span");
  for (const button of filters) picker.add(new Option(button.textContent, button.dataset.filter));
  pickerLabel.textContent = picker.selectedOptions[0].textContent;
  picker.addEventListener("change", () => filterProjects(picker.value));
  let visible = items.filter(item => !item.hidden);
  let category = "featured";
  let transition = 0;
  let active, drag, inertia, suppressClick = false;

  function highlight(item) {
    if (item === active) return;
    active?.classList.remove("current");
    active = item;
    active?.classList.add("current");
  }

  function center(item) {
    cancelAnimationFrame(inertia);
    highlight(item);
    strip.scrollTo({
      left: item.offsetLeft + (item.offsetWidth - strip.clientWidth) / 2,
      behavior: reduced.matches ? "instant" : "smooth",
    });
  }

  function telegramDraft(message) {
    return "https://t.me/olkostt?text=" + encodeURIComponent("Оля, здравствуйте! " + message);
  }
  for (const offer of document.querySelectorAll(".os-offer")) {
    const title = offer.querySelector("h3").textContent.replaceAll("\u00a0", " ");
    offer.querySelector('.offer-links a[href^="https://t.me/"]').href = telegramDraft("Меня интересует услуга «" + title + "».");
  }

  // On phones, highlight the project closest to the center.
  function labelNearest() {
    if (!narrow.matches || drag) return;
    const center = strip.scrollLeft + strip.clientWidth / 2;
    const distance = item => Math.abs(item.offsetLeft + item.offsetWidth / 2 - center);
    highlight(visible.reduce((a, b) => distance(a) < distance(b) ? a : b));
  }
  strip.addEventListener("scroll", labelNearest, { passive: true });
  new ResizeObserver(labelNearest).observe(strip);
  narrow.addEventListener("change", () => narrow.matches ? labelNearest() : highlight());

  function matchesCategory(item, value) {
    return item.dataset.category.split(" ").includes(value);
  }

  function showCategory(value, position) {
    category = value;
    picker.value = value;
    pickerLabel.textContent = picker.selectedOptions[0].textContent;
    highlight();
    for (const button of filters) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === value));
    }
    visible = items.filter(item => {
      item.hidden = !matchesCategory(item, value);
      return !item.hidden;
    });
    // Keep tab order and arrow navigation in sync with the category's first project.
    const first = visible.findIndex(item => item.dataset.firstIn === value);
    if (first > 0) visible.unshift(...visible.splice(first, 1));
    strip.querySelector(".shelf").append(...visible);
    const selected = visible.find(item => item.id === position?.id);
    const left = selected && position.width !== strip.clientWidth
      ? selected.offsetLeft + (selected.offsetWidth - strip.clientWidth) / 2
      : position?.left ?? 0;
    strip.scrollTo({ left, behavior: "instant" });
    labelNearest();
  }

  async function filterProjects(value) {
    const change = ++transition;
    cancelAnimationFrame(inertia);
    for (const item of visible) item.getAnimations().forEach(animation => animation.cancel());
    if (value === category) return;
    if (reduced.matches) return showCategory(value);

    const before = new Map(visible.map(item => [item, item.getBoundingClientRect()]));
    const leaving = visible.filter(item => !matchesCategory(item, value));
    const fades = leaving.map(item => item.animate(
      { opacity: [1, 0] }, { duration: 140, fill: "forwards" }
    ));
    await Promise.allSettled(fades.map(animation => animation.finished));
    if (change !== transition) return;
    fades.forEach(animation => animation.cancel());
    showCategory(value);

    // Move surviving pieces from their previous screen positions, without moving the toolbar.
    for (const item of visible) {
      const from = before.get(item);
      const to = item.getBoundingClientRect();
      if (to.left >= strip.clientWidth || to.right <= 0) continue;
      const start = from && from.left < strip.clientWidth && from.right > 0
        ? { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`, opacity: 1 }
        : { transform: "translateY(8px)", opacity: 0 };
      item.animate([start, { transform: "none", opacity: 1 }], {
        duration: 360, easing: "cubic-bezier(.2,.72,.24,1)"
      });
    }
  }
  for (const button of filters) {
    button.addEventListener("click", () => filterProjects(button.dataset.filter));
  }

  // Browser Back restores its own history entry. A case's home links open a new entry.
  function rememberGallery(item) {
    const gallery = { category, left: strip.scrollLeft, width: strip.clientWidth, id: item.id, href: item.href };
    history.replaceState({ ...history.state, gallery }, "");
    try {
      sessionStorage.setItem("project-gallery", JSON.stringify(gallery));
    } catch { /* Storage may be disabled. Browser Back still has its history entry. */ }
  }
  function restoreGallery() {
    let saved = history.state?.gallery;
    if (!saved && location.hash === "#projects" && document.referrer) {
      try {
        const last = JSON.parse(sessionStorage.getItem("project-gallery"));
        if (last?.href === document.referrer) saved = last;
      } catch { /* Ignore unavailable session storage. */ }
    }
    if (saved && filters.some(button => button.dataset.filter === saved.category)) {
      showCategory(saved.category, saved);
    } else {
      labelNearest();
    }
  }
  const reloading = performance.getEntriesByType("navigation")[0]?.type === "reload";
  if (reloading) {
    // Reload keeps history.state and can also keep the previous case as referrer.
    const { gallery, ...state } = history.state ?? {};
    history.replaceState(state, "");
    showCategory("featured");
  } else {
    restoreGallery();
  }
  window.addEventListener("pageshow", event => {
    if (event.persisted) restoreGallery();
    else if (reloading) strip.scrollLeft = 0;
  });

  // Hint at horizontal swiping without changing the saved scroll position.
  function hintSwipe() {
    if (!narrow.matches || reduced.matches || location.hash || scrollY || strip.scrollLeft ||
        history.state?.gallery || performance.getEntriesByType("navigation")[0]?.type !== "navigate") return;
    try {
      if (sessionStorage.getItem("swipe-hint")) return;
      sessionStorage.setItem("swipe-hint", "shown");
    } catch { /* The hint also works when storage is disabled. */ }

    const hint = strip.querySelector(".shelf").animate([
      { transform: "translateX(0)", easing: "ease-in-out" },
      { transform: "translateX(max(-8vw, -36px))", offset: .42, easing: "ease-in-out" },
      { transform: "translateX(0)" },
    ], { delay: 500, duration: 920 });
    const controller = new AbortController();
    const cancel = () => hint.cancel();
    for (const event of ["pointerdown", "keydown", "scroll", "resize", "pagehide"]) {
      window.addEventListener(event, cancel, { capture: true, passive: true, signal: controller.signal });
    }
    reduced.addEventListener("change", cancel, { signal: controller.signal });
    hint.onfinish = hint.oncancel = () => controller.abort();
  }
  hintSwipe();

  items.forEach(item => {
    item.addEventListener("pointermove", (e) => {
      // Scrolling can move another object under a stationary cursor.
      if (!drag && !narrow.matches && e.pointerType === "mouse" && (e.movementX || e.movementY)) {
        highlight(item);
      }
    });
    item.addEventListener("pointerleave", (e) => {
      if (!narrow.matches && e.pointerType === "mouse" && active === item && !item.matches(":focus")) {
        highlight();
      }
    });
    item.addEventListener("click", e => {
      if (suppressClick && e.detail) return e.preventDefault();
      rememberGallery(item);
    });
    item.addEventListener("focus", () => {
      if (item.matches(":focus-visible")) center(item);
    });
    item.addEventListener("keydown", (e) => {
      const index = visible.indexOf(item);
      const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: visible.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      visible[next]?.focus({ preventScroll: true });
    });
  });

  // Keep native horizontal scrolling and vertical page gestures on touchscreens.
  strip.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(inertia);
    suppressClick = false;
    if (e.pointerType === "touch") return;
    e.target.setPointerCapture(e.pointerId);
    strip.scrollTo({ left: strip.scrollLeft, behavior: "instant" });
    drag = { id: e.pointerId, start: e.clientX, left: strip.scrollLeft, x: e.clientX, t: e.timeStamp, v: 0 };
  });

  strip.addEventListener("pointermove", e => {
    if (drag?.id !== e.pointerId) return;
    const dx = drag.start - e.clientX;
    if (!suppressClick) {
      if (Math.abs(dx) < 5) return;
      strip.classList.add("dragging");
      suppressClick = true;
      highlight();
    }
    const dt = Math.max(4, e.timeStamp - drag.t);
    drag.v = .6 * drag.v + .4 * (drag.x - e.clientX) / dt;
    drag.t = e.timeStamp;
    drag.x = e.clientX;
    strip.scrollLeft = drag.left + dx;
  });

  function release(e) {
    if (drag?.id !== e.pointerId) return;
    const { v, t } = drag;
    drag = null;
    strip.classList.remove("dragging");
    if (e.type !== "pointerup" || reduced.matches || !suppressClick || e.timeStamp - t > 80) return;
    const start = performance.now(), left = strip.scrollLeft;
    const distance = Math.min(3, Math.max(-3, v)) * 210;
    function coast(now) {
      const remaining = Math.exp(-(now - start) / 210);
      strip.scrollLeft = left + distance * (1 - remaining);
      if (Math.abs(distance * remaining) > .5) inertia = requestAnimationFrame(coast);
    }
    inertia = requestAnimationFrame(coast);
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) strip.addEventListener(event, release);
  strip.addEventListener("wheel", () => cancelAnimationFrame(inertia), { passive: true });
})();
