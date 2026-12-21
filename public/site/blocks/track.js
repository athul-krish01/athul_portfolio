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
(function () {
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
})();
