(function () {
  try {
    // Bawaan tema adalah Malam ("dark") agar panggung LED tampil kuat sejak muat pertama
    // tanpa kedipan terang -> gelap. Pilihan tersimpan (Siang/Malam/Otomatis) tetap dihormati.
    var pref = "dark";
    var hasExplicit = false;
    try {
      var raw = localStorage.getItem("circaday:v1:profile");
      if (raw) {
        var parsed = JSON.parse(raw);
        var t = parsed && parsed.state && parsed.state.theme;
        if (t === "light" || t === "dark" || t === "auto") {
          pref = t;
          hasExplicit = true;
        }
      }
    } catch {}
    if (!hasExplicit) {
      var legacy = localStorage.getItem("circaday:v1:theme");
      if (legacy === "dark" || legacy === "auto" || legacy === "light") {
        pref = legacy;
      }
    }
    var theme = "dark";
    if (pref === "light") {
      theme = "light";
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
    document.documentElement.dataset.theme = "dark";
  }
})();
