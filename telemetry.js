(function () {
  var ENDPOINT = "https://fiveamlabs-telemetry.fiveamlabs.workers.dev/e";
  var script = document.currentScript;
  var game = (script && script.getAttribute("data-game")) || location.pathname.replace(/^\/|\/$/g, "").split("/")[0] || "unknown";
  var sessionId = (typeof crypto !== "undefined" && crypto.randomUUID)
    ? crypto.randomUUID()
    : (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10));

  var activeMs = 0;
  var visibleSince = document.visibilityState === "visible" ? performance.now() : null;

  function activeSeconds() {
    var total = activeMs + (visibleSince !== null ? performance.now() - visibleSince : 0);
    return Math.round(total / 100) / 10;
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") {
      visibleSince = performance.now();
    } else if (visibleSince !== null) {
      activeMs += performance.now() - visibleSince;
      visibleSince = null;
    }
  });

  function send(eventName, payload, useBeacon) {
    try {
      var body = JSON.stringify({
        game: game,
        event: eventName,
        session_id: sessionId,
        duration_s: activeSeconds(),
        payload: payload || null
      });
      if (useBeacon && navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "text/plain" }));
      } else {
        fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: body,
          keepalive: true
        }).catch(function () {});
      }
    } catch (_) {}
  }

  window.fiveamTrack = function (eventName, payload) {
    send(eventName, payload || null, false);
  };

  send("session_start", {
    w: window.innerWidth,
    h: window.innerHeight,
    ref: (document.referrer || "").slice(0, 120)
  }, false);

  var hb = setInterval(function () {
    if (document.visibilityState === "visible") {
      send("heartbeat", null, false);
    }
  }, 30000);

  var ended = false;
  function onEnd() {
    if (ended) return;
    ended = true;
    clearInterval(hb);
    send("session_end", null, true);
  }
  window.addEventListener("pagehide", onEnd);
  window.addEventListener("beforeunload", onEnd);
})();
