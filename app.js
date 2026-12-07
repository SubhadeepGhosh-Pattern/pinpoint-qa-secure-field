(function () {
  var DEFAULT_PORT = 8765;
  var params = new URLSearchParams(window.location.search);
  var form = document.getElementById("f");
  var labelEl = document.getElementById("secret-label");

  function resolvePort(raw) {
    if (!raw || !/^\d+$/.test(raw)) {
      return DEFAULT_PORT;
    }
    var port = Number(raw);
    if (port < 1024 || port > 65535) {
      return DEFAULT_PORT;
    }
    return port;
  }

  form.action = "http://127.0.0.1:" + resolvePort(params.get("port")) + "/";

  var label = params.get("label");
  if (label) {
    labelEl.textContent = label.slice(0, 60);
  }
})();
