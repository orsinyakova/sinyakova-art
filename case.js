const project = document.querySelector(".project");
const panels = [...project.querySelectorAll("figure")];
const desktop = matchMedia("(min-width: 960px)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// Keep the same point of the selected image in view as the gallery changes width.
function resizeGallery(index, y) {
  const before = panels.map(panel => panel.getBoundingClientRect());
  const anchor = before[index];
  const fraction = Math.max(0, Math.min(1, (y - anchor.top) / anchor.height));
  const top = window.scrollY < 96;
  const expanded = project.classList.toggle("expanded");
  for (const button of project.querySelectorAll(".enlarge")) {
    button.setAttribute("aria-label", expanded ? "Вернуть описание проекта" : "Раскрыть галерею на всю ширину");
  }
  if (!top) {
    const next = panels[index].getBoundingClientRect();
    window.scrollBy({top: next.top - anchor.top + fraction * (next.height - anchor.height), behavior: "instant"});
  }
  if (reduced.matches) return;
  panels.forEach((panel, i) => {
    const from = before[i];
    const to = panel.getBoundingClientRect();
    if (Math.max(from.bottom, to.bottom) < 0 || Math.min(from.top, to.top) > innerHeight) return;
    panel.animate([
      {transformOrigin: "0 0", transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`},
      {transformOrigin: "0 0", transform: "none"}
    ], {duration: 420, easing: "cubic-bezier(.2,.72,.24,1)"});
  });
}

panels.forEach((panel, index) => {
  const button = document.createElement("button");
  button.className = "enlarge";
  button.type = "button";
  button.setAttribute("aria-label", "Раскрыть галерею на всю ширину");
  button.addEventListener("click", e => resizeGallery(index, e.detail ? e.clientY : innerHeight / 2));
  panel.append(button);
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || !desktop.matches || !project.classList.contains("expanded")) return;
  const y = innerHeight / 2;
  const index = panels.findIndex(panel => panel.getBoundingClientRect().bottom >= y);
  resizeGallery(index < 0 ? panels.length - 1 : index, y);
});
desktop.addEventListener("change", () => {
  project.classList.remove("expanded");
  for (const button of project.querySelectorAll(".enlarge")) {
    button.setAttribute("aria-label", "Раскрыть галерею на всю ширину");
  }
});
