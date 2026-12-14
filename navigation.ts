// Hosting overlays can arrive after React mounts. Leave their controls intact.
// Only inspect elements outside the app, never user-entered workout content.
const app = document.getElementById("root")!;
const mobile = matchMedia("(max-width: 820px)");
const sizes = new ResizeObserver(measure);
let overlays: Element[] = [];

function measure() {
  let clearance = 0;
  if (mobile.matches) {
    for (const element of overlays) {
      const rect = element.getBoundingClientRect();
      if (
        rect.width &&
        rect.height &&
        rect.top > innerHeight / 2 &&
        rect.top < innerHeight &&
        rect.right > 0 &&
        rect.left < innerWidth &&
        getComputedStyle(element).visibility !== "hidden"
      ) {
        clearance = Math.max(clearance, Math.ceil(innerHeight - rect.top) + 4);
      }
    }
  }
  document.documentElement.style.setProperty("--badge-space", clearance + "px");
}

function discover() {
  sizes.disconnect();
  overlays = [];
  if (mobile.matches) {
    for (const node of document.body.children) {
      if (node === app || node.matches("script,style,link")) continue;
      if (!/netlify/i.test(node.outerHTML)) continue;
      for (const el of [node, ...node.querySelectorAll("*")]) {
        if (getComputedStyle(el).position === "fixed") {
          overlays.push(el);
          sizes.observe(el);
        }
      }
    }
  }
  measure();
}

new MutationObserver((records) => {
  if (records.some((record) => !app.contains(record.target))) discover();
}).observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["style", "class", "title", "src", "href", "id"],
});
window.addEventListener("resize", discover);
discover();

// Mobile browsers may shrink only the visual viewport for the software keyboard.
function keyboard() {
  const viewport = window.visualViewport;
  const input = document.activeElement;
  const typing =
    !!viewport &&
    innerHeight - viewport.height > 120 &&
    input?.matches("input,textarea");
  document.body.classList.toggle("typing", !!typing);
  if (typing) input?.scrollIntoView({ block: "center" });
}
window.visualViewport?.addEventListener("resize", keyboard);
window.addEventListener("focusout", () => requestAnimationFrame(keyboard));
