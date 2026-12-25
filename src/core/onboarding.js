import { escapeHTML } from "../utils.js";

// Контекстные подсказки (онбординг по новинкам).
// Срабатывают ровно один раз, когда элемент новой фичи впервые появляется на экране.
export const SPOTLIGHTS = [
  {
    id: "nav-updates",
    routes: ["home"],
    selector: '[data-spotlight="nav-updates"]',
    badge: "Новое на сайте",
    title: "Раздел «Обновления»",
    text: "Здесь собраны короткие статьи обо всех новинках и инструментах сайта — с кнопками, чтобы сразу попробовать.",
    updateId: "profile-and-ai-manual",
    priority: 1,
  },
  {
    id: "nav-profile",
    routes: ["home"],
    selector: '[data-spotlight="nav-profile"]',
    badge: "Новинка",
    title: "Мой сводный профиль",
    text: "После 2–3 тестов здесь собирается единая картина: «Инструкция ко мне», детектор противоречий и промпт для ИИ.",
    updateId: "profile-and-ai-manual",
    priority: 2,
  },
  {
    id: "home-tracks",
    routes: ["home"],
    selector: '[data-spotlight="home-tracks"]',
    badge: "Новинка",
    title: "Готовые маршруты под вашу задачу",
    text: "Не знаете, с чего начать из 23 методик? Выберите сценарий — например, «Смена профессии» или «Почему я устаю».",
    updateId: "routes-navigator-and-workshops",
    priority: 3,
  },
  {
    id: "profile-ai",
    routes: ["profile"],
    selector: '[data-spotlight="profile-ai"]',
    badge: "Новинка",
    title: "Промпт для ИИ, PDF и сравнение",
    text: "Скопируйте готовый промпт для ChatGPT/Claude/Gemini в один клик, сохраните досье в PDF или сравните профиль с другом.",
    updateId: "profile-and-ai-manual",
    priority: 1,
  },
  {
    id: "matrix-navigator",
    routes: ["test"],
    selector: '[data-spotlight="matrix-navigator"]',
    badge: "Обновление",
    title: "Интерактивный навигатор профессий",
    text: "Переключитесь сюда, чтобы подобрать современные роли с помощью 4 слайдеров и сразу открыть вакансии на hh.ru и Хабр Карьере.",
    updateId: "routes-navigator-and-workshops",
    priority: 1,
  },
  {
    id: "ws-autofill",
    routes: ["test"],
    selector: '[data-spotlight="ws-autofill"]',
    badge: "Удобнее",
    title: "Автоподстановка из ваших тестов",
    text: "Нажмите, чтобы перенести сильные стороны и интересы из уже пройденных методик прямо в эту практику.",
    updateId: "routes-navigator-and-workshops",
    priority: 1,
  },
  {
    id: "history-diff",
    routes: ["history"],
    selector: '[data-spotlight="history-diff"]',
    badge: "Новинка",
    title: "Сравнение «Было → Стало»",
    text: "Вы проходили эту методику больше одного раза — нажмите, чтобы увидеть дельту изменений по каждой шкале.",
    updateId: "history-diff-ics-pwa",
    priority: 1,
  },
  {
    id: "sprint-ics",
    routes: ["result"],
    selector: '[data-spotlight="sprint-ics"]',
    badge: "Новинка",
    title: "План спринта прямо в календарь",
    text: "Скачайте .ics-файл, чтобы добавить все 7 шагов карьерного эксперимента в Google, Apple или Outlook календарь.",
    updateId: "history-diff-ics-pwa",
    priority: 1,
  },
];

let activeCleanup = null;

function isVisibleElement(el) {
  if (!el || !el.isConnected) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function findVisibleTarget(selector) {
  const nodes = [...document.querySelectorAll(selector)];
  return nodes.find(isVisibleElement) || null;
}

export function stopSpotlight() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  document.querySelectorAll(".is-spotlight-target").forEach((el) => {
    el.classList.remove("is-spotlight-target");
  });
  const existing = document.getElementById("feature-spotlight");
  if (existing) existing.remove();
}

export function getAllSpotlightIds() {
  return SPOTLIGHTS.map((s) => s.id);
}

export function getUnseenSpotlightsForRoute(routeName, seenFeatures = []) {
  const seen = new Set(Array.isArray(seenFeatures) ? seenFeatures : []);
  return SPOTLIGHTS.filter(
    (s) => s.routes.includes(routeName) && !seen.has(s.id),
  ).sort((a, b) => a.priority - b.priority);
}

export function mountSpotlight(route, state, handlers = {}) {
  stopSpotlight();
  if (typeof document === "undefined" || typeof window === "undefined") return;
  if (!route || !route.name) return;

  const candidates = getUnseenSpotlightsForRoute(route.name, state?.seenFeatures)
    .map((item) => ({ item, target: findVisibleTarget(item.selector) }))
    .filter((entry) => Boolean(entry.target));

  if (!candidates.length) return;

  let disposed = false;
  let currentIndex = 0;
  let observer = null;
  let rafId = null;
  let currentTarget = null;
  let onTargetClick = null;

  const clearObservers = () => {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (currentTarget && onTargetClick) {
      currentTarget.removeEventListener("click", onTargetClick, true);
    }
    if (currentTarget) {
      currentTarget.classList.remove("is-spotlight-target");
    }
    currentTarget = null;
    onTargetClick = null;
    window.removeEventListener("scroll", schedulePosition, true);
    window.removeEventListener("resize", schedulePosition);
    document.removeEventListener("keydown", onKeyDown);
  };

  const removePopover = () => {
    const node = document.getElementById("feature-spotlight");
    if (node) node.remove();
  };

  const positionPopover = () => {
    rafId = null;
    if (disposed || !currentTarget) return;
    const pop = document.getElementById("feature-spotlight");
    if (!pop) return;
    if (!isVisibleElement(currentTarget)) {
      pop.style.opacity = "0";
      pop.style.pointerEvents = "none";
      return;
    }
    pop.style.opacity = "";
    pop.style.pointerEvents = "";

    const rect = currentTarget.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // На узких экранах закрепляем карточку аккуратно снизу, чтобы не перекрывать контент
    if (vw <= 620) {
      pop.classList.add("is-docked");
      pop.classList.remove("is-above", "is-below");
      pop.style.top = "";
      pop.style.left = "";
      return;
    }
    pop.classList.remove("is-docked");

    const popRect = pop.getBoundingClientRect();
    const gap = 12;
    const margin = 12;

    const spaceBelow = vh - rect.bottom;
    const placeAbove = spaceBelow < popRect.height + gap + margin && rect.top > popRect.height + gap + margin;
    pop.classList.toggle("is-above", placeAbove);
    pop.classList.toggle("is-below", !placeAbove);

    const top = placeAbove
      ? Math.max(margin, rect.top - popRect.height - gap)
      : Math.min(vh - popRect.height - margin, rect.bottom + gap);

    const idealLeft = rect.left + rect.width / 2 - popRect.width / 2;
    const left = Math.max(margin, Math.min(vw - popRect.width - margin, idealLeft));

    pop.style.top = `${Math.round(top)}px`;
    pop.style.left = `${Math.round(left)}px`;

    const arrow = pop.querySelector(".spotlight-arrow");
    if (arrow) {
      const targetCenter = rect.left + rect.width / 2;
      const arrowX = Math.max(20, Math.min(popRect.width - 20, targetCenter - left));
      arrow.style.left = `${Math.round(arrowX)}px`;
    }
  };

  const schedulePosition = () => {
    if (rafId || disposed) return;
    rafId = requestAnimationFrame(positionPopover);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      const entry = candidates[currentIndex];
      if (entry && handlers.onSeen) handlers.onSeen(entry.item.id);
      stopSpotlight();
    }
  };

  const showEntry = (idx) => {
    if (disposed) return;
    clearObservers();
    removePopover();

    if (idx >= candidates.length) {
      activeCleanup = null;
      return;
    }

    currentIndex = idx;
    const { item, target } = candidates[idx];
    if (!isVisibleElement(target)) {
      showEntry(idx + 1);
      return;
    }

    const reveal = () => {
      if (disposed) return;
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      currentTarget = target;
      target.classList.add("is-spotlight-target");

      // Если пользователь сам нажал на выделенную фичу — считаем её освоенной
      onTargetClick = () => {
        if (handlers.onSeen) handlers.onSeen(item.id);
        stopSpotlight();
      };
      target.addEventListener("click", onTargetClick, true);

      const hasMore = idx + 1 < candidates.length;
      const stepLabel = candidates.length > 1 ? `${idx + 1} из ${candidates.length}` : "";

      const pop = document.createElement("aside");
      pop.id = "feature-spotlight";
      pop.className = "spotlight-popover";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-live", "polite");
      pop.setAttribute("aria-label", item.title);
      pop.innerHTML = `<span class="spotlight-arrow" aria-hidden="true"></span>
        <div class="spotlight-head">
          <span class="badge badge-new">${escapeHTML(item.badge)}</span>
          ${stepLabel ? `<span class="tiny muted mono">${stepLabel}</span>` : ""}
          <button type="button" class="spotlight-close" data-spotlight-action="dismiss-one" aria-label="Закрыть подсказку">×</button>
        </div>
        <div class="spotlight-title">${escapeHTML(item.title)}</div>
        <p class="spotlight-text">${escapeHTML(item.text)}</p>
        <div class="spotlight-foot">
          <button type="button" class="btn btn-primary btn-sm" data-spotlight-action="next">${hasMore ? "Далее →" : "Понятно"}</button>
          ${
            item.updateId
              ? `<button type="button" class="btn btn-ghost btn-sm" data-spotlight-action="read-update" data-update-id="${escapeHTML(item.updateId)}">Подробнее</button>`
              : ""
          }
          ${
            candidates.length > 1 || true
              ? `<button type="button" class="spotlight-skip" data-spotlight-action="dismiss-all">Скрыть подсказки</button>`
              : ""
          }
        </div>`;

      pop.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-spotlight-action]");
        if (!btn) return;
        const act = btn.dataset.spotlightAction;
        if (act === "next") {
          if (handlers.onSeen) handlers.onSeen(item.id);
          if (hasMore) {
            const nextTarget = candidates[idx + 1]?.target;
            if (nextTarget && typeof nextTarget.scrollIntoView === "function") {
              const r = nextTarget.getBoundingClientRect();
              if (r.top < 0 || r.bottom > window.innerHeight) {
                nextTarget.scrollIntoView({ behavior: "smooth", block: "center" });
              }
            }
            showEntry(idx + 1);
          } else {
            stopSpotlight();
          }
        } else if (act === "dismiss-one") {
          if (handlers.onSeen) handlers.onSeen(item.id);
          stopSpotlight();
        } else if (act === "dismiss-all") {
          if (handlers.onDismissAll) handlers.onDismissAll();
          stopSpotlight();
        } else if (act === "read-update") {
          if (handlers.onSeen) handlers.onSeen(item.id);
          stopSpotlight();
          if (handlers.onOpenUpdate) handlers.onOpenUpdate(btn.dataset.updateId);
        }
      });

      document.body.appendChild(pop);
      window.addEventListener("scroll", schedulePosition, true);
      window.addEventListener("resize", schedulePosition);
      document.addEventListener("keydown", onKeyDown);
      positionPopover();
    };

    const rect = target.getBoundingClientRect();
    const inViewport = rect.top < window.innerHeight - 40 && rect.bottom > 40;
    if (inViewport || typeof IntersectionObserver === "undefined") {
      // Небольшая пауза, чтобы завершилась анимация перехода страницы
      const t = setTimeout(reveal, 240);
      observer = { disconnect: () => clearTimeout(t) };
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            reveal();
          }
        },
        { threshold: 0.25 },
      );
      observer.observe(target);
    }
  };

  activeCleanup = () => {
    disposed = true;
    clearObservers();
    removePopover();
  };

  showEntry(0);
}
