// Click tracking for links marked with data-track.
//
//   <a data-track="Resume" data-track-place="Hero" href="...">
//
// Each click sends one "Link clicked" event to PostHog with the link's name,
// where on the page it sits, and the page it was clicked on, so a dashboard
// can count Resume, LinkedIn, Email and each case study by name. Page views,
// where visitors landed and came from, time on each page and how far they
// scrolled are captured by PostHog itself.
//
// Does nothing until PostHog is on the page (the live build adds it once a
// project key is set), so it is safe to load everywhere.
//
// Your own devices: open any page with ?notrack once and PostHog stops
// loading on that device (the live build's head script keeps the mark);
// ?track turns it back on. A short note confirms either, and the word is
// taken off the address so it isn't shared by accident.
(function () {
  const params = new URLSearchParams(location.search);
  const flag = params.has("notrack") ? "off" : params.has("track") ? "on" : "";
  if (flag) {
    params.delete("notrack");
    params.delete("track");
    const rest = params.toString();
    history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
    const note = document.createElement("p");
    note.setAttribute("role", "status");
    note.textContent = flag === "off"
      ? "Tracking is off on this device. Your visits won't be counted."
      : "Tracking is back on for this device.";
    note.style.cssText =
      "position:fixed;left:50%;bottom:96px;z-index:200;margin:0;padding:12px 18px;" +
      "transform:translateX(-50%);border-radius:20px;background:#151514;color:#fff;" +
      "font:500 14px/1.35 Geist,system-ui,sans-serif;box-shadow:0 10px 30px -12px rgba(0,0,0,.45);" +
      "transition:opacity 300ms ease;width:max-content;max-width:calc(100% - 32px);text-align:center";
    document.body.appendChild(note);
    setTimeout(() => { note.style.opacity = "0"; }, 3500);
    setTimeout(() => note.remove(), 3900);
  }

  document.addEventListener(
    "click",
    (e) => {
      const a = e.target.closest("[data-track]");
      if (!a || !window.posthog || typeof window.posthog.capture !== "function") return;
      window.posthog.capture(
        "Link clicked",
        {
          link: a.dataset.track,
          place: a.dataset.trackPlace || "",
          page: location.pathname,
          href: a.getAttribute("href") || "",
        },
        // The page may be leaving (a case study opens in the same tab):
        // send it with a beacon so it isn't lost.
        { transport: "sendBeacon" }
      );
    },
    true
  );

  // Reading, on top of the clicks:
  //   "Case study viewed"  once per visit to a case page, with its name.
  //   "Case study read"    at 25, 50, 75 and 100 percent of the case itself
  //                        (the board, not the footer), once each, so a
  //                        funnel shows how far people get in each one.
  //   "Section viewed"     on the homepage, once each for Selected work,
  //                        About and the contact footer.
  if (window.kNoTrack) return;
  const send = (name, props) => {
    if (window.posthog && typeof window.posthog.capture === "function") {
      window.posthog.capture(name, Object.assign({ page: location.pathname }, props));
    }
  };

  const CASES = { hirebit: "Hirebit", ppm: "Workura", "pricing-grid": "Pricing grid" };
  const slug = (location.pathname.match(/(?:work|case-studies)\/([a-z-]+)/) || [])[1];
  const board = document.querySelector("main.board");

  if (board && CASES[slug]) {
    const name = CASES[slug];
    send("Case study viewed", { case: name });
    const marks = [25, 50, 75, 100];
    let ticking = false;
    const check = () => {
      ticking = false;
      const r = board.getBoundingClientRect();
      const seen = Math.min(1, (window.innerHeight - r.top) / Math.max(1, r.height)) * 100;
      while (marks.length && seen >= marks[0] - 1) {
        const percent = marks.shift();
        send("Case study read", { case: name, percent });
      }
      if (!marks.length) window.removeEventListener("scroll", onScroll);
    };
    const onScroll = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(check); }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // After layout and the page's own scroll restore.
    window.addEventListener("load", check);
    return;
  }

  const SECTIONS = { work: "Selected work", about: "About", contact: "Contact" };
  const boxes = Object.keys(SECTIONS).map((id) => document.getElementById(id)).filter(Boolean);
  if (!boxes.length || !("IntersectionObserver" in window)) return;
  // Counted once a section fills a third of the screen, or all of it when
  // it is shorter than that, so a glimpse past the edge doesn't count.
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        const fill = en.intersectionRect.height / window.innerHeight;
        if (en.isIntersecting && (fill >= 0.33 || en.intersectionRatio >= 0.9)) {
          send("Section viewed", { section: SECTIONS[en.target.id] });
          io.unobserve(en.target);
        }
      });
    },
    { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] }
  );
  boxes.forEach((b) => io.observe(b));
})();
