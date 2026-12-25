import { trackPageView } from "./analytics.js";

function parseSegments(raw) {
  const cleaned = String(raw || "")
    .replace(/^#/, "")
    .replace(/^\/+|\/+$/g, "");
  if (!cleaned || cleaned === "index.html") return { name: "home" };
  const [name, rawId, rawExtra] = cleaned.split("/");
  const id = rawId ? decodeURIComponent(rawId) : "";
  const extra = rawExtra ? decodeURIComponent(rawExtra) : "";
  if (name === "history" || name === "settings" || name === "profile" || name === "team" || name === "about") {
    return { name };
  }
  if (name === "compare") {
    return { name: "compare", token: id || "" };
  }
  if (name === "updates") {
    return { name: "updates", id: /^[\w-]{1,80}$/.test(id || "") ? id : "" };
  }
  if (name === "category" && id) return { name: "category", id, cat: id };
  if (name === "test" && id) return { name: "test", id };
  if (name === "result" && id) {
    return {
      name: "result",
      id,
      rid: /^[\w-]{1,40}$/.test(extra || "") ? extra : null,
    };
  }
  return { name: "not-found" };
}

export function parseRoute(input) {
  if (input !== undefined) return parseSegments(input);
  if (typeof location === "undefined") return { name: "home" };
  if (location.hash && location.hash !== "#" && location.hash !== "#/") {
    return parseSegments(location.hash);
  }
  if (/^https?:$/.test(location.protocol)) {
    return parseSegments(location.pathname);
  }
  return { name: "home" };
}

export function routeToHash(route) {
  if (!route || typeof route === "string") {
    return route ? (route.startsWith("#") ? route : "#" + route) : "#/";
  }
  switch (route.name) {
    case "history":
      return "#/history";
    case "settings":
      return "#/settings";
    case "profile":
      return "#/profile";
    case "team":
      return "#/team";
    case "about":
      return "#/about";
    case "compare":
      return route.token ? `#/compare/${encodeURIComponent(route.token)}` : "#/compare";
    case "updates":
      return route.id ? `#/updates/${encodeURIComponent(route.id)}` : "#/updates";
    case "category":
      return `#/category/${encodeURIComponent(route.cat || route.id)}`;
    case "test":
      return `#/test/${encodeURIComponent(route.id)}`;
    case "result":
      return (
        `#/result/${encodeURIComponent(route.id)}` +
        (route.rid ? `/${encodeURIComponent(route.rid)}` : "")
      );
    default:
      return "#/";
  }
}

export function routeToPath(route) {
  if (!route || typeof route === "string") {
    return routeToPath(parseSegments(route));
  }
  switch (route.name) {
    case "history":
      return "/history/";
    case "settings":
      return "/settings/";
    case "profile":
      return "/profile/";
    case "team":
      return "/team/";
    case "about":
      return "/about/";
    case "compare":
      return route.token ? `/compare/${encodeURIComponent(route.token)}/` : "/compare/";
    case "updates":
      return route.id ? `/updates/${encodeURIComponent(route.id)}/` : "/updates/";
    case "category":
      return `/category/${encodeURIComponent(route.cat || route.id)}/`;
    case "test":
      return `/test/${encodeURIComponent(route.id)}/`;
    case "result":
      return (
        `/result/${encodeURIComponent(route.id)}/` +
        (route.rid ? `${encodeURIComponent(route.rid)}/` : "")
      );
    default:
      return "/";
  }
}

function useHistoryMode() {
  return (
    typeof location !== "undefined" &&
    typeof history !== "undefined" &&
    typeof history.pushState === "function" &&
    /^https?:$/.test(location.protocol)
  );
}

export function createRouter(onRoute) {
  let started = false;
  let pendingRoute = null;

  const dispatch = async (explicitRoute = null) => {
    const route = explicitRoute || parseRoute();
    await onRoute(route);
    const virtualPath = useHistoryMode()
      ? location.pathname || "/"
      : location.hash || "#/";
    trackPageView(virtualPath, document.title);
  };

  const onHashChange = () => {
    const route =
      pendingRoute && routeToHash(pendingRoute) === location.hash
        ? pendingRoute
        : parseRoute(location.hash);
    pendingRoute = null;
    if (useHistoryMode() && route.name !== "not-found") {
      try {
        history.replaceState(null, "", routeToPath(route));
      } catch {}
    }
    dispatch(route);
  };

  const onPopState = () => {
    pendingRoute = null;
    dispatch(parseRoute());
  };

  return {
    current: () => parseRoute(),
    navigate(target) {
      const routeObj = typeof target === "string" ? parseSegments(target) : target;
      if (useHistoryMode()) {
        const nextPath = routeToPath(routeObj);
        if (location.pathname !== nextPath || location.hash) {
          try {
            history.pushState(null, "", nextPath);
          } catch {}
        }
        dispatch(routeObj);
        return;
      }

      const nextHash = routeToHash(routeObj);
      const currentHash = location.hash || "#/";
      if (currentHash === nextHash || (nextHash === "#/" && currentHash === "#")) {
        dispatch(routeObj);
        return;
      }
      pendingRoute = routeObj;
      try {
        location.hash = nextHash;
      } catch {
        pendingRoute = null;
        dispatch(routeObj);
        return;
      }
      setTimeout(() => {
        if (pendingRoute) {
          const fallback = pendingRoute;
          pendingRoute = null;
          dispatch(fallback);
        }
      }, 60);
    },
    start() {
      if (started) return;
      started = true;
      window.addEventListener("hashchange", onHashChange);
      if (useHistoryMode()) {
        window.addEventListener("popstate", onPopState);
        if (location.hash && location.hash.startsWith("#/")) {
          const fromHash = parseSegments(location.hash);
          if (fromHash.name !== "not-found") {
            try {
              history.replaceState(null, "", routeToPath(fromHash));
            } catch {}
          }
        }
      }
      dispatch();
    },
    stop() {
      if (!started) return;
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onPopState);
      started = false;
    },
  };
}
