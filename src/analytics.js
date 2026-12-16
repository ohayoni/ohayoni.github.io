let config = { ymId: 0, gaId: "", debug: false };
let previousPath = "";

export function initAnalytics(value = {}) {
  config = { ...config, ...value };
  try {
    if (config.ymId && !window.ym) {
      (function (m, e, t, r, i, k, a) {
        m[i] =
          m[i] ||
          function () {
            (m[i].a = m[i].a || []).push(arguments);
          };
        m[i].l = 1 * new Date();
        k = e.createElement(t);
        a = e.getElementsByTagName(t)[0];
        k.async = 1;
        k.src = r;
        a.parentNode.insertBefore(k, a);
      })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
      window.ym(config.ymId, "init", {
        defer: true,
        clickmap: true,
        trackLinks: true,
        accurateTrackBounce: true,
        webvisor: true,
      });
    }
    if (config.gaId) {
      window.dataLayer = window.dataLayer || [];
      if (!window.gtag) {
        window.gtag = function () {
          window.dataLayer.push(arguments);
        };
        window.gtag("js", new Date());
      }
      window.gtag("config", config.gaId, { send_page_view: false });
      const src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.gaId)}`;
      if (!document.querySelector(`script[src="${src}"]`)) {
        const s = document.createElement("script");
        s.async = true;
        s.src = src;
        document.head.append(s);
      }
    }
  } catch {
    // Игнорируем блокировку трекеров
  }
}

export function trackPageView(path, title = "") {
  const virtualPath = String(path || "#/").replace(/^#/, "") || "/";
  try {
    if (config.ymId && typeof window.ym === "function") {
      window.ym(config.ymId, "hit", location.origin + virtualPath, {
        title,
        referer: previousPath ? location.origin + previousPath : document.referrer || "",
      });
    }
  } catch {}
  try {
    if (config.gaId && typeof window.gtag === "function") {
      window.gtag("event", "page_view", {
        page_path: virtualPath,
        page_title: title,
        page_location: location.href,
      });
    } else if (!config.gaId && Array.isArray(window.dataLayer)) {
      window.dataLayer.push({
        event: "virtual_page_view",
        page_path: virtualPath,
        page_title: title,
        page_location: location.href,
      });
    }
  } catch {}
  if (config.debug) console.debug("[analytics] page_view", virtualPath, title);
  previousPath = virtualPath;
}

export function trackEvent(name, params = {}) {
  try {
    if (config.ymId && typeof window.ym === "function") {
      window.ym(config.ymId, "reachGoal", name, params);
    }
  } catch {}
  try {
    if (config.gaId && typeof window.gtag === "function") {
      window.gtag("event", name, params);
    } else if (!config.gaId && Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: name, ...params });
    }
  } catch {}
  if (config.debug) console.debug("[analytics] event", name, params);
}
