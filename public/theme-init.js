(function () {
  try {
    // Sumber kebenaran utama: state theme di store profil (yang dibaca switch UI).
    // Fallback: kunci lama "circaday:v1:theme" yang ditulis applyThemeToDocument.
    var pref = "light";
    try {
      var raw = localStorage.getItem("circaday:v1:profile");
      if (raw) {
        var parsed = JSON.parse(raw);
        var t = parsed && parsed.state && parsed.state.theme;
        if (t === "light" || t === "dark" || t === "auto") pref = t;
      }
    } catch {}
    if (pref === "light") {
      var legacy = localStorage.getItem("circaday:v1:theme");
      if (legacy === "dark" || legacy === "auto" || legacy === "light") pref = legacy;
    }
    var theme = "light";
    if (pref === "dark") {
      theme = "dark";
    } else if (pref === "auto") {
      var off = parseFloat(localStorage.getItem("circaday:v1:screenOff") || "22");
      if (!isFinite(off)) off = 22;
      var now = new Date();
      var dec = now.getHours() + now.getMinutes() / 60;
      theme = dec >= off || dec < 5 ? "dark" : "light";
    }
    document.documentElement.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme === "dark" ? "#141A1C" : "#F3F7F5");
    }
  } catch {
    document.documentElement.dataset.theme = "light";
  }
})();
