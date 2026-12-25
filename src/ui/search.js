import { categories, categoryOf } from "../data/categories.js";
import { registry } from "../data/registry.js";
import { updates } from "../data/updates.js";
import { escapeHTML, icon } from "../utils.js";

const norm = (value) => String(value ?? "").toLowerCase().replace(/ё/g, "е");

const entries = [
  ...categories.map((cat) => ({
    type: "category",
    id: cat.id,
    icon: cat.icon,
    title: cat.title,
    sub: cat.brief,
    group: "Категория",
    hay: norm(`${cat.title} ${cat.shortTitle} ${cat.brief}`),
  })),
  ...registry.map((item) => {
    const cat = categoryOf(item.id);
    const group = cat ? cat.shortTitle : "Методика";
    return {
      type: "test",
      id: item.id,
      icon: item.icon,
      title: item.title,
      sub: item.brief,
      group,
      hay: norm(`${item.title} ${item.brief} ${item.meta} ${group}`),
    };
  }),
  {
    type: "page",
    id: "updates",
    action: "open-updates",
    icon: "sparkles",
    title: "Обновления и новинки",
    sub: "Короткие статьи о новых методиках и возможностях сайта",
    group: "Раздел",
    hay: norm("обновления новинки changelog новости что нового статьи релиза"),
  },
  ...updates.map((u) => ({
    type: "update",
    id: u.id,
    icon: u.icon,
    title: u.title,
    sub: u.summary,
    group: "Обновление",
    hay: norm(`${u.title} ${u.summary} ${u.tag} ${u.highlights.join(" ")}`),
  })),
];

export function searchEntries(query, limit = 8) {
  const tokens = norm(query).split(/\s+/).filter(Boolean);
  return entries
    .map((entry) => {
      if (!tokens.length) return { entry, score: entry.type === "test" ? 1 : 0 };
      const title = norm(entry.title);
      let score = 0;
      for (const token of tokens) {
        // ponytail: грубая нормализация морфологии — срезаем последнюю букву у длинных
        // токенов («команда» → «команд»). Заменить на словарь/стеммер, если начнёт мазать.
        const stem = token.length > 4 ? token.slice(0, -1) : token;
        if (!entry.hay.includes(token) && !entry.hay.includes(stem)) return null;
        score += title.startsWith(stem) ? 3 : title.includes(stem) ? 2 : 1;
      }
      return { entry, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.entry);
}

const itemAttrs = (entry) => {
  if (entry.type === "test") {
    return `data-action="open-test" data-id="${escapeHTML(entry.id)}"`;
  }
  if (entry.type === "category") {
    return `data-action="open-category" data-cat="${escapeHTML(entry.id)}"`;
  }
  if (entry.type === "update") {
    return `data-action="open-update" data-update-id="${escapeHTML(entry.id)}"`;
  }
  return `data-action="${escapeHTML(entry.action || "home")}"`;
};

export function renderSearchResults(query) {
  const items = searchEntries(query);
  if (!items.length) {
    return '<li class="search-empty">Ничего не нашлось. Попробуйте «мышление», «стресс», «команда».</li>';
  }
  return items
    .map(
      (entry, i) => `<li><button type="button" class="search-item${i === 0 ? " is-active" : ""}" id="search-opt-${i}" role="option" aria-selected="${i === 0}" ${itemAttrs(entry)}>
        <span class="search-ico" aria-hidden="true">${icon(entry.icon)}</span>
        <span class="search-main">
          <span class="search-title">${escapeHTML(entry.title)}</span>
          <span class="search-sub">${escapeHTML(entry.sub)}</span>
        </span>
        <span class="search-group">${escapeHTML(entry.group)}</span>
      </button></li>`,
    )
    .join("");
}

const dlg = () => document.getElementById("search-dlg");
const input = () => document.getElementById("search-input");
const list = () => document.getElementById("search-results");

function setActive(index) {
  const options = [...(list()?.querySelectorAll(".search-item") || [])];
  if (!options.length) {
    input()?.removeAttribute("aria-activedescendant");
    return;
  }
  const next = ((index % options.length) + options.length) % options.length;
  options.forEach((el, i) => {
    el.classList.toggle("is-active", i === next);
    el.setAttribute("aria-selected", String(i === next));
  });
  input()?.setAttribute("aria-activedescendant", options[next].id);
  options[next].scrollIntoView({ block: "nearest" });
}

export function updateSearchResults(query) {
  const ul = list();
  if (!ul) return;
  ul.innerHTML = renderSearchResults(query);
  setActive(0);
}

export function moveSearchActive(delta) {
  const options = [...(list()?.querySelectorAll(".search-item") || [])];
  setActive(options.findIndex((el) => el.classList.contains("is-active")) + delta);
}

export function pickSearchActive() {
  list()?.querySelector(".search-item.is-active")?.click();
}

export const isSearchOpen = () => Boolean(dlg()?.open);

export function openSearch() {
  const dialog = dlg();
  if (!dialog || typeof dialog.showModal !== "function") return;
  if (!dialog.open) dialog.showModal();
  const field = input();
  if (field) {
    field.value = "";
    field.focus();
  }
  updateSearchResults("");
}

export function closeSearch() {
  const dialog = dlg();
  if (dialog && dialog.open) dialog.close();
}
