// Know Your Car — CSP-safe external UI & cookie-free click tracker ('self')
(function () {
  // 1. Mobile navigation drawer
  var menuBtn = document.getElementById("kyc-mobile-menu-btn");
  var mobileMenu = document.getElementById("kyc-mobile-menu");

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", function () {
      var willOpen = mobileMenu.classList.contains("hidden");
      mobileMenu.classList.toggle("hidden", !willOpen);
      menuBtn.setAttribute("aria-expanded", String(willOpen));
    });
  }

  // 2. Cookie consent banner (active only when adsEnabled = true)
  var STORAGE_KEY = "kyc_cookie_consent_v1";
  var banner = document.getElementById("kyc-cookie-banner");
  var openBtn = document.getElementById("kyc-cookie-preferences-btn");
  var acceptBtn = document.getElementById("kyc-cookie-accept");
  var rejectBtn = document.getElementById("kyc-cookie-reject");

  if (banner) {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) {
        banner.classList.remove("hidden");
      }
    } catch (_err) {}

    if (openBtn) {
      openBtn.addEventListener("click", function () {
        banner.classList.remove("hidden");
      });
    }
    if (acceptBtn) {
      acceptBtn.addEventListener("click", function () {
        try {
          localStorage.setItem(STORAGE_KEY, "accepted");
        } catch (_err) {}
        banner.classList.add("hidden");
      });
    }
    if (rejectBtn) {
      rejectBtn.addEventListener("click", function () {
        try {
          localStorage.setItem(STORAGE_KEY, "essential");
        } catch (_err) {}
        banner.classList.add("hidden");
      });
    }
  }

  // 3. Aggregate cookie-free click & car-of-interest tracker (Google Sheets Apps Script)
  var endpoint = (document.body.getAttribute("data-track-endpoint") || "").trim();
  if (!endpoint || endpoint.indexOf("https://") !== 0) {
    return;
  }

  function sendTrackEvent(eventName, el) {
    if (!eventName) return;
    var payload = {
      event: eventName,
      slug: (el && el.getAttribute("data-track-slug")) || "site-general",
      carName: (el && el.getAttribute("data-track-car")) || "",
      make: (el && el.getAttribute("data-track-make")) || "",
      model: (el && el.getAttribute("data-track-model")) || "",
      chassisCode: (el && el.getAttribute("data-track-chassis")) || "",
      sourcePage: window.location.pathname || "/",
      device: window.innerWidth < 768 ? "Mobile" : "Desktop"
    };

    try {
      // text/plain avoids CORS preflight so mode: "no-cors" works cleanly with Apps Script doPost
      fetch(endpoint, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      }).catch(function () {});
    } catch (_err) {}
  }

  // Log a single car_view on car guide pages
  var viewMarker = document.querySelector("[data-track-page-view]");
  if (viewMarker) {
    sendTrackEvent(viewMarker.getAttribute("data-track-page-view"), viewMarker);
  }

  // Log delegated clicks on car cards, search items, PDF downloads, and TikTok links
  document.addEventListener("click", function (ev) {
    var target = ev.target;
    if (!target || typeof target.closest !== "function") return;
    var tracked = target.closest("[data-track-event]");
    if (!tracked) return;
    sendTrackEvent(tracked.getAttribute("data-track-event"), tracked);
  });
})();
