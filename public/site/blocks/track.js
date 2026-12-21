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
})();
