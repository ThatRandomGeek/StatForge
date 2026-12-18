// Keep the layout viewport as the single anchor for the fixed mobile bar.
// Safari can move fixed overlays before focus and visual viewport events settle.
const app = document.getElementById("root")!;
const mobile = matchMedia("(max-width: 820px)");
let overlays: Element[] = [];
let frame = 0,
  settle = 0,
  blurUntil = 0;
const sizes = new ResizeObserver(schedule);
function measure() {
  frame = 0;
  const vv = window.visualViewport;
  const input = document.activeElement;
  const editing = input?.matches(
    "input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]",
  );
  const reduced = vv && vv.scale <= 1.01 && innerHeight - vv.height > 120;
  const typing = !!(
    mobile.matches &&
    reduced &&
    (editing || performance.now() < blurUntil)
  );
  const changed = document.body.classList.contains("typing") !== typing;
  document.body.classList.toggle("typing", typing);
  if (changed && typing && editing) input?.scrollIntoView({ block: "center" });
  let clearance = 0;
  if (mobile.matches && !typing) {
    for (const el of overlays) {
      const rect = el.getBoundingClientRect();
      // A badge lifted with the keyboard is no longer a bottom obstruction.
      const gap = innerHeight - rect.bottom;
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        rect.height <= 96 &&
        gap <= 48 &&
        rect.top < innerHeight &&
        rect.right > 0 &&
        rect.left < innerWidth &&
        getComputedStyle(el).visibility !== "hidden"
      ) {
        clearance = Math.max(clearance, Math.ceil(innerHeight - rect.top) + 4);
      }
    }
  }
  const root = document.documentElement;
  root.style.setProperty("--badge-space", clearance + "px");
  const bar = app.querySelector("nav");
  // Reconcile a displaced fixed layer after dismissal without accumulating offsets.
  if (bar && mobile.matches && !typing && (!vv || vv.scale === 1)) {
    const prior = parseFloat(root.style.getPropertyValue("--nav-shift")) || 0;
    const delta = Math.round(
      innerHeight - bar.getBoundingClientRect().bottom + prior,
    );
    root.style.setProperty(
      "--nav-shift",
      Math.abs(delta) < innerHeight ? delta + "px" : "0px",
    );
  } else root.style.removeProperty("--nav-shift");
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(measure);
}
export function refreshViewport() {
  schedule();
  clearTimeout(settle);
  settle = window.setTimeout(schedule, 420);
}
function discover() {
  sizes.disconnect();
  overlays = [];
  if (mobile.matches) {
    for (const node of document.body.children) {
      if (
        node === app ||
        node.matches("script,style,link") ||
        !/netlify/i.test(node.outerHTML)
      )
        continue;
      for (const el of [node, ...node.querySelectorAll("*")]) {
        if (getComputedStyle(el).position === "fixed") {
          overlays.push(el);
          sizes.observe(el);
        }
      }
    }
  }
  refreshViewport();
}
new MutationObserver((records) => {
  if (
    records.some(
      (record) =>
        (record.target !== document.body && !app.contains(record.target)) ||
        (record.target === document.body && record.type === "childList"),
    )
  )
    discover();
}).observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["style", "class", "title", "src", "href", "id"],
});
window.addEventListener("resize", discover);
for (const event of ["orientationchange", "pageshow", "focus", "focusin"])
  window.addEventListener(event, refreshViewport);
document.addEventListener("visibilitychange", refreshViewport);
window.addEventListener("focusout", () => {
  blurUntil = performance.now() + 320;
  refreshViewport();
});
for (const event of ["resize", "scroll"])
  window.visualViewport?.addEventListener(event, refreshViewport);
discover();
