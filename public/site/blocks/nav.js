// BLOCK: nav · option K
// Moves each pill's white indicator to the section kit.js reports through the
// `spy` event, measuring the link so it works for icon cells and labelled tabs
// alike. Load before kit.js so the first event is caught.
(function () {
  const root = document.querySelector(".k-nav");
  if (!root) return;

  root.querySelectorAll("[data-spy]").forEach((pill) => {
    const links = [...pill.querySelectorAll('a[href^="#"]')];
    let current = links[0];

    const place = () => {
      if (!current || !current.offsetWidth) return;
      pill.style.setProperty("--k-nav-x", current.offsetLeft + "px");
      pill.style.setProperty("--k-nav-w", current.offsetWidth + "px");
    };

    pill.addEventListener("spy", (e) => {
      const a = links.find((l) => l.getAttribute("href") === "#" + e.detail);
      if (a) {
        current = a;
        place();
      }
    });

    window.addEventListener("resize", place);
    if (document.fonts) document.fonts.ready.then(place);
  });

  // Signature mark: "AK" types out to "Athul Krishna" on hover or focus,
  // one letter every 18ms (the space first, then "thul", then "rishna"), and
  // deletes back in reverse. Reduced motion shows the name at once.
  root.querySelectorAll("[data-mark]").forEach((mark) => {
    const tails = [...mark.querySelectorAll(".k-mark__tail")].sort((a, b) => a.dataset.order - b.dataset.order);
    const chars = [];
    tails.forEach((t) => {
      const text = t.textContent;
      t.textContent = "";
      [...text].forEach((c) => {
        const s = document.createElement("span");
        s.className = "k-mark__char";
        s.textContent = c;
        s.hidden = true;
        t.appendChild(s);
        chars.push(s);
      });
    });
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let shown = 0;
    let goal = 0;
    let timer = 0;
    const step = () => {
      if (shown === goal) return (timer = 0);
      if (shown < goal) chars[shown++].hidden = false;
      else chars[--shown].hidden = true;
      timer = setTimeout(step, 18);
    };
    const to = (n) => {
      goal = n;
      if (still.matches) {
        chars.forEach((c, i) => (c.hidden = i >= n));
        shown = n;
        return;
      }
      if (!timer) step();
    };
    const open = () => to(chars.length);
    const close = () => {
      if (!mark.matches(":hover") && !mark.matches(":focus-visible")) to(0);
    };
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      mark.addEventListener("pointerenter", open);
      mark.addEventListener("pointerleave", close);
    }
    mark.addEventListener("focus", () => mark.matches(":focus-visible") && open());
    mark.addEventListener("blur", close);
  });

  // Over the dark footer (#contact), the nav turns dark too.
  const foot = document.getElementById("contact");
  if (foot) {
    const dark = () => {
      const r = foot.getBoundingClientRect();
      root.classList.toggle("k-nav--dark", r.top < root.offsetHeight);
    };
    dark();
    window.addEventListener("scroll", dark, { passive: true });
    window.addEventListener("resize", dark);
  }

  // Enable the slide only after the first position is set, so it doesn't
  // animate in from Home on load.
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("k-nav--ready")));
})();
