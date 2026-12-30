/** Light UI polish: interactive cards, theme button label, focus helpers */
(function () {
  function polish() {
    try {
      document.querySelectorAll(".stat, .simple-stat, .simple-card, .subject-card").forEach(function (el) {
        el.classList.add("ui-lift");
      });

      var t = document.getElementById("themeToggle");
      if (t && !t.dataset.uiPolished) {
        t.dataset.uiPolished = "1";
        function syncThemeLabel() {
          var dark = document.body.classList.contains("dark");
          t.textContent = dark ? "Light" : "Dark";
          t.title = dark ? "Switch to light mode" : "Switch to dark mode";
        }
        syncThemeLabel();
        t.addEventListener("click", function () {
          setTimeout(syncThemeLabel, 30);
        });
      }

      document.querySelectorAll(".primary, #quick, .chip").forEach(function (btn) {
        if (btn.dataset.pressBound) return;
        btn.dataset.pressBound = "1";
        btn.addEventListener("mousedown", function () {
          btn.style.transform = "scale(0.98)";
        });
        btn.addEventListener("mouseup", function () {
          btn.style.transform = "";
        });
        btn.addEventListener("mouseleave", function () {
          btn.style.transform = "";
        });
      });
    } catch (e) {
      console.warn("[ui-polish]", e);
    }
  }

  var _setView = window.setView;
  if (typeof _setView === "function") {
    window.setView = function () {
      var r = _setView.apply(this, arguments);
      setTimeout(polish, 40);
      return r;
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(polish, 100);
    });
  } else {
    setTimeout(polish, 100);
  }

  ["study", "dashboard", "home"].forEach(function (name) {
    var fn = window[name];
    if (typeof fn === "function") {
      window[name] = function () {
        var r = fn.apply(this, arguments);
        setTimeout(polish, 40);
        return r;
      };
    }
  });
})();
