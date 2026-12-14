(function () {
  try {
    var pref = localStorage.getItem("circaday:v1:theme") || "light";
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
