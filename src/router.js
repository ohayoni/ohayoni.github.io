import { trackPageView } from "./analytics.js";

export function parseRoute(hash = location.hash) {
  const cleaned = String(hash || "").replace(/^#\/?/, "");
  const [name, id, extra] = cleaned.split("/");
  if (!name) return { name: "home" };
  if (name === "history" || name === "settings") return { name };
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

export function routeToHash(route) {
  if (!route || typeof route === "string") {
    return route ? (route.startsWith("#") ? route : "#" + route) : "#/";
  }
  switch (route.name) {
    case "history":
      return "#/history";
    case "settings":
      return "#/settings";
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

export function createRouter(onRoute) {
  let started = false;
  let pendingRoute = null;

  const dispatch = async (explicitRoute = null) => {
    const route = explicitRoute || parseRoute(location.hash);
    await onRoute(route);
    trackPageView(location.hash || "#/", document.title);
  };

  const onHashChange = () => {
    const route =
      pendingRoute && routeToHash(pendingRoute) === location.hash
        ? pendingRoute
        : parseRoute(location.hash);
    pendingRoute = null;
    dispatch(route);
  };

  return {
    current: () => parseRoute(location.hash),
    navigate(target) {
      const nextHash = routeToHash(target);
      const currentHash = location.hash || "#/";
      const routeObj = typeof target === "string" ? parseRoute(nextHash) : target;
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
      dispatch();
    },
    stop() {
      if (!started) return;
      window.removeEventListener("hashchange", onHashChange);
      started = false;
    },
  };
}
