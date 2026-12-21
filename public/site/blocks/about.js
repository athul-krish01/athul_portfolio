// About · option K. [data-drag]: pick the photo up and move it anywhere inside
// its [data-bounds] parent. It lands with a slight tilt, like a print dropped on
// a desk (no tilt under reduced motion).
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-drag]").forEach((el) => {
    const bounds = el.closest("[data-bounds]");
    let x = 0;
    let y = 0;
    let start = null;

    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const r = el.getBoundingClientRect();
      const b = bounds.getBoundingClientRect();
      // How far it may travel each way, keeping it inside its area
      start = {
        px: e.clientX,
        py: e.clientY,
        x,
        y,
        minX: x - (r.left - b.left),
        maxX: x + (b.right - r.right),
        minY: y - (r.top - b.top),
        maxY: y + (b.bottom - r.bottom),
      };
      el.classList.add("is-held");
    });

    el.addEventListener("pointermove", (e) => {
      if (!start) return;
      x = Math.min(start.maxX, Math.max(start.minX, start.x + e.clientX - start.px));
      y = Math.min(start.maxY, Math.max(start.minY, start.y + e.clientY - start.py));
      el.style.translate = `${x}px ${y}px`;
    });

    const drop = () => {
      if (!start) return;
      start = null;
      el.classList.remove("is-held");
      if (!reduce) el.style.rotate = `${(Math.random() * 8 - 4).toFixed(1)}deg`;
    };
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
  });
})();
