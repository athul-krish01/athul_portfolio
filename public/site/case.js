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

  const foot = document.getElementById("contact");
  if (foot) {
    const atFoot = () => root.classList.toggle("k-at-foot", foot.getBoundingClientRect().top < window.innerHeight - 40);
    atFoot();
    window.addEventListener("scroll", atFoot, { passive: true });
    window.addEventListener("resize", atFoot);
  }
})();
