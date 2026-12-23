import { $, clamp, formatDate, icon, pluralMethods, pluralPoints } from "./utils.js";
import { registry } from "./data/registry.js";
import { trackEvent } from "./analytics.js";

export const SIZE = Object.freeze({ width: 1080, height: 1350 });

const FONT_STACK = 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';

let currentShare = null;

// Цвет шкалы берём из токенов темы, чтобы картинка совпадала с интерфейсом
function chartHex(cssVar) {
  const match = /--chart-(\d+)/.exec(cssVar || "");
  return `var(--chart-${match ? match[1] : 1})`;
}

function publicUrl() {
  return /^https?:$/.test(location.protocol)
    ? location.origin + location.pathname
    : "";
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? current + " " + word : word;
    if (!current || ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1];
    while (last.length && ctx.measureText(last + "…").width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = last + "…";
  }
  return lines.length ? lines : [""];
}

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

export function buildShareData(test, computed, dateLabel = "") {
  const data = {
    title: test.title,
    date: dateLabel,
    eyebrow: "Главное",
    lead: (computed.lead && computed.lead.name) || "",
    badges: [],
    bars: [],
    chips: [],
    chipsTitle: "",
  };

  if (test.kind === "reflection") {
    data.eyebrow = "Рефлексия";
    const text = String(computed.text || "").replace(/\s+/g, " ").trim();
    data.lead = text ? text.slice(0, 260).trim() : "Рефлексивная заметка";
  } else if (test.kind === "workshop") {
    data.eyebrow = "Результат практики";
    const lists = [
      ["Освоенные темы", computed.all],
      ["Смежные навыки", computed.breadth],
      ["Пары навыков", (computed.combos || []).map((pair) => pair.join(" + "))],
    ];
    const found = lists.find(([, items]) => items && items.length);
    if (found) {
      data.chips = found[1].slice(0, 12);
      data.chipsTitle = found[0];
    }
  } else if (test.kind === "matrix") {
    data.eyebrow = "Мой выбор";
    data.chips = (computed.professions || []).slice();
    data.chipsTitle = "Подходящие профессии";
  } else if (test.kind === "tournament") {
    data.eyebrow = "Главный мотив";
    data.lead = computed.winner || data.lead;
    const picks = computed.picks || [];
    if (picks.length === 15) {
      data.chips = picks.slice(8, 12);
      data.chipsTitle = "В четвёрке лучших";
    }
  } else if (test.resultType === "temperament") {
    data.eyebrow = "Ориентировочный темперамент";
    data.badges.push(
      `Общительность ${computed.extroversion}/17`,
      `Стабильность ${computed.stability}/17`,
      `Проверка ${computed.validity}/6`,
    );
    data.bars = (computed.scales || []).map((s) => ({
      name: s.name,
      value: s.value,
      max: s.max,
      color: chartHex(s.color),
    }));
  } else {
    if (computed.lead && computed.lead.value != null) {
      data.badges.push(`${computed.lead.value} ${pluralPoints(computed.lead.value)}`);
      if (computed.lead.level) data.badges.push(computed.lead.level);
    }
    data.bars = (computed.scales || []).map((s) => ({
      name: s.name,
      value: s.value,
      max: s.max,
      color: chartHex(s.color),
    }));
  }
  return data;
}

export function formatShareText(data) {
  const lines = ["🧭 " + data.title, ""];
  lines.push(
    `${data.eyebrow}: ${data.lead}` +
      (data.badges.length ? ` — ${data.badges.join(", ")}` : ""),
  );
  if (data.bars.length) {
    lines.push("");
    data.bars.forEach((bar) => {
      const filled = bar.max ? clamp(Math.round((bar.value / bar.max) * 8), 0, 8) : 0;
      lines.push(
        `${"█".repeat(filled)}${"░".repeat(8 - filled)} ${bar.value}/${bar.max} ${bar.name}`,
      );
    });
  }
  if (data.chips.length) {
    lines.push("", `${data.chipsTitle}: ${data.chips.slice(0, 8).join(", ")}`);
  }
  const url = publicUrl();
  if (url) lines.push("", url);
  return lines.join("\n");
}

function tokenReader() {
  const probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText =
    "position:absolute;left:-9999px;top:0;width:0;height:0;pointer-events:none";
  document.body.appendChild(probe);
  return {
    // Возвращает итоговый цвет токена темы (color-mix тоже разрешается браузером)
    css(value, fallback) {
      probe.style.backgroundColor = "";
      probe.style.backgroundColor = value;
      const resolved = getComputedStyle(probe).backgroundColor;
      return resolved && resolved !== "rgba(0, 0, 0, 0)" ? resolved : fallback;
    },
    dispose() {
      probe.remove();
    },
  };
}

function layoutChips(ctx, chips, maxW, gap) {
  ctx.font = `500 22px ${FONT_STACK}`;
  const rows = [];
  let items = [];
  let used = 0;
  for (const raw of chips) {
    const label = wrapLines(ctx, raw, maxW - 36, 1)[0];
    const w = Math.min(ctx.measureText(label).width + 36, maxW);
    if (items.length && used + gap + w > maxW) {
      rows.push(items);
      items = [];
      used = 0;
    }
    used += (items.length ? gap : 0) + w;
    items.push({ label, w });
  }
  if (items.length) rows.push(items);
  return rows;
}

export function renderShareCanvas(data) {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE.width;
  canvas.height = SIZE.height;
  const ctx = canvas.getContext("2d");
  const tokens = tokenReader();

  try {
    const c = (name, fallback) => tokens.css(`var(${name})`, fallback);
    const C = {
      bg: c("--bg", "#ffffff"),
      fg: c("--fg", "#09090b"),
      mutedFg: c("--muted-fg", "#71717a"),
      border: c("--border", "#e4e4e7"),
      card: c("--card", "#ffffff"),
      frame: c("--card-frame-bg", "#f4f4f5"),
      surface: c("--card-surface", "#f8f8fa"),
      innerBorder: c("--card-inner-border", "#e4e4e7"),
      inset: c("--card-inset-bg", "#fbfbfc"),
      muted: c("--muted", "#f4f4f5"),
      primary: c("--primary", "#18181b"),
      primaryFg: c("--primary-fg", "#fafafa"),
    };

    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, SIZE.width, SIZE.height);

    // .card — внешняя рамка + внутренняя поверхность (.card::before)
    const M = 64;
    const PAD = 8;
    const cardW = SIZE.width - M * 2;
    const cardH = SIZE.height - M * 2;
    const innerX = M + PAD;
    const innerY = M + PAD;
    const innerW = cardW - PAD * 2;
    const innerH = cardH - PAD * 2;
    const CX = innerX + 40;
    const CR = innerX + innerW - 40;
    const contentW = CR - CX;
    const footerLineY = innerY + innerH - 74;
    const maxY = footerLineY - 28;
    const TOP = innerY + 36;

    ctx.fillStyle = C.frame;
    drawRoundRect(ctx, M, M, cardW, cardH, 24);
    ctx.fill();
    ctx.strokeStyle = C.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = C.surface;
    drawRoundRect(ctx, innerX, innerY, innerW, innerH, 18);
    ctx.fill();
    ctx.strokeStyle = C.innerBorder;
    ctx.stroke();

    // Контент: шапка, заголовок, .lead-box, .scale-row, .chips
    function drawContent(g) {
      g.textAlign = "left";
      g.textBaseline = "alphabetic";

      const logo = 56;
      let y = TOP;
      g.fillStyle = C.primary;
      drawRoundRect(g, CX, y, logo, logo, 16);
      g.fill();
      g.fillStyle = C.primaryFg;
      g.font = `700 28px ${FONT_STACK}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("П", CX + logo / 2, y + logo / 2 + 1);
      g.textBaseline = "alphabetic";
      g.textAlign = "left";

      g.fillStyle = C.fg;
      g.font = `600 26px ${FONT_STACK}`;
      g.fillText("Профориентация", CX + logo + 18, y + 37);

      if (data.date) {
        g.font = `500 20px ${FONT_STACK}`;
        const bw = g.measureText(data.date).width + 32;
        const bh = 40;
        g.fillStyle = C.muted;
        drawRoundRect(g, CR - bw, y + (logo - bh) / 2, bw, bh, bh / 2);
        g.fill();
        g.strokeStyle = C.border;
        g.lineWidth = 2;
        g.stroke();
        g.fillStyle = C.mutedFg;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(data.date, CR - bw / 2, y + logo / 2 + 1);
        g.textBaseline = "alphabetic";
        g.textAlign = "left";
      }

      y += logo + 30;
      g.fillStyle = C.fg;
      g.font = `700 34px ${FONT_STACK}`;
      const titleLines = wrapLines(g, data.title, contentW, 2);
      titleLines.forEach((line, i) => g.fillText(line, CX, y + 34 + i * 44));
      y += titleLines.length * 44 + 30;

      // .lead-box
      const pad = 28;
      const leadMaxW = contentW - pad * 2;
      let leadSize = 54;
      let leadLines;
      for (;;) {
        g.font = `700 ${leadSize}px ${FONT_STACK}`;
        leadLines = wrapLines(g, data.lead || "", leadMaxW, 3);
        const fits =
          leadLines.every((line) => g.measureText(line).width <= leadMaxW) &&
          !leadLines[leadLines.length - 1].endsWith("…");
        if (fits || leadSize <= 32) break;
        leadSize -= 4;
      }
      const leadLH = Math.round(leadSize * 1.15);
      const badgeH = 40;
      const boxH =
        pad + 26 + 10 + leadLines.length * leadLH + (data.badges.length ? 14 + badgeH : 0) + pad;

      g.fillStyle = C.inset;
      drawRoundRect(g, CX, y, contentW, boxH, 16);
      g.fill();
      g.strokeStyle = C.innerBorder;
      g.stroke();

      g.fillStyle = C.mutedFg;
      g.font = `600 20px ${FONT_STACK}`;
      g.fillText(data.eyebrow.toUpperCase(), CX + pad, y + pad + 22);

      let innerTop = y + pad + 32;
      g.fillStyle = C.fg;
      g.font = `700 ${leadSize}px ${FONT_STACK}`;
      leadLines.forEach((line, i) =>
        g.fillText(line, CX + pad, innerTop + Math.round(leadSize * 0.86) + i * leadLH),
      );
      innerTop += leadLines.length * leadLH;

      if (data.badges.length) {
        let bx = CX + pad;
        const by = innerTop + 14;
        data.badges.forEach((badge, i) => {
          g.font = `600 20px ${FONT_STACK}`;
          const bw = Math.min(g.measureText(badge).width + 32, leadMaxW);
          if (bx + bw > CX + contentW - pad) return;
          g.fillStyle = i === 0 ? C.primary : C.muted;
          drawRoundRect(g, bx, by, bw, badgeH, badgeH / 2);
          g.fill();
          if (i !== 0) {
            g.strokeStyle = C.border;
            g.stroke();
          }
          g.fillStyle = i === 0 ? C.primaryFg : C.mutedFg;
          g.textBaseline = "middle";
          g.fillText(badge, bx + 16, by + badgeH / 2 + 1);
          g.textBaseline = "alphabetic";
          bx += bw + 12;
        });
      }

      y += boxH + 36;

      // .chips
      const chipRows = data.chips.length ? layoutChips(g, data.chips, contentW, 12) : [];
      const chipsH = chipRows.length ? 30 + chipRows.length * 44 + (chipRows.length - 1) * 12 : 0;

      // .scale-row: название + значение + .bar
      if (data.bars.length) {
        g.fillStyle = C.fg;
        g.font = `600 22px ${FONT_STACK}`;
        g.fillText("Профиль", CX, y + 22);

        const top = y + 40;
        const avail = maxY - (chipsH ? chipsH + 34 : 0) - top;
        const step = Math.max(46, Math.min(78, Math.floor(avail / data.bars.length)));
        const count = Math.min(data.bars.length, Math.max(1, Math.floor(avail / step)));
        const compact = step < 60;

        for (let i = 0; i < count; i++) {
          const bar = data.bars[i];
          const rowY = top + i * step;
          const textY = rowY + (compact ? 22 : 26);

          g.textAlign = "left";
          g.fillStyle = C.fg;
          g.font = `500 ${compact ? 22 : 24}px ${FONT_STACK}`;
          g.fillText(wrapLines(g, bar.name, contentW - 150, 1)[0], CX, textY);

          g.textAlign = "right";
          g.fillStyle = C.mutedFg;
          g.font = `500 ${compact ? 20 : 22}px ${FONT_STACK}`;
          g.fillText(`${bar.value} / ${bar.max}`, CR, textY);
          g.textAlign = "left";

          const trackH = compact ? 10 : 12;
          const trackY = rowY + (compact ? 32 : 40);
          g.fillStyle = C.muted;
          drawRoundRect(g, CX, trackY, contentW, trackH, trackH / 2);
          g.fill();

          const fillW = bar.max ? clamp((contentW * bar.value) / bar.max, 0, contentW) : 0;
          if (fillW > 0) {
            g.fillStyle = tokens.css(bar.color, C.primary);
            drawRoundRect(g, CX, trackY, Math.max(fillW, trackH), trackH, trackH / 2);
            g.fill();
          }
        }
        y = top + count * step + 6;
      }

      if (chipRows.length) {
        y = Math.min(y, maxY - chipsH);
        g.fillStyle = C.mutedFg;
        g.font = `600 20px ${FONT_STACK}`;
        g.fillText(data.chipsTitle.toUpperCase(), CX, y + 20);
        let cy = y + 30;
        for (const row of chipRows) {
          let cx = CX;
          for (const item of row) {
            g.fillStyle = C.card;
            drawRoundRect(g, cx, cy, item.w, 44, 22);
            g.fill();
            g.strokeStyle = C.border;
            g.lineWidth = 2;
            g.stroke();
            g.fillStyle = C.fg;
            g.font = `500 22px ${FONT_STACK}`;
            g.textBaseline = "middle";
            g.fillText(item.label, cx + 18, cy + 23);
            g.textBaseline = "alphabetic";
            cx += item.w + 12;
          }
          cy += 56;
        }
        y += chipsH;
      }
      return y;
    }

    // Меряем высоту контента на черновике и центрируем его по вертикали
    const measure = renderShareCanvas.scratch || (renderShareCanvas.scratch = document.createElement("canvas"));
    measure.width = SIZE.width;
    measure.height = SIZE.height;
    const contentEnd = drawContent(measure.getContext("2d"));
    const offset = Math.max(0, Math.floor((maxY - contentEnd) / 2));
    ctx.save();
    ctx.translate(0, offset);
    drawContent(ctx);
    ctx.restore();

    // Подвал
    ctx.fillStyle = C.border;
    ctx.fillRect(CX, footerLineY, contentW, 2);
    ctx.fillStyle = C.mutedFg;
    ctx.font = `400 22px ${FONT_STACK}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    const url = publicUrl();
    ctx.fillText(
      url ? url.replace(/^https?:\/\//, "") : `Профориентация · ${pluralMethods(registry.length)}`,
      CX,
      footerLineY + 44,
    );
    return canvas;
  } finally {
    tokens.dispose();
  }
}

export function canvasToBlob(canvas) {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

export function downloadBlob(blob, filename) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function makeShareCard(draw) {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE.width;
  canvas.height = SIZE.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas недоступен");
  await draw(ctx, canvas);
  const blob = await canvasToBlob(canvas);
  if (!blob) throw new Error("Не удалось создать PNG");
  return blob;
}

export async function shareResult({ title, text, blob, filename = "result.png" }) {
  const file = new File([blob], filename, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] }) && navigator.share) {
    await navigator.share({ files: [file], title, text });
    return "shared";
  }
  downloadBlob(blob, filename);
  return "downloaded";
}

export async function openShareDialog(test, computed, record, notify) {
  const dlg = $("#share-dlg");
  const dateLabel = record ? formatDate(record.date) : "";
  const data = buildShareData(test, computed, dateLabel);
  const rendered = renderShareCanvas(data);
  const blob = await canvasToBlob(rendered);
  const file = blob
    ? new File([blob], `proforient-${test.id}.png`, { type: "image/png" })
    : null;
  const text = formatShareText(data);
  const canFile = Boolean(file && navigator.canShare && navigator.canShare({ files: [file] }));
  const canCopyImg = Boolean(
    blob && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write,
  );

  currentShare = { test, data, blob, file, text, canFile };

  const previewCanvas = $("#share-canvas");
  if (previewCanvas) {
    previewCanvas.width = rendered.width;
    previewCanvas.height = rendered.height;
    previewCanvas.getContext("2d").drawImage(rendered, 0, 0);
    previewCanvas.setAttribute("aria-label", text.replace(/\n+/g, ". "));
  }
  const sendBtn = $("#share-send");
  if (sendBtn) {
    sendBtn.innerHTML = canFile
      ? `${icon("share")} Отправить картинку`
      : `${icon("download")} Скачать картинку`;
  }
  const copyImgBtn = $("#share-copy-img");
  if (copyImgBtn) {
    copyImgBtn.hidden = !canCopyImg;
    copyImgBtn.innerHTML = `${icon("clipboard-list")} Скопировать картинку`;
  }
  const copyTextBtn = $("#share-copy-text");
  if (copyTextBtn) {
    copyTextBtn.innerHTML = `${icon("clipboard-list")} Скопировать текст`;
  }

  trackEvent("result_share", { test_id: test.id, method: "open_dialog" });

  if (dlg && typeof dlg.showModal === "function") {
    if (!dlg.open) dlg.showModal();
  } else {
    try {
      await navigator.clipboard.writeText(text);
      notify?.("Текст скопирован");
    } catch {
      notify?.("Не удалось поделиться");
    }
  }
}

export function closeShareDialog() {
  const dlg = $("#share-dlg");
  if (dlg && dlg.open) dlg.close();
}

export async function handleShareSend(notify) {
  if (!currentShare) return;
  const { test, blob, file, text, canFile } = currentShare;
  if (canFile) {
    try {
      await navigator.share({ files: [file], title: test.title, text });
      trackEvent("result_share", { test_id: test.id, method: "web_share" });
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }
  if (blob) {
    downloadBlob(blob, `proforient-${test.id}.png`);
    trackEvent("result_share", { test_id: test.id, method: "download_png" });
    notify?.("Картинка сохранена");
  }
}

export async function handleShareCopyImg(notify) {
  if (!currentShare || !currentShare.blob) return;
  try {
    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": currentShare.blob }),
    ]);
    trackEvent("result_share", { test_id: currentShare.test.id, method: "copy_image" });
    notify?.("Картинка скопирована");
  } catch {
    notify?.("Не удалось скопировать картинку");
  }
}

export async function handleShareCopyText(notify) {
  if (!currentShare) return;
  try {
    await navigator.clipboard.writeText(currentShare.text);
    trackEvent("result_share", { test_id: currentShare.test.id, method: "copy_text" });
    notify?.("Текст скопирован");
  } catch {
    notify?.("Не удалось скопировать текст");
  }
}
