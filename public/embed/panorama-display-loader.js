/**
 * Panorama display slot loader — runs on publisher origin (e.g. commentprotocol.com).
 * Host sets window.__PANORAMA_AD__ before loading this script:
 *   { apiUrl, placementId, publisherId, assetOrigin?, correlationId?, mountId }
 */
(function () {
  "use strict";

  function stableStringify(obj) {
    if (obj === null || typeof obj !== "object" || Array.isArray(obj)) {
      return JSON.stringify(obj);
    }
    var keys = Object.keys(obj).sort();
    var acc = {};
    for (var i = 0; i < keys.length; i++) {
      acc[keys[i]] = obj[keys[i]];
    }
    return JSON.stringify(acc);
  }

  function hex(buf) {
    return Array.from(new Uint8Array(buf))
      .map(function (b) {
        return b.toString(16).padStart(2, "0");
      })
      .join("");
  }

  function sha256Hex(str) {
    if (!globalThis.crypto || !globalThis.crypto.subtle) {
      return Promise.reject(new Error("crypto.subtle unavailable"));
    }
    var enc = new TextEncoder();
    return crypto.subtle.digest("SHA-256", enc.encode(str)).then(function (buf) {
      return hex(buf);
    });
  }

  function mockSignatureHex(canonical) {
    return sha256Hex("panorama:mock-sig:v1:" + canonical).then(function (h) {
      return "0x" + (h + h).slice(0, 128);
    });
  }

  function resolveAssetUrl(assetUrl, assetOrigin) {
    if (!assetUrl) return "";
    if (/^https?:\/\//i.test(assetUrl)) return assetUrl;
    var base = (assetOrigin || "").replace(/\/$/, "");
    var path = assetUrl.startsWith("/") ? assetUrl : "/" + assetUrl;
    return base ? base + path : path;
  }

  function newEventId(prefix) {
    return (
      (prefix || "evt") +
      "_" +
      Date.now().toString(36) +
      "_" +
      Math.random().toString(36).slice(2, 10)
    );
  }

  function run() {
    var cfg = window.__PANORAMA_AD__;
    if (!cfg || !cfg.apiUrl || !cfg.placementId || !cfg.publisherId) {
      return;
    }
    var mount =
      (cfg.mountId && document.getElementById(cfg.mountId)) ||
      document.querySelector("[data-panorama-root]");
    if (!mount) return;

    var api = String(cfg.apiUrl).replace(/\/$/, "");
    var correlationId = cfg.correlationId || (crypto.randomUUID ? crypto.randomUUID() : "corr_" + Date.now());
    var assetOrigin = cfg.assetOrigin || "https://panoramaprotocol.com";
    var consent = cfg.consentGranted !== false;

    mount.innerHTML =
      '<div class="panorama-ad-slot" style="font-family:system-ui,sans-serif;max-width:320px;margin:12px auto;">' +
      '<div class="panorama-ad-inner" style="position:relative;border:1px solid rgba(0,0,0,0.12);border-radius:12px;overflow:hidden;background:#0f0828;color:#e6dbf5;">' +
      '<span style="position:absolute;right:6px;top:6px;font-size:10px;opacity:0.85;">Ad · Panorama</span>' +
      '<div class="panorama-ad-body" style="padding:28px 10px 10px;min-height:120px;text-align:center;">Loading…</div>' +
      '<div class="panorama-ad-foot" style="font-size:10px;opacity:0.75;padding:6px 8px;border-top:1px solid rgba(255,255,255,0.1);">PoI-ready · consent ' +
      (consent ? "on" : "off") +
      "</div></div></div>";

    var body = mount.querySelector(".panorama-ad-body");
    var inner = mount.querySelector(".panorama-ad-inner");

    if (!consent) {
      body.textContent = "Panorama ads paused (consent off).";
      return;
    }

    fetch(
      api +
        "/v1/display/ads?placementId=" +
        encodeURIComponent(cfg.placementId) +
        "&publisherId=" +
        encodeURIComponent(cfg.publisherId)
    )
      .then(function (r) {
        if (r.status === 204) throw new Error("no_fill");
        if (!r.ok) throw new Error("decision_" + r.status);
        return r.json();
      })
      .then(function (json) {
        var d = json && json.data;
        if (!d || !d.creative || !d.creative.assetUrl) throw new Error("bad_decision");
        var imgUrl = resolveAssetUrl(d.creative.assetUrl, assetOrigin);
        var click = d.creative.clickUrl || "";
        var title = d.creative.title || "Advertisement";
        var wrap = click
          ? '<a href="' +
            click.replace(/"/g, "&quot;") +
            '" target="_blank" rel="noopener noreferrer sponsored" style="display:block">'
          : "<span>";
        var wrapEnd = click ? "</a>" : "</span>";
        body.innerHTML =
          wrap +
          '<img src="' +
          imgUrl.replace(/"/g, "&quot;") +
          '" alt="' +
          title.replace(/"/g, "&quot;") +
          '" width="' +
          (d.creative.width || 300) +
          '" height="' +
          (d.creative.height || 250) +
          '" style="max-width:100%;height:auto;border-radius:8px;" loading="eager" decoding="async" />' +
          wrapEnd;

        var campaignId = d.campaignId;
        var decisionId = d.decisionId;
        var creativeId = d.creativeId;
        var emitted = false;

        function emit(box) {
          if (emitted) return;
          emitted = true;
          var eventId = newEventId("evt_display");
          var ctx = {
            viewabilityThreshold: 0.45,
            dwellMs: 750,
            source: "panorama-display-loader",
            box: box,
          };
          var payload = {
            eventId: eventId,
            placementId: cfg.placementId,
            campaignId: campaignId,
            correlationId: correlationId,
            publisherId: cfg.publisherId,
            surface: "display",
            ctx: ctx,
          };
          if (decisionId) payload.decisionId = decisionId;
          if (creativeId) payload.creativeId = creativeId;

          return mockSignatureHex(stableStringify(payload)).then(function (sig) {
            return fetch(api + "/ingest/impression", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-ecosystem-correlation-id": correlationId,
              },
              body: JSON.stringify(
                Object.assign({}, payload, {
                  signature: sig,
                })
              ),
            });
          });
        }

        var slot = mount.querySelector(".panorama-ad-slot");
        var io = new IntersectionObserver(
          function (entries) {
            var hit = entries.some(function (e) {
              return e.isIntersecting && e.intersectionRatio >= 0.45;
            });
            if (hit) {
              clearTimeout(io._t);
              io._t = setTimeout(function () {
                var rect = slot && slot.getBoundingClientRect();
                var box = rect
                  ? {
                      w: Math.round(rect.width),
                      h: Math.round(rect.height),
                      top: Math.round(rect.top),
                    }
                  : null;
                emit(box).catch(function () {});
              }, 750);
            } else {
              clearTimeout(io._t);
            }
          },
          { threshold: [0, 0.45, 0.99] }
        );
        if (slot) io.observe(slot);
      })
      .catch(function () {
        body.textContent = "Ad slot unavailable.";
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
