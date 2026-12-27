// The belt of designs under the hello, the cue to Selected work and the
// larger view of a design (styles in blocks/belt.css).
(function () {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const late = window.scrollY >= 4 || !!location.hash;
  root.classList.toggle("k-late", late);

  /* The belt ---------------------------------------------------------------------
     A distance `x` and a speed `v`. Left alone, the speed settles at
     a slow drift; under the pointer or with focus it settles at rest; a drag
     moves it by hand and a flick carries on from the hand's speed. */
  const band = document.querySelector("[data-move]");
  if (band) {
    const AUTO = 30; // px a second
    let x = 0;
    let v = 0;
    const begin = performance.now() + (late ? 0 : 2200); // still until the text has arrived
    let seek = null;
    let hover = false;
    let focus = false;
    let inView = true;
    let drag = null;
    let raf = 0;
    let last = 0;
    const track = band.querySelector(".k-belt__track");
    const set = track.firstElementChild;
    let w = set.offsetWidth;
    const draw = () => {
      const at = ((x % w) + w) % w;
      track.style.transform = `translate3d(${-at}px, 0, 0)`;
    };
    new ResizeObserver(() => {
      w = set.offsetWidth;
      draw();
    }).observe(set);
    // the x that puts an item in the middle
    const centre = (li) => li.offsetLeft - set.offsetLeft + li.offsetWidth / 2 - band.clientWidth / 2;
    x = centre(set.children[1]); // opens with a phone in the middle, a website each side

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      if (!drag) {
        if (seek !== null) {
          x += (seek - x) * (1 - Math.exp(-dt / 0.12));
          v = 0;
          if (Math.abs(seek - x) < 0.5) seek = null;
        } else {
          const rest = now < begin || hover || focus || reduce.matches || document.querySelector("dialog[open]");
          v += ((rest ? 0 : AUTO) - v) * (1 - Math.exp(-dt / 0.38));
          x += v * dt;
        }
      }
      draw();
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (inView && !document.hidden) raf = requestAnimationFrame(frame);
    };
    new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      run();
    }).observe(band);
    document.addEventListener("visibilitychange", run);
    draw();
    run();

    band.addEventListener("pointerover", (e) => {
      hover = e.pointerType === "mouse" && !!e.target.closest("li");
    });
    band.addEventListener("pointerleave", () => (hover = false));
    band.addEventListener("focusin", (e) => {
      const li = e.target.closest("li");
      if (!li || !e.target.matches(":focus-visible")) return;
      focus = true;
      seek = centre(li);
      seek += Math.round((x - seek) / w) * w; // the short way round
    });
    band.addEventListener("focusout", () => (focus = false));

    /* Drag, with the hand's speed kept on release */
    band.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || drag) return;
      drag = { id: e.pointerId, from: e.clientX, x, moved: false, trail: [[e.timeStamp, e.clientX]] };
      seek = null;
    });
    window.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.from;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        band.classList.add("is-dragging");
        band.setPointerCapture(e.pointerId);
      }
      if (!drag.moved) return;
      x = drag.x - dx;
      drag.trail.push([e.timeStamp, e.clientX]);
      while (drag.trail.length > 2 && e.timeStamp - drag.trail[0][0] > 90) drag.trail.shift();
    });
    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, trail } = drag;
      drag = null;
      v = 0;
      band.classList.remove("is-dragging");
      if (!moved) return;
      const [t1, x1] = trail[0];
      const dt = (e.timeStamp - t1) / 1000;
      if (e.type === "pointerup" && dt > 0.01) v = Math.max(-2600, Math.min(2600, (x1 - e.clientX) / dt));
      // The click a drag ends with isn't a click
      const stop = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
      };
      window.addEventListener("click", stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 0);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);

    /* A sideways swipe on a trackpad moves it too */
    band.addEventListener(
      "wheel",
      (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        x += e.deltaX;
        v = 0;
      },
      { passive: false }
    );
  }

  /* The cue: an unhurried glide down to the work. Any scroll, touch or key of
     the visitor's own takes over at once. */
  const cue = document.querySelector(".k-cue");
  if (cue) {
    cue.addEventListener("click", (e) => {
      const to = document.querySelector(cue.hash);
      if (!to || reduce.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      const from = window.scrollY;
      const far = to.getBoundingClientRect().top - parseFloat(getComputedStyle(to).scrollMarginTop);
      const t0 = performance.now();
      const MS = 1100;
      const own = ["wheel", "touchstart", "pointerdown", "keydown"];
      let go = true;
      const stop = () => {
        go = false;
        own.forEach((n) => window.removeEventListener(n, stop));
      };
      own.forEach((n) => window.addEventListener(n, stop, { passive: true }));
      const step = (now) => {
        if (!go) return;
        const p = Math.min(1, Math.max(0, (now - t0) / MS));
        const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        window.scrollTo({ top: from + far * eased, behavior: "instant" });
        if (p < 1) return requestAnimationFrame(step);
        stop();
        location.hash = cue.hash; // the address and the keyboard's place follow
      };
      requestAnimationFrame(step);
    });
  }

  /* A design, larger --------------------------------------------------------------- */
  const view = document.querySelector(".k-view");
  if (view) {
    const img = view.querySelector("img");
    const cap = view.querySelector("figcaption");
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-view]");
      if (!b) return;
      const src = b.querySelector("img");
      const name = b.dataset.track.replace(/^Design: /, "");
      img.src = src.src;
      img.width = src.getAttribute("width");
      img.height = src.getAttribute("height");
      img.alt = name;
      cap.textContent = name;
      view.classList.toggle("is-phone", b.dataset.kind === "phone");
      view.showModal();
    });
    view.addEventListener("click", (e) => {
      if (e.target !== img && e.target !== cap) view.close();
    });
  }
})();
