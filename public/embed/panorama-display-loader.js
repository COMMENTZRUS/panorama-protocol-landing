/**
 * Panorama display slot loader — runs on publisher origin (e.g. commentprotocol.com).
 * Host sets window.__PANORAMA_AD__ before loading this script:
 *   {
 *     apiUrl,              // required — Panorama API origin
 *     publisherId,         // required — Publisher ID
 *     placementId,         // required — Placement ID
 *     assetOrigin?,        // optional — creative asset origin (default https://panoramaprotocol.com)
 *     mountId?,            // optional — target container ID (falls back to [data-panorama-root])
 *     width?,              // optional — slot width in px (1..2000)
 *     height?,             // optional — slot height in px (1..2000)
 *     filmReel?,           // optional — "none" | "horizontal" | "vertical"
 *     correlationId?,      // optional — custom UUID (auto-generated if omitted)
 *     consentGranted?,     // optional — boolean (default false for FTDP opt-in; pass true after consent for FTDP, false pauses ad render)
 *     ftdpEnabled?,        // optional — boolean (default false; explicit opt-in required for zero-PII FTDP signals)
 *     ftdpUnionId?,        // optional — FTDP union ID (default "ftdp-panorama-behavioral-ad-union")
 *     ftdpCategory?,       // optional — page category tag (default "web3")
 *     ftdpRetargeting?,    // optional — boolean (enables zero-cookie FTDP context-slot & blind suppression)
 *     cohortPass?,         // optional — weekly rotating cohort pass ("<topic>:<stage>:YYYY-Www")
 *     suppressionHash?,    // optional — salted 0x<64hex> blind hash (never a raw email or cookie)
 *   }
 * Setting window.__FTDP_CONSENT__ = true grants FTDP consent; false disables FTDP signal emission globally.
 */
(function () {
  "use strict";

  var LOCAL_HOSTS = { localhost: true, "127.0.0.1": true, "::1": true, "[::1]": true };
  var ALLOWED_ASSET_ORIGINS = [
    "https://panoramaprotocol.com",
    "https://www.panoramaprotocol.com",
    "https://cdn.panoramaprotocol.com",
  ];
  var TRUSTED_CDN_HOST_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.panoramaprotocol\.com$/;
  var LOADER_SCRIPT_ORIGIN = (function () {
    try {
      if (typeof document !== "undefined" && document.currentScript && document.currentScript.src) {
        var parsed = new URL(document.currentScript.src);
        if (parsed.protocol === "https:") return parsed.origin;
      }
    } catch (_e) {}
    return "";
  })();
  var LOADER_SCRIPT_CDN_ORIGIN = (function () {
    try {
      if (
        typeof document !== "undefined" &&
        document.currentScript &&
        typeof document.currentScript.getAttribute === "function"
      ) {
        return String(document.currentScript.getAttribute("data-cdn-origin") || "").trim();
      }
    } catch (_e) {}
    return "";
  })();

  var HEX64_0X_RE = /^0x[0-9a-f]{64}$/i;
  var COHORT_PASS_RE = /^[a-z0-9][a-z0-9_-]{1,47}:[a-z0-9_-]{2,24}:\d{4}-W(?:0[1-9]|[1-4]\d|5[0-3])$/;
  var TOPIC_SLUG_RE = /^[a-z0-9][a-z0-9_-]{1,47}$/;
  var ATTENTION_MULTIPLIERS = { deep: 1.85, engaged: 1.35, casual: 1.0, low_confidence: 0.5 };

  function isValidHex64Hash(raw) {
    return typeof raw === "string" && HEX64_0X_RE.test(raw.trim());
  }

  function isValidCohortPass(raw) {
    return typeof raw === "string" && COHORT_PASS_RE.test(raw.trim());
  }

  function isNullifierSuppressed(localHash, suppressedHashes) {
    if (!isValidHex64Hash(localHash) || !Array.isArray(suppressedHashes)) return false;
    var target = localHash.trim().toLowerCase();
    for (var i = 0; i < suppressedHashes.length; i++) {
      if (isValidHex64Hash(suppressedHashes[i]) && suppressedHashes[i].trim().toLowerCase() === target) {
        return true;
      }
    }
    return false;
  }

  function resolveAttentionTierLocal(dwellSeconds, scrollPct, interactions) {
    var dwell = Math.max(0, Number(dwellSeconds) || 0);
    var scroll = Math.max(0, Math.min(100, Number(scrollPct) || 0));
    var acts = Math.max(0, Math.floor(Number(interactions) || 0));
    if (dwell >= 60 && scroll >= 60 && acts >= 2) {
      return { attentionTier: "deep", attentionMultiplier: ATTENTION_MULTIPLIERS.deep };
    }
    if (dwell >= 20 && scroll >= 30) {
      return { attentionTier: "engaged", attentionMultiplier: ATTENTION_MULTIPLIERS.engaged };
    }
    if (dwell >= 5 && scroll >= 10) {
      return { attentionTier: "casual", attentionMultiplier: ATTENTION_MULTIPLIERS.casual };
    }
    return { attentionTier: "low_confidence", attentionMultiplier: ATTENTION_MULTIPLIERS.low_confidence };
  }

  /**
   * Resolves a zero-cookie, zero-PII first-party context slot via `window.FTDP.getContextSlot`
   * (when ftdp-snippet.js v1.7+ is loaded) or Panorama's `/v1/x402/ftdp/retargeting/context-slot`.
   */
  function resolveContextSlotForLoader(opts) {
    if (isGpcEnabled(opts && opts.gpc)) return Promise.resolve(null);
    var topic = String((opts && opts.topic) || "web3").trim().toLowerCase();
    if (!TOPIC_SLUG_RE.test(topic)) topic = "web3";
    var unionId = String((opts && opts.unionId) || "ftdp-panorama-behavioral-ad-union").replace(/[^a-zA-Z0-9_-]/g, "");
    var cohortPass = opts && isValidCohortPass(opts.cohortPass) ? opts.cohortPass.trim() : "";
    var dwellSeconds = Math.max(0, Math.min(3600, Math.round(Number(opts && opts.dwellSeconds) || 0)));
    var scrollPct = Math.max(0, Math.min(100, Math.round(Number(opts && opts.scrollPct) || 0)));
    var interactions = Math.max(0, Math.min(1000, Math.round(Number(opts && opts.interactions) || 0)));

    if (
      typeof window !== "undefined" &&
      window.FTDP &&
      typeof window.FTDP.getContextSlot === "function"
    ) {
      return Promise.resolve()
        .then(function () {
          return window.FTDP.getContextSlot({
            topic: topic,
            unionId: unionId,
            cohortPass: cohortPass || undefined,
            dwellSeconds: dwellSeconds,
            scrollPct: scrollPct,
            interactions: interactions,
          });
        })
        .catch(function () {
          return null;
        });
    }

    var api = opts && opts.api ? sanitizeHttpUrl(String(opts.api)).replace(/\/$/, "") : "";
    if (!api || typeof fetch !== "function") return Promise.resolve(null);
    var url =
      api +
      "/v1/x402/ftdp/retargeting/context-slot?topic=" +
      encodeURIComponent(topic) +
      "&unionId=" +
      encodeURIComponent(unionId) +
      "&dwellSeconds=" +
      encodeURIComponent(String(dwellSeconds)) +
      "&scrollPct=" +
      encodeURIComponent(String(scrollPct)) +
      "&interactions=" +
      encodeURIComponent(String(interactions)) +
      (cohortPass ? "&cohortPass=" + encodeURIComponent(cohortPass) : "");

    return fetch(url, { credentials: "omit", referrerPolicy: "no-referrer" })
      .then(function (r) {
        return r && r.ok ? r.json() : null;
      })
      .then(function (j) {
        return j && j.data ? j.data : j;
      })
      .catch(function () {
        return null;
      });
  }

  function isLocalHostContext() {
    return (
      typeof location !== "undefined" &&
      Boolean(location) &&
      typeof location.hostname === "string" &&
      Boolean(LOCAL_HOSTS[location.hostname.toLowerCase()])
    );
  }

  function isSafeHttpUrl(raw) {
    if (!raw || typeof raw !== "string") return false;
    try {
      var parsed = new URL(raw);
      if (parsed.protocol === "https:") return true;
      if (
        parsed.protocol === "http:" &&
        isLocalHostContext() &&
        LOCAL_HOSTS[parsed.hostname.toLowerCase()]
      ) {
        return true;
      }
    } catch (_e) {
      return false;
    }
    return false;
  }

  function sanitizeHttpUrl(raw) {
    if (!isSafeHttpUrl(raw)) return "";
    return new URL(raw).toString();
  }

  function sanitizeDimension(val, fallback) {
    if (typeof val === "number") {
      if (!isFinite(val) || !Number.isInteger(val) || val < 1 || val > 2000) {
        return fallback;
      }
      return val;
    }
    if (typeof val !== "string" || !/^\d+$/.test(val.trim())) {
      return fallback;
    }
    var parsed = parseInt(val.trim(), 10);
    if (!isFinite(parsed) || parsed < 1 || parsed > 2000) {
      return fallback;
    }
    return parsed;
  }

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

  function extractSafeOrigin(raw) {
    var safe = sanitizeHttpUrl(raw);
    if (!safe) return "";
    try {
      return new URL(safe).origin;
    } catch (_e) {
      return "";
    }
  }

  function isTrustedAssetOrigin(candidateOrigin, pinnedOrigins) {
    if (!candidateOrigin) return false;
    if (pinnedOrigins.indexOf(candidateOrigin) !== -1) return true;
    if (ALLOWED_ASSET_ORIGINS.indexOf(candidateOrigin) !== -1) return true;
    if (LOADER_SCRIPT_ORIGIN && candidateOrigin === LOADER_SCRIPT_ORIGIN) return true;
    try {
      var parsed = new URL(candidateOrigin);
      if (parsed.protocol === "https:" && TRUSTED_CDN_HOST_RE.test(parsed.hostname.toLowerCase())) {
        return true;
      }
    } catch (_e) {
      return false;
    }
    return false;
  }

  function resolveAssetUrl(assetUrl, assetOrigin, apiOrigin, extraAllowedOrigins) {
    if (!assetUrl || typeof assetUrl !== "string") return "";
    var trimmed = assetUrl.trim();
    if (!trimmed) return "";

    var pinnedOrigins = [];
    var hasAssetOrigin = typeof assetOrigin === "string" && assetOrigin.trim() !== "";
    if (hasAssetOrigin) {
      var parsedAssetOrigin = extractSafeOrigin(assetOrigin);
      if (!parsedAssetOrigin) return "";
      pinnedOrigins.push(parsedAssetOrigin);
    }
    if (typeof apiOrigin === "string" && apiOrigin.trim() !== "") {
      var parsedApiOrigin = extractSafeOrigin(apiOrigin);
      if (parsedApiOrigin && pinnedOrigins.indexOf(parsedApiOrigin) === -1) {
        pinnedOrigins.push(parsedApiOrigin);
      }
    }
    if (LOADER_SCRIPT_CDN_ORIGIN) {
      var parsedScriptCdn = extractSafeOrigin(LOADER_SCRIPT_CDN_ORIGIN);
      if (parsedScriptCdn && pinnedOrigins.indexOf(parsedScriptCdn) === -1) {
        pinnedOrigins.push(parsedScriptCdn);
      }
    }
    if (Array.isArray(extraAllowedOrigins)) {
      for (var i = 0; i < extraAllowedOrigins.length; i++) {
        var parsedExtra = extractSafeOrigin(extraAllowedOrigins[i]);
        if (parsedExtra && pinnedOrigins.indexOf(parsedExtra) === -1) {
          pinnedOrigins.push(parsedExtra);
        }
      }
    }

    if (/^https?:\/\//i.test(trimmed)) {
      var safeAbs = sanitizeHttpUrl(trimmed);
      if (!safeAbs) return "";
      var candidateOrigin = new URL(safeAbs).origin;
      if (!isTrustedAssetOrigin(candidateOrigin, pinnedOrigins)) {
        return "";
      }
      return safeAbs;
    }
    // Reject any other explicit URI scheme (javascript:, data:, vbscript:, etc.), protocol-relative //, backslashes, or control chars
    if (
      /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ||
      trimmed.startsWith("//") ||
      /[\u0000-\u001f\u007f\\]/.test(trimmed)
    ) {
      return "";
    }
    var safeOrigin = sanitizeHttpUrl(assetOrigin || "https://panoramaprotocol.com").replace(/\/$/, "");
    if (!safeOrigin) return "";
    var baseOrigin = new URL(safeOrigin).origin;
    var path = trimmed.startsWith("/") ? trimmed : "/" + trimmed;
    var resolved = sanitizeHttpUrl(safeOrigin + path);
    if (!resolved || new URL(resolved).origin !== baseOrigin) return "";
    return resolved;
  }

  function randomHex(bytesLen) {
    if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === "function") {
      var arr = new Uint8Array(bytesLen);
      globalThis.crypto.getRandomValues(arr);
      return hex(arr);
    }
    return Date.now().toString(16);
  }

  function newEventId(prefix) {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
      return (prefix || "evt") + "_" + globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    }
    return (prefix || "evt") + "_" + Date.now().toString(36) + "_" + randomHex(6);
  }

  var FIRST_PARTY_FTDP_DOMAINS = [
    "topnews.network",
    "ratemyvideo.xyz",
    "ratemy.music",
    "commentprotocol.com",
    "streamy.rocks",
  ];

  function isFirstPartyFtdpHost(hostname) {
    var h = String(hostname || "")
      .trim()
      .toLowerCase()
      .replace(/^www\./, "")
      .replace(/\.+$/, "");
    if (!h) return false;
    for (var i = 0; i < FIRST_PARTY_FTDP_DOMAINS.length; i += 1) {
      var dom = FIRST_PARTY_FTDP_DOMAINS[i];
      if (h === dom || h.slice(-(dom.length + 1)) === "." + dom) return true;
    }
    return false;
  }

  function isGpcEnabled(override) {
    if (typeof override === "boolean") return override;
    try {
      return typeof navigator !== "undefined" && navigator.globalPrivacyControl === true;
    } catch (_) {
      return false;
    }
  }

  function isFtdpSignalAllowed(opts) {
    if (!opts || opts.impressionOk !== true) return false;
    if (opts.consent === false || opts.cfgConsentGranted === false) return false;
    if (isGpcEnabled(opts.gpc)) return false;
    if (opts.cfgFtdpEnabled === false) return false;
    if (opts.placementFtdpEnabled === false) return false;
    if (opts.windowFtdpConsent === false) return false;
    var ftdpOptedIn =
      opts.cfgFtdpEnabled === true ||
      (opts.cfgFtdpEnabled !== false && opts.firstPartyHost === true);
    if (!ftdpOptedIn) return false;
    return opts.cfgConsentGranted === true || opts.windowFtdpConsent === true;
  }

  var HUMAN_ACTIVE_BUCKETS = { "0-4s": true, "5-14s": true, "15-44s": true, "45s+": true };
  var HUMAN_SCROLL_BUCKETS = { "0-14%": true, "15-24%": true, "25-49%": true, "50-74%": true, "75%+": true };
  var HUMAN_CADENCE_CLASSES = { "human-organic": true, mechanical: true, "no-scroll": true };
  var HUMAN_VISIBLE_BUCKETS = { "0-49%": true, "50-74%": true, "75-89%": true, "90%+": true };

  function bucketActiveReadSeconds(sec) {
    var s = Math.max(0, Number(sec) || 0);
    if (s < 5) return "0-4s";
    if (s < 15) return "5-14s";
    if (s < 45) return "15-44s";
    return "45s+";
  }

  function bucketScrollDepth(pct) {
    var p = Math.max(0, Math.min(100, Number(pct) || 0));
    if (p < 15) return "0-14%";
    if (p < 25) return "15-24%";
    if (p < 50) return "25-49%";
    if (p < 75) return "50-74%";
    return "75%+";
  }

  function bucketVisibleRatio(ratio) {
    var r = Math.max(0, Math.min(1, Number(ratio) || 0));
    if (r < 0.5) return "0-49%";
    if (r < 0.75) return "50-74%";
    if (r < 0.9) return "75-89%";
    return "90%+";
  }

  function classifyScrollCadence(deltasMs) {
    if (!Array.isArray(deltasMs) || deltasMs.length < 3) return "no-scroll";
    var sum = 0;
    for (var i = 0; i < deltasMs.length; i++) sum += deltasMs[i];
    var mean = sum / deltasMs.length;
    if (!isFinite(mean) || mean <= 0) return "mechanical";
    var sq = 0;
    for (var j = 0; j < deltasMs.length; j++) {
      var diff = deltasMs[j] - mean;
      sq += diff * diff;
    }
    var stdDev = Math.sqrt(sq / deltasMs.length);
    var cv = stdDev / mean;
    // Perfectly uniform interval pacing indicates automated scroll loops
    return cv < 0.08 ? "mechanical" : "human-organic";
  }

  function buildSafeHumanSignals(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    var activeReadBucket = typeof raw.activeReadBucket === "string" ? raw.activeReadBucket.trim() : "";
    var scrollDepthBucket = typeof raw.scrollDepthBucket === "string" ? raw.scrollDepthBucket.trim() : "";
    var cadenceClass = typeof raw.cadenceClass === "string" ? raw.cadenceClass.trim() : "";
    var visibleRatioBucket = typeof raw.visibleRatioBucket === "string" ? raw.visibleRatioBucket.trim() : "";
    if (!HUMAN_ACTIVE_BUCKETS[activeReadBucket]) return null;
    if (!HUMAN_SCROLL_BUCKETS[scrollDepthBucket]) return null;
    if (!HUMAN_CADENCE_CLASSES[cadenceClass]) return null;
    if (!HUMAN_VISIBLE_BUCKETS[visibleRatioBucket]) return null;
    if (raw.piiFields !== undefined && raw.piiFields !== 0) return null;
    return {
      activeReadBucket: activeReadBucket,
      scrollDepthBucket: scrollDepthBucket,
      cadenceClass: cadenceClass,
      visibleRatioBucket: visibleRatioBucket,
      piiFields: 0,
    };
  }

  function createCoarseReadingObserver() {
    var startMs = Date.now();
    var lastTickMs = startMs;
    var visibleMs = 0;
    var maxScrollPct = 0;
    var lastScrollAtMs = 0;
    var intervalDeltas = [];
    var stopped = false;

    function isVisible() {
      return typeof document === "undefined" || document.visibilityState === "visible";
    }

    // Track prior visibility state so transitioning visible -> hidden credits visible elapsed time
    // and transitioning hidden -> visible does NOT credit hidden background time.
    var wasVisible = isVisible();

    function flushVisibleTime() {
      var now = Date.now();
      if (wasVisible) {
        visibleMs += Math.max(0, now - lastTickMs);
      }
      lastTickMs = now;
      wasVisible = isVisible();
    }

    function onScroll() {
      if (stopped || !isVisible()) return;
      var docEl = typeof document !== "undefined" ? document.documentElement : null;
      var winH = typeof window !== "undefined" ? window.innerHeight || 0 : 0;
      var scrollTop = typeof window !== "undefined" ? window.scrollY || 0 : 0;
      var scrollH = docEl ? Math.max(docEl.scrollHeight || 0, winH) : winH;
      var maxReachable = Math.max(1, scrollH - winH);
      var rawPct = Math.round(((scrollTop + winH) / Math.max(1, scrollH)) * 100);
      if (scrollH > winH && scrollTop > 0) {
        rawPct = Math.max(rawPct, Math.round((scrollTop / maxReachable) * 100));
      }
      var milestone = rawPct >= 75 ? 75 : rawPct >= 50 ? 50 : rawPct >= 25 ? 25 : rawPct >= 15 ? 15 : 0;
      if (milestone > maxScrollPct) maxScrollPct = milestone;

      var now = Date.now();
      if (lastScrollAtMs > 0) {
        var delta = now - lastScrollAtMs;
        if (delta >= 40 && delta <= 15000) {
          intervalDeltas.push(delta);
          if (intervalDeltas.length > 12) intervalDeltas.shift();
        }
      }
      lastScrollAtMs = now;
    }

    function onVis() {
      flushVisibleTime();
    }

    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", onVis);
    }
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    function dispose() {
      if (stopped) return;
      stopped = true;
      intervalDeltas.length = 0;
      lastScrollAtMs = 0;
      if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
        document.removeEventListener("visibilitychange", onVis);
      }
      if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
        window.removeEventListener("scroll", onScroll);
      }
    }

    return {
      dispose: dispose,
      snapshotAndClear: function () {
        flushVisibleTime();
        var elapsedMs = Math.max(1, Date.now() - startMs);
        var ratio = visibleMs / elapsedMs;
        var cadence = classifyScrollCadence(intervalDeltas);
        // Immediately discard ephemeral scroll interval deltas so raw timings never persist or leave the browser
        dispose();
        return buildSafeHumanSignals({
          activeReadBucket: bucketActiveReadSeconds(visibleMs / 1000),
          scrollDepthBucket: bucketScrollDepth(maxScrollPct),
          cadenceClass: cadence,
          visibleRatioBucket: bucketVisibleRatio(ratio),
          piiFields: 0,
        });
      },
    };
  }

  function sanitizeFilmReel(raw) {
    var s = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    if (s === "horizontal" || s === "vertical" || s === "none") return s;
    return "none";
  }

  function makeSprocketRail(orientation) {
    var rail = document.createElement("div");
    rail.setAttribute("aria-hidden", "true");
    rail.style.pointerEvents = "none";
    rail.style.flexShrink = "0";
    if (orientation === "horizontal") {
      rail.style.height = "12px";
      rail.style.width = "100%";
      rail.style.backgroundImage =
        "repeating-linear-gradient(90deg, transparent 0px, transparent 8px, rgba(6,2,16,0.85) 8px, rgba(6,2,16,0.85) 16px)";
    } else {
      rail.style.width = "12px";
      rail.style.alignSelf = "stretch";
      rail.style.backgroundImage =
        "repeating-linear-gradient(180deg, transparent 0px, transparent 8px, rgba(6,2,16,0.85) 8px, rgba(6,2,16,0.85) 16px)";
    }
    return rail;
  }

  function buildSlotShell(mount, consent, filmReel, ftdpActive) {
    while (mount.firstChild) {
      mount.removeChild(mount.firstChild);
    }
    var styleMode = sanitizeFilmReel(filmReel);

    var slot = document.createElement("div");
    slot.className = "panorama-ad-slot panorama-ad-slot--" + styleMode;
    slot.setAttribute("data-panorama-frame", styleMode);
    slot.style.fontFamily = "system-ui,sans-serif";
    slot.style.width = "100%";
    slot.style.maxWidth = "340px";
    slot.style.margin = "12px auto";
    slot.style.boxSizing = "border-box";

    var inner = document.createElement("div");
    inner.className = "panorama-ad-inner";
    inner.style.position = "relative";
    inner.style.border = "1px solid rgba(180,120,255,0.28)";
    inner.style.borderRadius = "12px";
    inner.style.overflow = "hidden";
    inner.style.background = "#0f0828";
    inner.style.color = "#e6dbf5";
    inner.style.flex = "1 1 auto";
    inner.style.minWidth = "0";

    var badge = document.createElement("span");
    badge.textContent = "Ad \u00b7 Panorama";
    badge.style.position = "absolute";
    badge.style.right = "8px";
    badge.style.top = "6px";
    badge.style.fontSize = "10px";
    badge.style.opacity = "0.85";

    var body = document.createElement("div");
    body.className = "panorama-ad-body";
    body.style.padding = "26px 10px 10px";
    body.style.minHeight = "80px";
    body.style.textAlign = "center";
    body.style.display = "flex";
    body.style.alignItems = "center";
    body.style.justifyContent = "center";
    body.textContent = "Loading\u2026";

    var foot = document.createElement("div");
    foot.className = "panorama-ad-foot";
    foot.style.fontSize = "10px";
    foot.style.opacity = "0.75";
    foot.style.padding = "6px 8px";
    foot.style.borderTop = "1px solid rgba(255,255,255,0.1)";
    foot.textContent =
      (consent && ftdpActive ? "PoI + FTDP" : "PoI-ready") + " \u00b7 consent " + (consent ? "on" : "off");

    inner.appendChild(badge);
    inner.appendChild(body);
    inner.appendChild(foot);

    if (styleMode === "horizontal") {
      slot.style.borderRadius = "14px";
      slot.style.padding = "6px 10px";
      slot.style.background = "linear-gradient(180deg, #1a1026 0%, #2a1840 50%, #140c1f 100%)";
      slot.style.border = "1px solid rgba(180,120,255,0.32)";
      slot.style.display = "flex";
      slot.style.flexDirection = "column";
      slot.style.gap = "6px";
      slot.appendChild(makeSprocketRail("horizontal"));
      slot.appendChild(inner);
      slot.appendChild(makeSprocketRail("horizontal"));
    } else if (styleMode === "vertical") {
      slot.style.borderRadius = "14px";
      slot.style.padding = "10px 6px";
      slot.style.background = "linear-gradient(90deg, #140c1f 0%, #2a1840 50%, #140c1f 100%)";
      slot.style.border = "1px solid rgba(180,120,255,0.32)";
      slot.style.display = "flex";
      slot.style.flexDirection = "row";
      slot.style.alignItems = "stretch";
      slot.style.gap = "6px";
      slot.appendChild(makeSprocketRail("vertical"));
      slot.appendChild(inner);
      slot.appendChild(makeSprocketRail("vertical"));
    } else {
      slot.appendChild(inner);
    }

    mount.appendChild(slot);

    return { slot: slot, body: body, badge: badge, filmReel: styleMode };
  }

  function sanitizeNetworkId(raw) {
    if (typeof raw !== "string") return "";
    var clean = raw.trim();
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{2,63}$/.test(clean)) return "";
    return clean;
  }

  function renderCreative(body, imgUrl, clickUrl, title, width, height, onClick) {
    while (body.firstChild) {
      body.removeChild(body.firstChild);
    }

    var img = document.createElement("img");
    img.setAttribute("src", imgUrl);
    img.setAttribute("alt", typeof title === "string" && title.trim() ? title.trim().slice(0, 200) : "Advertisement");
    img.setAttribute("width", String(sanitizeDimension(width, 300)));
    img.setAttribute("height", String(sanitizeDimension(height, 250)));
    img.style.maxWidth = "100%";
    img.style.width = "100%";
    img.style.height = "auto";
    img.style.objectFit = "contain";
    img.style.display = "block";
    img.style.margin = "0 auto";
    img.style.borderRadius = "8px";
    img.setAttribute("loading", "eager");
    img.setAttribute("decoding", "async");
    img.setAttribute("referrerpolicy", "no-referrer");

    var safeClick = sanitizeHttpUrl(clickUrl);
    if (safeClick) {
      var link = document.createElement("a");
      link.setAttribute("href", safeClick);
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer sponsored");
      link.style.display = "block";
      if (typeof onClick === "function") {
        link.addEventListener("click", function () {
          onClick(safeClick);
        });
      }
      link.appendChild(img);
      body.appendChild(link);
    } else {
      var span = document.createElement("span");
      span.appendChild(img);
      body.appendChild(span);
    }
  }

  function run() {
    var scriptEl =
      (typeof document !== "undefined" && document.currentScript) ||
      (typeof document !== "undefined" &&
        document.querySelector('script[src*="panorama-display-loader"][data-placement]')) ||
      null;
    var cfg = window.__PANORAMA_AD__;
    if (!cfg && scriptEl) {
      cfg = {
        apiUrl: scriptEl.getAttribute("data-api") || "https://panorama-market-api-production.up.railway.app",
        placementId: scriptEl.getAttribute("data-placement") || "",
        publisherId: scriptEl.getAttribute("data-publisher") || "",
        networkId: scriptEl.getAttribute("data-network") || "",
        mountId: scriptEl.getAttribute("data-mount") || "",
        consentGranted: scriptEl.getAttribute("data-consent") !== "false",
      };
    }
    if (!cfg || !cfg.apiUrl || !cfg.placementId || !cfg.publisherId) {
      return;
    }
    var api = sanitizeHttpUrl(String(cfg.apiUrl)).replace(/\/$/, "");
    if (!api) return;
    var apiOrigin = new URL(api).origin;

    var mount =
      (cfg.mountId && document.getElementById(cfg.mountId)) ||
      document.querySelector("[data-panorama-root]");
    if (!mount && scriptEl && scriptEl.parentNode) {
      mount = document.createElement("div");
      mount.setAttribute("data-panorama-root", "1");
      scriptEl.parentNode.insertBefore(mount, scriptEl.nextSibling);
    }
    if (!mount) return;
    var safeNetworkId = sanitizeNetworkId(
      cfg.networkId ||
        cfg.network ||
        (mount && mount.getAttribute("data-network")) ||
        (scriptEl && scriptEl.getAttribute("data-network")) ||
        ""
    );

    var correlationId =
      cfg.correlationId ||
      (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function"
        ? globalThis.crypto.randomUUID()
        : "corr_" + Date.now() + "_" + randomHex(6));
    var assetOrigin = sanitizeHttpUrl(cfg.assetOrigin || "https://panoramaprotocol.com") || "https://panoramaprotocol.com";
    var consent = cfg.consentGranted !== false;

    var filmReel = sanitizeFilmReel(cfg.filmReel);
    var firstPartyHost = isFirstPartyFtdpHost(
      typeof location !== "undefined" && location.hostname ? location.hostname : ""
    );
    var effectiveCfgFtdpEnabled =
      cfg.ftdpEnabled === false ? false : cfg.ftdpEnabled === true || firstPartyHost;
    var gpcBlocked = isGpcEnabled();
    var ftdpActive = effectiveCfgFtdpEnabled === true && isFtdpSignalAllowed({
      impressionOk: true,
      consent: consent,
      cfgConsentGranted: cfg.consentGranted,
      cfgFtdpEnabled: effectiveCfgFtdpEnabled,
      firstPartyHost: firstPartyHost,
      gpc: gpcBlocked,
      windowFtdpConsent: typeof window !== "undefined" ? window.__FTDP_CONSENT__ : undefined,
    });
    var shell = buildSlotShell(mount, consent, filmReel, ftdpActive);
    var body = shell.body;
    var slot = shell.slot;

    if (!consent) {
      body.textContent = "Panorama ads paused (consent off).";
      return;
    }

    var safeSuppressionHash = isValidHex64Hash(cfg.suppressionHash)
      ? cfg.suppressionHash.trim().toLowerCase()
      : "";
    var safeCohortPass = isValidCohortPass(cfg.cohortPass) ? cfg.cohortPass.trim() : "";
    var hasExplicitTelemetryConsent =
      !isGpcEnabled() &&
      cfg.consentGranted !== false &&
      (typeof window === "undefined" || window.__FTDP_CONSENT__ !== false) &&
      (cfg.consentGranted === true ||
        (typeof window !== "undefined" && window.__FTDP_CONSENT__ === true));

    function requestDecision() {
      var decisionUrl =
        api +
        "/v1/display/ads?placementId=" +
        encodeURIComponent(cfg.placementId) +
        "&publisherId=" +
        encodeURIComponent(cfg.publisherId) +
        (safeNetworkId ? "&network=" + encodeURIComponent(safeNetworkId) : "");
      // Transmit blind suppression hash & rotating cohort pass via non-logged custom headers
      // rather than GET URL query parameters to prevent CDN/proxy/history access-log leakage.
      // Fail closed when Global Privacy Control (GPC) is enabled.
      var decisionHeaders = {};
      if (!isGpcEnabled()) {
        if (safeSuppressionHash) {
          decisionHeaders["X-Panorama-Suppression-Hash"] = safeSuppressionHash;
        }
        if (safeCohortPass) {
          decisionHeaders["X-Panorama-Cohort-Pass"] = safeCohortPass;
        }
      }
      return fetch(decisionUrl, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        headers: decisionHeaders,
      }).then(function (r) {
        if (r.status === 204) throw new Error("no_fill");
        if (!r.ok) throw new Error("decision_" + r.status);
        return r.json();
      });
    }

    requestDecision()
      .then(function (json) {
        var d = json && json.data;
        if (!d || !d.creative || !d.creative.assetUrl) throw new Error("bad_decision");
        if (
          shell.badge &&
          d.network &&
          d.network.isFlagship === false &&
          typeof d.network.name === "string" &&
          d.network.name.trim()
        ) {
          shell.badge.textContent = "Ad \u00b7 " + d.network.name.trim().slice(0, 48) + " via Panorama";
        }
        // Fail-safe FTDP zero-cookie retargeting: blind suppression & first-party context-slot evaluation
        // Fail closed when Global Privacy Control (GPC) is enabled.
        var retargetingContextSlot = null;
        if (cfg.ftdpRetargeting === true && !isGpcEnabled()) {
          if (
            safeSuppressionHash &&
            Array.isArray(d.suppressedHashes) &&
            isNullifierSuppressed(safeSuppressionHash, d.suppressedHashes)
          ) {
            while (mount.firstChild) {
              mount.removeChild(mount.firstChild);
            }
            return;
          }
          var localAttention = resolveAttentionTierLocal(0, 0, 0);
          retargetingContextSlot = localAttention;
          resolveContextSlotForLoader({
            api: api,
            topic: cfg.ftdpCategory || (d.placement && d.placement.category) || "web3",
            unionId:
              cfg.ftdpUnionId ||
              (d.placement && d.placement.ftdpUnionId) ||
              "ftdp-panorama-behavioral-ad-union",
            cohortPass: safeCohortPass,
            dwellSeconds: 1,
            scrollPct: 0,
            interactions: 0,
          })
            .then(function (resolvedSlot) {
              if (resolvedSlot && typeof resolvedSlot === "object") {
                retargetingContextSlot = resolvedSlot;
              }
            })
            .catch(function () {});
        }
        var extraAssetOrigins = [];
        if (cfg.cdnOrigin) extraAssetOrigins.push(cfg.cdnOrigin);
        var imgUrl = resolveAssetUrl(d.creative.assetUrl, assetOrigin, apiOrigin, extraAssetOrigins);
        if (!imgUrl) throw new Error("unsafe_asset_url");

        var liveFilmReel = d.placement && d.placement.filmReel ? sanitizeFilmReel(d.placement.filmReel) : filmReel;
        var resolvedFirstParty = firstPartyHost || Boolean(d.placement && d.placement.firstPartyPublisher === true);
        var resolvedFtdpOptIn =
          cfg.ftdpEnabled === false ? false : cfg.ftdpEnabled === true || resolvedFirstParty;
        var liveFtdpActive = resolvedFtdpOptIn === true && isFtdpSignalAllowed({
          impressionOk: true,
          consent: consent,
          cfgConsentGranted: cfg.consentGranted,
          cfgFtdpEnabled: resolvedFtdpOptIn,
          firstPartyHost: resolvedFirstParty,
          gpc: isGpcEnabled(),
          placementFtdpEnabled: d.placement ? d.placement.ftdpEnabled : undefined,
          windowFtdpConsent: typeof window !== "undefined" ? window.__FTDP_CONSENT__ : undefined,
        });
        if (liveFilmReel !== filmReel || liveFtdpActive !== ftdpActive) {
          filmReel = liveFilmReel;
          ftdpActive = liveFtdpActive;
          shell = buildSlotShell(mount, consent, filmReel, ftdpActive);
          body = shell.body;
          slot = shell.slot;
        }

        var campaignId = d.campaignId;
        var decisionId = d.decisionId;
        var decisionToken = d.decisionToken;
        var creativeId = d.creativeId;
        var clickToken = d.decisionToken;
        var clickDecisionId = d.decisionId;
        var clickCreativeId = d.creativeId;
        var emitted = false;
        // Only collect scroll/visibility humanSignals when explicit consent is granted.
        var readingObserver = hasExplicitTelemetryConsent ? createCoarseReadingObserver() : null;

        function emitClick(clickedUrl) {
          if (!campaignId || !clickToken || typeof clickToken !== "string") return;
          var usedToken = clickToken;
          var usedDecisionId = clickDecisionId;
          var usedCampaignId = campaignId;
          var usedCreativeId = clickCreativeId;
          // Clear only the click token copy so an early click cannot wipe the impression decisionToken.
          clickToken = "";
          // Refresh click token in background for repeat clicks without overwriting campaignId or impression metadata.
          requestDecision()
            .then(function (nextJson) {
              var nd = nextJson && nextJson.data;
              if (nd && nd.decisionToken && (!nd.campaignId || nd.campaignId === campaignId)) {
                clickDecisionId = nd.decisionId || clickDecisionId;
                clickToken = nd.decisionToken;
                clickCreativeId = nd.creativeId || clickCreativeId;
              }
            })
            .catch(function () {});

          var eventId = newEventId("evt_click");
          var payload = {
            eventId: eventId,
            placementId: cfg.placementId,
            campaignId: usedCampaignId,
            correlationId: correlationId,
            publisherId: cfg.publisherId,
            surface: "display",
            clickUrl: clickedUrl,
            ctx: {
              source: "panorama-display-loader",
              filmReel: filmReel,
            },
          };
          if (usedDecisionId) payload.decisionId = usedDecisionId;
          if (usedCreativeId) payload.creativeId = usedCreativeId;

          var bodyObj = Object.assign({}, payload, { decisionToken: usedToken });
          fetch(api + "/ingest/click", {
            method: "POST",
            credentials: "omit",
            keepalive: true,
            referrerPolicy: "no-referrer",
            headers: {
              "Content-Type": "application/json",
              "x-ecosystem-correlation-id": correlationId,
            },
            body: JSON.stringify(bodyObj),
          })
            .then(function (resp) {
              var clickFtdpAllowed = isFtdpSignalAllowed({
                impressionOk: Boolean(resp && resp.ok),
                consent: consent,
                cfgConsentGranted: cfg.consentGranted,
                cfgFtdpEnabled: resolvedFtdpOptIn,
                firstPartyHost: resolvedFirstParty,
                gpc: isGpcEnabled(),
                placementFtdpEnabled: d.placement ? d.placement.ftdpEnabled : undefined,
                windowFtdpConsent: typeof window !== "undefined" ? window.__FTDP_CONSENT__ : undefined,
              });
              if (clickFtdpAllowed) {
                var clickUnionId = String(
                  cfg.ftdpUnionId ||
                    (d.placement && d.placement.ftdpUnionId) ||
                    "ftdp-panorama-behavioral-ad-union"
                ).replace(/[^a-zA-Z0-9_-]/g, "");
                var clickCategory = String(
                  cfg.ftdpCategory || (d.placement && d.placement.category) || "web3"
                )
                  .toLowerCase()
                  .replace(/[^a-z0-9_-]/g, "")
                  .slice(0, 48);
                if (clickUnionId) {
                  fetch(api + "/v1/x402/data-unions/" + encodeURIComponent(clickUnionId) + "/signals", {
                    method: "POST",
                    credentials: "omit",
                    keepalive: true,
                    referrerPolicy: "no-referrer",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      publisherId: cfg.publisherId,
                      placementId: cfg.placementId,
                      category: clickCategory || "web3",
                      engagementBucket: "clicked",
                      consentGranted: true,
                      piiFields: 0,
                    }),
                  }).catch(function () {});
                }
              }
            })
            .catch(function () {});
        }

        var serverW = d.placement && d.placement.width ? sanitizeDimension(d.placement.width, 0) : 0;
        var serverH = d.placement && d.placement.height ? sanitizeDimension(d.placement.height, 0) : 0;
        var targetW = serverW || sanitizeDimension(cfg.width, sanitizeDimension(d.creative.width, 300));
        var targetH = serverH || sanitizeDimension(cfg.height, sanitizeDimension(d.creative.height, 250));
        if (slot && slot.style) {
          var chromePad = filmReel === "vertical" ? 64 : filmReel === "horizontal" ? 44 : 24;
          slot.style.maxWidth = String(targetW + chromePad) + "px";
        }
        renderCreative(
          body,
          imgUrl,
          d.creative.clickUrl || "",
          d.creative.title || "Advertisement",
          targetW,
          targetH,
          emitClick
        );

        function emit(box) {
          if (emitted) return Promise.resolve();
          emitted = true;
          var telemetryAllowed = hasExplicitTelemetryConsent && !isGpcEnabled();
          var humanSignals =
            telemetryAllowed && readingObserver
              ? readingObserver.snapshotAndClear()
              : null;
          if (!telemetryAllowed && readingObserver) {
            readingObserver.dispose();
          }
          var eventId = newEventId("evt_display");
          var ctx = {
            viewabilityThreshold: 0.45,
            dwellMs: 750,
            source: "panorama-display-loader",
          };
          // Only attach layout box coordinates when explicit consent is granted and GPC is off.
          if (telemetryAllowed && box) {
            ctx.box = box;
          }
          if (telemetryAllowed && retargetingContextSlot && retargetingContextSlot.attentionTier) {
            ctx.attentionTier = String(retargetingContextSlot.attentionTier);
          }
          var payload = {
            eventId: eventId,
            placementId: cfg.placementId,
            campaignId: campaignId,
            correlationId: correlationId,
            publisherId: cfg.publisherId,
            surface: "display",
            ctx: ctx,
          };
          if (humanSignals) payload.humanSignals = humanSignals;
          if (decisionId) payload.decisionId = decisionId;
          if (creativeId) payload.creativeId = creativeId;

          return mockSignatureHex(stableStringify(payload)).then(function (sig) {
            var bodyObj = Object.assign({}, payload, {
              signature: sig,
            });
            if (decisionToken && typeof decisionToken === "string") {
              bodyObj.decisionToken = decisionToken;
            }
            return fetch(api + "/ingest/impression", {
              method: "POST",
              credentials: "omit",
              referrerPolicy: "no-referrer",
              headers: {
                "Content-Type": "application/json",
                "x-ecosystem-correlation-id": correlationId,
              },
              body: JSON.stringify(bodyObj),
            }).then(function (resp) {
              // Explicit opt-in FTDP Data Union zero-PII signal emission (gated on verified impression, explicit consent & non-GPC)
              var ftdpAllowed = isFtdpSignalAllowed({
                impressionOk: Boolean(resp && resp.ok),
                consent: consent,
                cfgConsentGranted: cfg.consentGranted,
                cfgFtdpEnabled: resolvedFtdpOptIn,
                firstPartyHost: resolvedFirstParty,
                gpc: isGpcEnabled(),
                placementFtdpEnabled: d.placement ? d.placement.ftdpEnabled : undefined,
                windowFtdpConsent: typeof window !== "undefined" ? window.__FTDP_CONSENT__ : undefined,
              });
              if (ftdpAllowed) {
                var unionId = String(
                  cfg.ftdpUnionId ||
                    (d.placement && d.placement.ftdpUnionId) ||
                    "ftdp-panorama-behavioral-ad-union"
                ).replace(/[^a-zA-Z0-9_-]/g, "");
                var category = String(
                  cfg.ftdpCategory || (d.placement && d.placement.category) || "web3"
                )
                  .toLowerCase()
                  .replace(/[^a-z0-9_-]/g, "")
                  .slice(0, 48);
                if (unionId) {
                  var ftdpBody = {
                    publisherId: cfg.publisherId,
                    placementId: cfg.placementId,
                    category: category || "web3",
                    engagementBucket: "verified_750ms",
                    consentGranted: true,
                    piiFields: 0,
                  };
                  if (humanSignals) ftdpBody.humanSignals = humanSignals;
                  fetch(api + "/v1/x402/data-unions/" + encodeURIComponent(unionId) + "/signals", {
                    method: "POST",
                    credentials: "omit",
                    keepalive: true,
                    referrerPolicy: "no-referrer",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(ftdpBody),
                  }).catch(function () {});
                }
              }
              return resp;
            });
          });
        }

        function isPageVisible() {
          return typeof document === "undefined" || document.visibilityState === "visible";
        }

        var inView = false;
        var dwellTimer = null;
        var cleanedUp = false;
        var io = null;
        var mo = null;

        function clearDwellTimer() {
          if (dwellTimer !== null) {
            clearTimeout(dwellTimer);
            dwellTimer = null;
          }
        }

        function cleanup() {
          if (cleanedUp) return;
          cleanedUp = true;
          clearDwellTimer();
          if (readingObserver) {
            readingObserver.dispose();
          }
          if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
            document.removeEventListener("visibilitychange", onVisibilityChange);
          }
          if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
            window.removeEventListener("pagehide", cleanup);
          }
          if (io && typeof io.disconnect === "function") {
            io.disconnect();
            io = null;
          }
          if (mo && typeof mo.disconnect === "function") {
            mo.disconnect();
            mo = null;
          }
        }

        function onVisibilityChange() {
          if (emitted || cleanedUp) {
            clearDwellTimer();
            return;
          }
          if (!isPageVisible()) {
            clearDwellTimer();
          } else if (inView) {
            scheduleDwellEmit();
          }
        }

        function scheduleDwellEmit() {
          clearDwellTimer();
          if (emitted || cleanedUp || !inView || !isPageVisible()) return;
          dwellTimer = setTimeout(function () {
            dwellTimer = null;
            if (emitted || cleanedUp || !inView || !isPageVisible()) return;
            var rect = slot && slot.getBoundingClientRect();
            var box = rect
              ? {
                  w: Math.round(rect.width),
                  h: Math.round(rect.height),
                  top: Math.round(rect.top),
                }
              : null;
            emit(box).catch(function () {});
            cleanup();
          }, 750);
        }

        io = new IntersectionObserver(
          function (entries) {
            if (emitted || cleanedUp) return;
            inView = entries.some(function (e) {
              return e.isIntersecting && e.intersectionRatio >= 0.45;
            });
            if (inView && isPageVisible()) {
              scheduleDwellEmit();
            } else {
              clearDwellTimer();
            }
          },
          { threshold: [0, 0.45, 0.99] }
        );
        if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
          document.addEventListener("visibilitychange", onVisibilityChange);
        }
        if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
          window.addEventListener("pagehide", cleanup);
        }
        if (typeof MutationObserver === "function" && mount) {
          mo = new MutationObserver(function () {
            if (
              (typeof document !== "undefined" && !document.contains(mount)) ||
              (slot && slot.isConnected === false) ||
              mount.isConnected === false ||
              (slot && !mount.contains(slot))
            ) {
              cleanup();
            }
          });
          var observeTarget =
            (typeof document !== "undefined" && document.body) || mount.parentNode || mount;
          mo.observe(observeTarget, { childList: true, subtree: true });
        }
        if (slot) io.observe(slot);
      })
      .catch(function (err) {
        if (err && err.message === "no_fill") {
          while (mount.firstChild) {
            mount.removeChild(mount.firstChild);
          }
          return;
        }
        body.textContent = "Ad slot unavailable.";
      });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      isSafeHttpUrl: isSafeHttpUrl,
      sanitizeHttpUrl: sanitizeHttpUrl,
      sanitizeDimension: sanitizeDimension,
      sanitizeNetworkId: sanitizeNetworkId,
      resolveAssetUrl: resolveAssetUrl,
      renderCreative: renderCreative,
      FIRST_PARTY_FTDP_DOMAINS: FIRST_PARTY_FTDP_DOMAINS,
      isFirstPartyFtdpHost: isFirstPartyFtdpHost,
      isGpcEnabled: isGpcEnabled,
      isFtdpSignalAllowed: isFtdpSignalAllowed,
      buildSafeHumanSignals: buildSafeHumanSignals,
      classifyScrollCadence: classifyScrollCadence,
      createCoarseReadingObserver: createCoarseReadingObserver,
      isValidHex64Hash: isValidHex64Hash,
      isValidCohortPass: isValidCohortPass,
      isNullifierSuppressed: isNullifierSuppressed,
      resolveAttentionTierLocal: resolveAttentionTierLocal,
      resolveContextSlotForLoader: resolveContextSlotForLoader,
    };
  } else if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", run);
    } else {
      run();
    }
  }
})();
