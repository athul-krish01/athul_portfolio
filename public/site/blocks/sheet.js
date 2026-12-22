// BLOCK: case sheet · option K (+ blocks/sheet.css)
// Opens a case study over the homepage instead of leaving it:
//   - the panel grows out of the card (clip-path from the card's rectangle,
//     the iOS drawer curve), the page dims, the case study fades in;
//   - the corner button takes it full screen and back, and tells the case
//     page, which shows its guides and section strokes only full screen;
//   - close, Escape, the dimmed page and Back put it away, back into the card;
//   - the address follows (/work/<slug>), so a reload or a shared link opens
//     the full case page as before.
// A modified click (new tab, etc.) still opens the page normally.
(function () {
  const cards = [...document.querySelectorAll("a.k-work__card")];
  if (!cards.length || !("animate" in Element.prototype)) return;

  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const phone = matchMedia("(max-width: 700px)");
  const DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";
  const OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
  const R = 28;
  const svg = (d, cls) => `<svg class="ti ${cls || ""}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const MAX = '<path d="M16 4l4 0l0 4" /><path d="M14 10l6 -6" /><path d="M8 20l-4 0l0 -4" /><path d="M4 20l6 -6" />';
  const MIN = '<path d="M18 10h-4v-4" /><path d="M20 4l-6 6" /><path d="M6 14h4v4" /><path d="M10 14l-6 6" />';
  const X = '<path d="M18 6l-12 12" /><path d="M6 6l12 12" />';

  // Each card's address, read now: the links are relative, and would
  // resolve against /work/<slug> once the sheet has changed the address
  const urls = new Map(cards.map((c) => [c, c.href]));
  const key = (href) => new URL(href, location.href).pathname.replace(/\/$/, "");
  const cardFor = (href) => cards.find((c) => key(urls.get(c)) === key(href));
  const embedUrl = (href) => {
    const u = new URL(href, location.href);
    u.searchParams.set("embed", "");
    return u.href.replace(/embed=$/, "embed");
  };

  // The clip that makes the panel look like `rect`, in the panel's own box
  const clipTo = (rect, box, r) => {
    const t = Math.max(0, rect.top - box.top);
    const l = Math.max(0, rect.left - box.left);
    const b = Math.max(0, box.bottom - rect.bottom);
    const rt = Math.max(0, box.right - rect.right);
    return `inset(${t}px ${rt}px ${b}px ${l}px round ${r}px)`;
  };
  const OPEN_CLIP = `inset(0px 0px 0px 0px round ${R}px ${R}px 0px 0px)`;
  const FULL_CLIP = "inset(0px 0px 0px 0px round 0px)";

  let s = null; // the open sheet

  const frameRoot = () => {
    try {
      return s.frame.contentDocument.documentElement;
    } catch (e) {
      return null;
    }
  };
  const syncMode = () => {
    const r = frameRoot();
    if (r) r.classList.toggle("k-full", s.full);
  };

  function open(card, push) {
    if (s) return;
    const el = document.createElement("div");
    el.className = "k-sheet";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    const name = (card.querySelector(".k-work__project") || card).childNodes;
    const title = [...name].find((n) => n.nodeType === 3 && n.textContent.trim());
    el.setAttribute("aria-label", (title ? title.textContent.trim() : "Case study") + " case study");
    el.innerHTML = `
      <div class="k-sheet__scrim"></div>
      <div class="k-sheet__panel">
        <button class="k-sheet__btn k-sheet__btn--expand" type="button" aria-label="Full screen" data-track="Case sheet: full screen">${svg(MAX, "k-sheet__max")}${svg(MIN, "k-sheet__min")}</button>
        <button class="k-sheet__btn k-sheet__btn--close" type="button" aria-label="Close case study">${svg(X)}</button>
      </div>`;
    const panel = el.querySelector(".k-sheet__panel");
    const frame = document.createElement("iframe");
    frame.className = "k-sheet__frame";
    frame.title = el.getAttribute("aria-label");
    const expand = el.querySelector(".k-sheet__btn--expand");
    const closeBtn = el.querySelector(".k-sheet__btn--close");
    s = { el, panel, frame, expand, card, full: phone.matches, busy: false };
    el.classList.toggle("is-full", s.full);

    // The case page loads once the panel is in place: parsing it while the
    // panel grows would stall the motion (hovering a card already fetched
    // it). Its source is set before it joins the page, so it adds no
    // history entry and Back still means "close".
    frame.addEventListener("load", () => {
      if (!s || s.frame !== frame) return;
      syncMode();
      el.classList.add("is-ready");
    });
    const load = () => {
      if (!s || s.el !== el) return;
      el.classList.add("is-grown");
      frame.src = embedUrl(urls.get(card));
      panel.appendChild(frame);
    };

    document.body.appendChild(el);
    for (const n of document.body.children) if (n !== el && n.tagName !== "SCRIPT") n.inert = true;
    root.classList.add("k-sheet-open");

    const box = panel.getBoundingClientRect();
    const grow = reduce.matches
      ? panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease" })
      : panel.animate(
          [{ clipPath: clipTo(card.getBoundingClientRect(), box, 24) }, { clipPath: s.full ? FULL_CLIP : OPEN_CLIP }],
          { duration: 520, easing: DRAWER }
        );
    requestAnimationFrame(() => el.classList.add("is-open"));
    grow.finished.then(load, load);

    if (push) history.pushState({ kSheet: urls.get(card) }, "", urls.get(card));
    closeBtn.focus({ preventScroll: true });

    el.querySelector(".k-sheet__scrim").addEventListener("click", () => close());
    closeBtn.addEventListener("click", () => close());
    expand.addEventListener("click", toggleFull);
  }

  function toggleFull() {
    if (!s || s.busy) return;
    const { el, panel, frame, expand } = s;
    s.busy = true;
    const toFull = !s.full;
    s.full = toFull;
    syncMode();
    expand.setAttribute("aria-label", toFull ? "Exit full screen" : "Full screen");
    const done = () => s && (s.busy = false);
    if (reduce.matches) {
      el.classList.toggle("is-full", toFull);
      return done();
    }
    if (toFull) {
      // Take the full box now; clip back to where the sheet was and open
      // out, moving the case page up with the panel's top edge
      const before = panel.getBoundingClientRect();
      el.classList.add("is-full");
      const after = panel.getBoundingClientRect();
      const dy = before.top - after.top;
      panel.animate([{ clipPath: clipTo(before, after, R) }, { clipPath: FULL_CLIP }], { duration: 460, easing: DRAWER });
      frame.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 460, easing: DRAWER }).finished.then(done);
    } else {
      // Close in to the sheet's box on the full one, then take that box
      const full = panel.getBoundingClientRect();
      el.classList.remove("is-full");
      const sheet = panel.getBoundingClientRect();
      el.classList.add("is-full");
      const dy = sheet.top - full.top;
      const opts = { duration: 420, easing: DRAWER, fill: "forwards" };
      const a = panel.animate([{ clipPath: FULL_CLIP }, { clipPath: clipTo(sheet, full, R) }], opts);
      const b = frame.animate([{ transform: "none" }, { transform: `translateY(${dy}px)` }], opts);
      b.finished.then(() => {
        el.classList.remove("is-full");
        a.cancel();
        b.cancel();
        done();
      });
    }
  }

  function close(fromHistory) {
    if (!s || s.closing) return;
    const { el, panel, frame, card } = s;
    s.closing = true;
    el.classList.remove("is-ready", "is-open");
    el.classList.add("is-closing");
    // The case page fades out fast and stops rendering, so only a plain
    // panel shrinks back into the card and the main thread stays free
    setTimeout(() => (frame.style.display = "none"), 110);
    const box = panel.getBoundingClientRect();
    const r = card.getBoundingClientRect();
    const seen = r.bottom > 0 && r.top < innerHeight;
    const end = () => {
      el.remove();
      for (const n of document.body.children) n.inert = false;
      root.classList.remove("k-sheet-open");
      card.focus({ preventScroll: true });
      s = null;
    };
    if (reduce.matches) {
      panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease", fill: "forwards" }).finished.then(end);
    } else {
      const from = getComputedStyle(panel).clipPath;
      const to = seen ? clipTo(r, box, 24) : `inset(${box.height}px 0px 0px 0px round ${R}px)`;
      panel
        .animate([{ clipPath: from === "none" ? (s.full ? FULL_CLIP : OPEN_CLIP) : from }, { clipPath: to }], {
          duration: 380,
          delay: 90,
          easing: OUT,
          fill: "forwards",
        })
        .finished.then(end);
    }
    if (!fromHistory && history.state && history.state.kSheet) history.back();
  }

  // Links inside the case page: another case study opens in place; home
  // (the breadcrumb's Work) closes the sheet
  window.addEventListener("message", (e) => {
    if (!s || e.origin !== location.origin || !e.data) return;
    if (e.data.k === "case-close") return close();
    if (e.data.k !== "case-link") return;
    const next = cardFor(e.data.href);
    if (!next) return close();
    s.el.classList.remove("is-ready");
    s.card = next;
    history.replaceState({ kSheet: urls.get(next) }, "", urls.get(next));
    setTimeout(() => {
      if (!s) return;
      s.frame.contentWindow.location.replace(embedUrl(urls.get(next)));
    }, 220);
  });

  window.addEventListener("popstate", (e) => {
    const want = e.state && e.state.kSheet;
    if (s && !want) close(true);
    else if (!s && want && cardFor(want)) open(cardFor(want), false);
  });

  document.addEventListener("keydown", (e) => {
    if (s && e.key === "Escape") close();
  });

  // Fetch a case page while the pointer is on its card, so it is ready to
  // parse once the panel has grown
  const fetched = new Set();
  const prefetch = (card) => {
    if (fetched.has(card)) return;
    fetched.add(card);
    const l = document.createElement("link");
    l.rel = "prefetch";
    l.href = embedUrl(urls.get(card));
    document.head.appendChild(l);
  };

  cards.forEach((card) => card.addEventListener("pointerenter", () => prefetch(card)));
  cards.forEach((card) =>
    card.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open(card, true);
    })
  );
})();
