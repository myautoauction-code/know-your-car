// Know Your Car — CSP-safe external UI script ('self')
(function () {
  var menuBtn = document.getElementById("kyc-mobile-menu-btn");
  var mobileMenu = document.getElementById("kyc-mobile-menu");

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", function () {
      var willOpen = mobileMenu.classList.contains("hidden");
      mobileMenu.classList.toggle("hidden", !willOpen);
      menuBtn.setAttribute("aria-expanded", String(willOpen));
    });
  }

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
    } catch (_err) {
      // Ignore storage access restrictions
    }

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
})();
