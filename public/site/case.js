// Option K · case study pages
// The small part of kit.js the case pages need, without its reset:
//   <html class="is-scrolled"> once the page has scrolled, for the nav glass;
//   the nav's white indicator rests on Work, the tab marked aria-current;
//   <html class="k-at-foot"> once the footer comes up, so the case page's own
//   bottom blur and section dashes step aside.
(function () {
  const root = document.documentElement;

  const scrolled = () => root.classList.toggle("is-scrolled", window.scrollY > 8);
  scrolled();
  window.addEventListener("scroll", scrolled, { passive: true });

  const pill = document.querySelector(".k-nav__pill");
  const here = pill && pill.querySelector('[aria-current="true"]');
  if (here) {
    const place = () => {
      pill.style.setProperty("--k-nav-x", here.offsetLeft + "px");
      pill.style.setProperty("--k-nav-w", here.offsetWidth + "px");
    };
    place();
    window.addEventListener("resize", place);
    if (document.fonts) document.fonts.ready.then(place);
  }

  // Opened in the homepage's case sheet (blocks/sheet.js): no nav or footer
  // here, the sheet has its own buttons. Links within the site go to the
  // sheet, which opens another case in place or closes; Escape closes.
  const embed = window.parent !== window && new URLSearchParams(location.search).has("embed");
  if (embed) {
    root.classList.add("k-embed");
    const tell = (msg) => window.parent.postMessage(msg, location.origin);
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]");
      if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.hash)) return;
      e.preventDefault();
      tell({ k: "case-link", href: u.href });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") tell({ k: "case-close" });
    });
  }

  // Sections rise in once as they scroll into view: the board's top-level
  // blocks, each on its own. Hidden only once this script runs, so the page
  // reads fine without it.
  const blocks = [...document.querySelectorAll(".board > *:not(.hero-band)")];
  if ("IntersectionObserver" in window && blocks.length) {
    root.classList.add("k-reveal");
    let wave = 0;
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((x) => x.isIntersecting)
          .forEach((x) => {
            // Blocks that come in together step in 70ms apart
            x.target.style.transitionDelay = wave++ * 70 + "ms";
            x.target.classList.add("is-in");
            io.unobserve(x.target);
          });
        requestAnimationFrame(() => (wave = 0));
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    blocks.forEach((b) => io.observe(b));
  }

  const foot = document.getElementById("contact");
  if (foot && !embed) {
    const atFoot = () => root.classList.toggle("k-at-foot", foot.getBoundingClientRect().top < window.innerHeight - 40);
    atFoot();
    window.addEventListener("scroll", atFoot, { passive: true });
    window.addEventListener("resize", atFoot);
  }
})();
