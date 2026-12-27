// Glimpse lab: the picker, the Shelf's drag and arrows, and the Desk's pile.
(function () {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* Picker ------------------------------------------------------------------- */
  const NAMES = ["now", "ribbon", "shelf", "desk"];
  const picks = [...document.querySelectorAll("[data-pick]")];
  const onPick = [];
  function pick(name, push) {
    if (!NAMES.includes(name)) name = "ribbon";
    root.dataset.glimpse = name;
    picks.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pick === name)));
    if (push) {
      const u = new URL(location.href);
      u.searchParams.set("g", name);
      history.replaceState(null, "", u);
    }
    onPick.forEach((f) => f(name));
  }
  picks.forEach((b) => b.addEventListener("click", () => pick(b.dataset.pick, true)));
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input, textarea, [contenteditable]")) return;
    const n = Number(e.key);
    if (n >= 1 && n <= NAMES.length) pick(NAMES[n - 1], true);
  });

  /* The scroll cue leaves after the first scroll ------------------------------- */
  const onScroll = () => root.classList.toggle("g-scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Shelf: drag with the mouse, arrows step a card ----------------------------- */
  const row = document.querySelector(".g-shelf__row");
  if (row) {
    const prev = document.querySelector('.g-round[data-dir="-1"]');
    const next = document.querySelector('.g-round[data-dir="1"]');
    const step = () => {
      const li = row.querySelector("li");
      return li ? li.getBoundingClientRect().width + 16 : 400;
    };
    const ends = () => {
      prev.disabled = row.scrollLeft < 4;
      next.disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 4;
    };
    [prev, next].forEach((b) =>
      b.addEventListener("click", () =>
        row.scrollBy({ left: step() * Number(b.dataset.dir), behavior: reduce.matches ? "auto" : "smooth" })
      )
    );
    row.addEventListener("scroll", ends, { passive: true });
    window.addEventListener("resize", ends);
    onPick.push((n) => n === "shelf" && requestAnimationFrame(ends));

    let drag = null;
    row.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag = { x: e.clientX, left: row.scrollLeft, moved: false };
    });
    row.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        row.classList.add("is-dragging");
        row.setPointerCapture(e.pointerId);
      }
      if (drag.moved) row.scrollLeft = drag.left - dx;
    });
    const release = (e) => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (!moved) return;
      if (row.hasPointerCapture(e.pointerId)) row.releasePointerCapture(e.pointerId);
      // Snap again from where the drag left it, then swallow the click it ends with
      const from = row.scrollLeft;
      row.classList.remove("is-dragging");
      row.scrollLeft = from;
      const stop = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
      };
      row.addEventListener("click", stop, { capture: true, once: true });
      setTimeout(() => row.removeEventListener("click", stop, { capture: true }), 0);
    };
    row.addEventListener("pointerup", release);
    row.addEventListener("pointercancel", release);
  }

  /* Desk: a pile of three printouts. The top one goes to the back every few
     seconds; hovering the pile fans it out and holds it. --------------------- */
  const pile = document.querySelector(".g-desk__pile");
  if (pile) {
    const prints = [...pile.querySelectorAll(".g-print")];
    const tabs = [...document.querySelectorAll(".g-desk__tab")];
    const open = document.querySelector(".g-desk__open");
    // Offsets as parts of the pile's width: x, y, turn. Front first.
    const REST = [[-0.03, 0.07, -2], [0.05, -0.03, 4], [-0.07, -0.09, -6]];
    const FAN = [[-0.02, 0.11, -1], [0.1, -0.05, 7], [-0.12, -0.14, -9]];
    const OUT = [0.3, 0.02, 9];
    let order = prints.map((_, i) => i); // order[0] is on top
    let fanned = false;
    let busy = false;

    const tf = ([x, y, r]) => {
      const w = pile.clientWidth;
      return `translate(-50%, -50%) translate(${(x * w).toFixed(1)}px, ${(y * w).toFixed(1)}px) rotate(${r}deg)`;
    };
    function layout() {
      const at = fanned ? FAN : REST;
      order.forEach((i, pos) => {
        const p = prints[i];
        p.dataset.pos = pos;
        p.style.zIndex = String(prints.length - pos);
        p.style.transform = tf(at[pos]);
      });
      const top = prints[order[0]];
      tabs.forEach((t) => t.setAttribute("aria-pressed", String(Number(t.dataset.i) === order[0])));
      open.href = top.getAttribute("href");
    }

    // One print travels out to the side and back in on the other layer
    function travel(i, from, to, zFrom, zTo) {
      const p = prints[i];
      if (reduce.matches) return Promise.resolve();
      const a = p.animate(
        [
          { transform: tf(from), zIndex: zFrom },
          { transform: tf(OUT), zIndex: zFrom, offset: 0.48 },
          { transform: tf(OUT), zIndex: zTo, offset: 0.52 },
          { transform: tf(to), zIndex: zTo },
        ],
        { duration: 900, easing: "cubic-bezier(0.77, 0, 0.175, 1)" }
      );
      return a.finished.catch(() => {});
    }

    async function toTop(i) {
      if (busy || order[0] === i) return;
      busy = true;
      const at = fanned ? FAN : REST;
      const n = prints.length;
      if (order[1] === i) {
        // The top one goes to the back; the rest move up
        const top = order[0];
        const from = at[0];
        order = [...order.slice(1), top];
        layout();
        await travel(top, from, at[n - 1], n, 1);
      } else {
        // The back one comes to the top; the rest move down
        const back = order[n - 1];
        const from = at[n - 1];
        order = [back, ...order.slice(0, n - 1)];
        layout();
        await travel(back, from, at[0], 1, n);
      }
      busy = false;
    }

    let timer = 0;
    let inView = true;
    let held = false;
    const running = () => root.dataset.glimpse === "desk" && inView && !held && !document.hidden && !reduce.matches;
    function tick() {
      clearTimeout(timer);
      if (!running()) return;
      timer = setTimeout(async () => {
        if (running()) await toTop(order[1]);
        tick();
      }, 4200);
    }

    tabs.forEach((t) =>
      t.addEventListener("click", () => {
        toTop(Number(t.dataset.i));
        tick();
      })
    );
    prints.forEach((p, i) =>
      p.addEventListener("click", (e) => {
        if (order[0] === i) return;
        e.preventDefault();
        toTop(i);
      })
    );
    const hold = (on) => {
      held = on;
      if (fine.matches && !busy) {
        fanned = on;
        layout();
      }
      tick();
    };
    pile.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && hold(true));
    pile.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && hold(false));
    const desk = pile.closest(".g-desk");
    desk.addEventListener("focusin", () => {
      held = true;
      tick();
    });
    desk.addEventListener("focusout", (e) => {
      if (!desk.contains(e.relatedTarget)) {
        held = false;
        tick();
      }
    });
    new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      tick();
    }).observe(pile);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("resize", layout);
    onPick.push(() => {
      layout();
      tick();
    });

    // Place the pile before the first paint, without the slide
    prints.forEach((p) => (p.style.transition = "none"));
    layout();
    requestAnimationFrame(() => requestAnimationFrame(() => prints.forEach((p) => (p.style.transition = ""))));
  }

  pick(new URLSearchParams(location.search).get("g") || "ribbon", false);
})();
