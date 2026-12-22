// BLOCK footer · option K
// [data-word]: fits the outline name to its text once the font has loaded,
//   writes it in letter by letter the first time it scrolls into view, and
//   eases its gradient toward the cursor so it glides instead of snapping.
// [data-dots]: the faint dots on the plate warm up around the cursor.
// Cursor effects need a fine pointer; under reduced motion the gradient jumps
// to the cursor with no easing.
(function () {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Outline name ---------------------------------------------------------------
  document.querySelectorAll("[data-word]").forEach((svg) => {
    const text = svg.querySelector("text");
    const glow = svg.querySelector("radialGradient");
    const plate = svg.closest("[data-dots]") || svg.parentElement;

    const fit = () => {
      const b = text.getBBox();
      if (!b.width) return;
      svg.setAttribute("viewBox", `${(b.x - 2).toFixed(1)} 6 ${(b.width + 4).toFixed(1)} 156`);
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
    window.addEventListener("resize", fit);

    // Writing in: split the resting outline and the pen into one span per
    // letter, then trace them in order the first time the name is in view.
    // Each letter is placed where the whole word puts it, so the font's
    // kerning holds and the name is the same width before, during and after.
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    if (!reduce && "IntersectionObserver" in window) fonts.then(() => {
      const layers = svg.querySelectorAll(".k-fword__base, .k-fword__pen");
      // Not drawn (a hidden footer): nothing to write in
      if (!layers[0].getNumberOfChars() || !svg.getBoundingClientRect().width) return;
      const word = layers[0].textContent;
      const xs = [...word].map((_, i) => layers[0].getStartPositionOfChar(i).x);
      let last = null;
      layers.forEach((t) => {
        t.textContent = "";
        let i = 0;
        [...word].forEach((c, k) => {
          const s = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
          s.textContent = c;
          s.setAttribute("x", xs[k].toFixed(2));
          if (c.trim()) s.style.setProperty("--i", i++);
          t.appendChild(s);
          if (c.trim() && t.classList.contains("k-fword__pen")) last = s;
        });
      });
      svg.style.setProperty("--k-len", "1600px");
      svg.classList.add("is-pending");
      const io = new IntersectionObserver(
        (entries) => {
          if (!entries[0].isIntersecting) return;
          io.disconnect();
          svg.classList.replace("is-pending", "is-writing");
          last.addEventListener(
            "animationend",
            () => {
              svg.classList.remove("is-writing");
              layers.forEach((t) => (t.textContent = "Athul Krishna"));
            },
            { once: true }
          );
        },
        { threshold: 0.6 }
      );
      io.observe(svg);
    });

    if (!fine) return;
    let cur = null;
    let target = null;
    let raf = 0;

    const set = (p) => {
      glow.setAttribute("cx", p.x.toFixed(1));
      glow.setAttribute("cy", p.y.toFixed(1));
    };
    const tick = () => {
      cur.x += (target.x - cur.x) * 0.12;
      cur.y += (target.y - cur.y) * 0.12;
      set(cur);
      raf = Math.hypot(target.x - cur.x, target.y - cur.y) > 0.5 ? requestAnimationFrame(tick) : 0;
    };

    plate.addEventListener("pointermove", (e) => {
      const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      target = { x: pt.x, y: pt.y };
      if (reduce || !cur) {
        cur = { ...target };
        set(cur);
        return;
      }
      if (!raf) raf = requestAnimationFrame(tick);
    });
    plate.addEventListener("pointerleave", () => {
      cancelAnimationFrame(raf);
      raf = 0;
      cur = null;
    });
  });

  // Copy the email ------------------------------------------------------------------
  // The footer's address is a button: a click copies it and says so for a
  // moment. If the clipboard is refused, it opens the mail app instead.
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    const status = btn.querySelector("[data-copy-status]");
    let timer = 0;
    const copy = async (text) => {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try {
          ok = document.execCommand("copy");
        } catch (err) {}
        ta.remove();
        return ok;
      }
    };
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy;
      if (!(await copy(text))) {
        location.href = "mailto:" + text;
        return;
      }
      btn.classList.add("is-copied");
      if (status) status.textContent = "Email address copied";
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.classList.remove("is-copied");
        if (status) status.textContent = "";
      }, 2000);
    });
  });

  // Dots ---------------------------------------------------------------------------
  if (!fine || reduce) return;
  // The glow eases toward the cursor each frame, so it trails and flows
  // instead of sticking to the pointer. The position is set on the dots
  // layer only, so nothing else on the plate restyles.
  document.querySelectorAll("[data-dots]").forEach((plate) => {
    const dots = plate.querySelector(".k-fplate__dots");
    if (!dots) return;
    let cur = null;
    let target = null;
    let raf = 0;
    const draw = () => {
      dots.style.setProperty("--gx", cur.x.toFixed(1) + "px");
      dots.style.setProperty("--gy", cur.y.toFixed(1) + "px");
    };
    const tick = () => {
      cur.x += (target.x - cur.x) * 0.1;
      cur.y += (target.y - cur.y) * 0.1;
      draw();
      raf = Math.hypot(target.x - cur.x, target.y - cur.y) > 0.4 ? requestAnimationFrame(tick) : 0;
    };
    plate.addEventListener("pointermove", (e) => {
      const r = plate.getBoundingClientRect();
      target = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (!cur) {
        cur = { ...target };
        draw();
      }
      dots.classList.add("is-lit");
      if (!raf) raf = requestAnimationFrame(tick);
    });
    plate.addEventListener("pointerleave", () => {
      dots.classList.remove("is-lit");
    });
  });
})();
