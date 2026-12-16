import { $, formatDate, icon, pluralPoints } from "./utils.js";
import { trackEvent } from "./analytics.js";

export const SIZE = Object.freeze({ width: 1080, height: 1350 });

const CHART_COLORS = [
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#ea580c",
  "#0891b2",
  "#16a34a",
  "#ca8a04",
  "#64748b",
  "#dc2626",
  "#4f46e5",
];

const FONT_STACK = 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';

let currentShare = null;

function chartHex(cssVar) {
  const match = /--chart-(\d+)/.exec(cssVar || "");
  return (match && CHART_COLORS[Number(match[1]) - 1]) || CHART_COLORS[0];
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

  if (test.kind === "matrix") {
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
      const filled = bar.max ? Math.round((bar.value / bar.max) * 8) : 0;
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

export function renderShareCanvas(data) {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE.width;
  canvas.height = SIZE.height;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, SIZE.width, SIZE.height);
  ctx.fillStyle = "#18181b";
  ctx.fillRect(0, 0, SIZE.width, 12);

  // Логотип и шапка карточки
  ctx.fillStyle = "#18181b";
  drawRoundRect(ctx, 72, 72, 60, 60, 16);
  ctx.fill();
  ctx.fillStyle = "#fafafa";
  ctx.font = `700 32px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("П", 102, 104);

  ctx.textAlign = "left";
  ctx.fillStyle = "#18181b";
  ctx.font = `600 30px ${FONT_STACK}`;
  ctx.fillText("Профориентация", 150, 104);

  ctx.textAlign = "right";
  ctx.fillStyle = "#71717a";
  ctx.font = `400 26px ${FONT_STACK}`;
  ctx.fillText(data.date || "", 1008, 104);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  let y = 238;
  ctx.fillStyle = "#71717a";
  ctx.font = `600 26px ${FONT_STACK}`;
  ctx.fillText(wrapLines(ctx, data.title.toUpperCase(), 936, 1)[0], 72, y);

  const boxY = y + 34;
  const boxW = 936;
  const pad = 48;
  const innerW = boxW - 2 * pad;

  let fontSize = 64;
  let leadLines;
  while (true) {
    ctx.font = `700 ${fontSize}px ${FONT_STACK}`;
    leadLines = wrapLines(ctx, data.lead, innerW, 3);
    const fits =
      leadLines.every((line) => ctx.measureText(line).width <= innerW) &&
      !leadLines[leadLines.length - 1].endsWith("…");
    if (fits || fontSize <= 36) break;
    fontSize -= 4;
  }

  const lineH = Math.round(fontSize * 1.2);
  const ascent = Math.round(fontSize * 0.88);
  const boxH =
    pad + 46 + leadLines.length * lineH + (data.badges.length ? 64 : 0) + pad - 6;

  ctx.fillStyle = "#f4f4f5";
  drawRoundRect(ctx, 72, boxY, boxW, boxH, 28);
  ctx.fill();

  let curY = boxY + pad;
  ctx.fillStyle = "#71717a";
  ctx.font = `600 24px ${FONT_STACK}`;
  ctx.fillText(data.eyebrow.toUpperCase(), 72 + pad, curY + 22);
  curY += 46;

  ctx.fillStyle = "#09090b";
  ctx.font = `700 ${fontSize}px ${FONT_STACK}`;
  leadLines.forEach((line, idx) => {
    ctx.fillText(line, 72 + pad, curY + ascent + idx * lineH);
  });
  curY += leadLines.length * lineH;

  if (data.badges.length) {
    let bx = 72 + pad;
    const by = curY + 8;
    data.badges.forEach((badge, idx) => {
      ctx.font = `600 26px ${FONT_STACK}`;
      const bw = ctx.measureText(badge).width + 40;
      ctx.fillStyle = idx === 0 ? "#18181b" : "#e4e4e7";
      drawRoundRect(ctx, bx, by, bw, 48, 24);
      ctx.fill();
      ctx.fillStyle = idx === 0 ? "#fafafa" : "#3f3f46";
      ctx.fillText(badge, bx + 20, by + 33);
      bx += bw + 12;
    });
  }

  y = boxY + boxH + 60;
  const maxY = 1200;

  if (data.bars.length) {
    let step = Math.min(92, (maxY - y) / data.bars.length);
    const compact = step < 76;
    step = Math.max(step, 56);
    const count = Math.min(data.bars.length, Math.floor((maxY - y) / step));
    for (let i = 0; i < count; i++) {
      const bar = data.bars[i];
      const rowY = y + i * step;
      const textY = rowY + (compact ? 24 : 30);
      const trackY = rowY + (compact ? 36 : 46);
      const trackH = compact ? 12 : 18;

      ctx.font = `500 ${compact ? 25 : 30}px ${FONT_STACK}`;
      ctx.fillStyle = "#18181b";
      ctx.textAlign = "left";
      ctx.fillText(wrapLines(ctx, bar.name, 756, 1)[0], 72, textY);

      ctx.textAlign = "right";
      ctx.fillStyle = "#71717a";
      ctx.font = `500 ${compact ? 24 : 28}px ${FONT_STACK}`;
      ctx.fillText(`${bar.value} / ${bar.max}`, 1008, textY);

      ctx.textAlign = "left";
      ctx.fillStyle = "#e4e4e7";
      drawRoundRect(ctx, 72, trackY, 936, trackH, trackH / 2);
      ctx.fill();

      const fillW = Math.max(bar.max ? (936 * bar.value) / bar.max : 0, 0);
      if (fillW > 0) {
        ctx.fillStyle = bar.color;
        drawRoundRect(ctx, 72, trackY, Math.max(fillW, trackH), trackH, trackH / 2);
        ctx.fill();
      }
    }
  }

  if (data.chips.length) {
    ctx.fillStyle = "#71717a";
    ctx.font = `600 24px ${FONT_STACK}`;
    ctx.fillText(data.chipsTitle.toUpperCase(), 72, y);
    let cx = 72;
    let cy = y + 28;
    const chipH = 56;
    const gap = 14;
    ctx.font = `500 28px ${FONT_STACK}`;
    for (let i = 0; i < data.chips.length; i++) {
      let label = data.chips[i];
      let cw = ctx.measureText(label).width + 44;
      if (cw > 936) {
        label = wrapLines(ctx, label, 892, 1)[0];
        cw = 936;
      }
      if (cx + cw > 1008) {
        cx = 72;
        cy += chipH + gap;
      }
      if (cy + chipH > maxY) {
        const more = `+ ещё ${data.chips.length - i}`;
        const mw = ctx.measureText(more).width + 44;
        if (cx + mw > 1008) {
          cx = 72;
          cy += chipH + gap;
        }
        if (cy + chipH <= maxY + 20) {
          ctx.fillStyle = "#18181b";
          drawRoundRect(ctx, cx, cy, mw, chipH, chipH / 2);
          ctx.fill();
          ctx.fillStyle = "#fafafa";
          ctx.fillText(more, cx + 22, cy + 38);
        }
        break;
      }
      ctx.fillStyle = "#f4f4f5";
      drawRoundRect(ctx, cx, cy, cw, chipH, chipH / 2);
      ctx.fill();
      ctx.strokeStyle = "#e4e4e7";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#18181b";
      ctx.fillText(label, cx + 22, cy + 38);
      cx += cw + gap;
    }
  }

  ctx.fillStyle = "#e4e4e7";
  ctx.fillRect(72, 1240, 936, 2);
  ctx.fillStyle = "#71717a";
  ctx.font = `400 26px ${FONT_STACK}`;
  const url = publicUrl();
  ctx.fillText(
    url ? url.replace(/^https?:\/\//, "") : "Профориентация · 19 методик",
    72,
    1290,
  );
  return canvas;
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
