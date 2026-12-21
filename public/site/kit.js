// Kit · shared behaviour for options H, I and J.
// Small, expected details only. Every block works without this file;
// it only adds polish. Load it at the end of <body>.
//
//   [data-copy]            copies the email, adds .is-copied for 1.8 s
//   [data-reveal]          fades up once when scrolled into view (--i staggers)
//   [data-cursor="Label"]  shows the glass cursor label while hovered
//   [data-spy] a[href^=#]  gets aria-current="true" while its section is in view
//   <html class="is-scrolled"> once the page has scrolled past 8px

(function () {
  const EMAIL = "athul.krishkk@gmail.com";
  const root = document.documentElement;
  root.classList.remove("no-js");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Copy email --------------------------------------------------------------
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    let timer;
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      try {
        await navigator.clipboard.writeText(EMAIL);
        btn.classList.add("is-copied");
        btn.setAttribute("aria-label", "Email copied");
        clearTimeout(timer);
        timer = setTimeout(() => {
          btn.classList.remove("is-copied");
          btn.removeAttribute("aria-label");
        }, 1800);
      } catch (err) {
        window.location.href = "mailto:" + EMAIL;
      }
    });
  });

  // Scrolled state ------------------------------------------------------------
  const onScroll = () => root.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Reveal ------------------------------------------------------------------------
  const reveals = document.querySelectorAll("[data-reveal]");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else {
    // Anything already on the first screen shows at once (no hidden peeks).
    reveals.forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in");
    });
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach((el) => io.observe(el));
  }

  // Scroll spy ------------------------------------------------------------------
  document.querySelectorAll("[data-spy]").forEach((nav) => {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const targets = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
    if (!targets.length) return;
    const set = (id) =>
      links.forEach((a) => {
        if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    const spy = () => {
      const line = window.innerHeight * 0.4;
      let current = targets[0].id;
      targets.forEach((t) => {
        if (t.getBoundingClientRect().top <= line) current = t.id;
      });
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 2) {
        current = targets[targets.length - 1].id;
      }
      set(current);
      nav.dispatchEvent(new CustomEvent("spy", { detail: current }));
    };
    spy();
    window.addEventListener("scroll", spy, { passive: true });
    window.addEventListener("resize", spy);
  });

  // Glass cursor label ----------------------------------------------------------
  const areas = document.querySelectorAll("[data-cursor]");
  if (areas.length && finePointer) {
    const chip = document.createElement("div");
    chip.className = "kit-cursor";
    chip.setAttribute("aria-hidden", "true");
    chip.innerHTML = '<span class="label"></span><span class="arrow">↗</span>';
    document.body.appendChild(chip);
    const label = chip.querySelector(".label");

    let x = -200, y = -200, tx = -200, ty = -200, raf = 0, active = null;
    const step = () => {
      // Lerp toward the pointer: a light spring that keeps the chip alive.
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      chip.style.setProperty("--x", x + "px");
      chip.style.setProperty("--y", y + "px");
      if (Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1) raf = requestAnimationFrame(step);
      else raf = 0;
    };
    const move = (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (reduce) {
        x = tx;
        y = ty;
        chip.style.setProperty("--x", x + "px");
        chip.style.setProperty("--y", y + "px");
        return;
      }
      if (!raf) raf = requestAnimationFrame(step);
    };
    areas.forEach((area) => {
      area.addEventListener("pointerenter", (e) => {
        active = area;
        label.textContent = area.getAttribute("data-cursor");
        x = tx = e.clientX;
        y = ty = e.clientY;
        chip.style.setProperty("--x", x + "px");
        chip.style.setProperty("--y", y + "px");
        requestAnimationFrame(() => {
          chip.classList.add("is-on");
        });
        area.classList.add("is-cursor");
      });
      area.addEventListener("pointermove", move);
      area.addEventListener("pointerleave", () => {
        if (active === area) active = null;
        chip.classList.remove("is-on");
        area.classList.remove("is-cursor");
      });
    });
    window.addEventListener(
      "scroll",
      () => {
        if (active && !active.matches(":hover")) {
          chip.classList.remove("is-on");
          active = null;
        }
      },
      { passive: true }
    );
  }
})();
