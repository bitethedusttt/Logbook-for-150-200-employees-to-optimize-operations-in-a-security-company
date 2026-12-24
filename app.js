(() => {
  const STORAGE_KEY = "pcs_rivne_v11";
  const SESSION_KEY = "pcs_rivne_sess_v11";
  const REMEMBER_KEY = "pcs_rivne_remember_v11";
  const API_STATE_URL = "/api/state";
  const API_DAILY_BASE_URL = "/api/base-export";
  const POLL_INTERVAL_MS = 2500;

  function mountEmblems() {
    const tpl = document.getElementById("po-emblem-tpl");
    const loginSlot = document.getElementById("login-emblem-slot");
    const headerSlot = document.getElementById("header-emblem-slot");
    if (tpl && loginSlot && !loginSlot.children.length) {
      const clone = tpl.content.cloneNode(true);
      const wrap = clone.querySelector(".po-emblem");
      if (wrap) wrap.classList.add("po-emblem-hero");
      loginSlot.appendChild(clone);
    }
    if (tpl && headerSlot && !headerSlot.children.length) {
      const clone = tpl.content.cloneNode(true);
      const wrap = clone.querySelector(".po-emblem");
      if (wrap) {
        wrap.classList.add("po-emblem-sm");
        const wm = wrap.querySelector(".po-wordmark");
        if (wm) wm.classList.add("po-wordmark-sm");
      }
      headerSlot.appendChild(clone);
    }
  }
  mountEmblems();

  function createRoundTableButton(isActive, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `round-table-btn ${isActive ? "active" : ""}`;
    btn.title = "Знеструмлення (3 год)";
    btn.setAttribute("aria-label", "Знеструмлення (3 год)");
    const iconTpl = document.getElementById("table-icon-tpl");
    if (iconTpl) btn.appendChild(iconTpl.content.cloneNode(true));
    btn.onclick = onClick;
    return btn;
  }

  // Облікові записи та паролі тепер зберігаються лише на сервері (data/users.json, хеші).

  const DEFAULT_OPERATORS = [
    "Оператор 1",
    "Оператор 2",
    "Оператор 3"
  ];

  const DEFAULT_ELECTRICIANS = [
    "Електрик 1",
    "Електрик 2",
    "Електрик 3"
  ];

  const DEFAULT_INSPECTORS = ["Інспектор 1"];

  const RESPONSE_GROUPS = [
    { code: "НР-21", region: "Рівне" },
    { code: "НР-22", region: "Рівне" },
    { code: "НР-23", region: "Рівне" },
    { code: "НР-24", region: "Рівне" },
    { code: "НР20-Здолбунів", region: "Здолбунів" },
    { code: "НР25-Костопіль", region: "Костопіль" },
    { code: "НР15-Березне", region: "Березне" },
    { code: "НР45-Сарни", region: "Сарни" },
    { code: "НР55-Вараш", region: "Вараш" },
    { code: "НР35-Дубно", region: "Дубно" },
    { code: "ГРПП-Гоща", region: "Гоща" },
    { code: "ГРПП-Корець", region: "Корець" },
    { code: "ГРПП-Млинів", region: "Млинів" },
    { code: "ГРПП-Демидівка", region: "Демидівка" },
    { code: "ГРПП-Радивилів", region: "Радивилів" },
    { code: "ГРПП-Рокитне", region: "Рокитне" },
    { code: "ГРПП-Зарічне", region: "Зарічне" },
    { code: "ГРПП-Дубровиця", region: "Дубровиця" },
    { code: "ГРПП-Володимирець", region: "Володимирець" },
    { code: "ГРПП-Острог", region: "Острог" }
  ];

  const ANALYSIS_REGIONS = [
    "Рівне",
    "Здолбунів",
    "Острог",
    "Костопіль",
    "Березне",
    "Гоща",
    "Корець",
    "Дубно",
    "Млинів",
    "Демидівка",
    "Радивилів",
    "Сарни",
    "Рокитне",
    "Зарічне",
    "Дубровиця",
    "Вараш",
    "Володимирець"
  ];

  const OUTAGE_SLOTS = [
    "00:00-03:00",
    "03:00-06:00",
    "06:00-09:00",
    "09:00-12:00",
    "12:00-15:00",
    "15:00-18:00",
    "18:00-21:00",
    "21:00-00:00"
  ];
  const OUTAGE_REGIONS = ["Рівне", "Сарни", "Дубно", "Вараш"];
  const OUTAGE_CATS = [
    { key: "critical", label: "критична" },
    { key: "cat1", label: "1" },
    { key: "cat2", label: "2" },
    { key: "cat3", label: "3" },
    { key: "atm", label: "банкомати" },
    { key: "warned", label: "попереджено замовників" }
  ];

  const DEFAULT_ALARM_TYPES = [
    { name: "реальна тривога", col: "D" },
    { name: "Демонстраційні", col: "D" },
    { name: "розібралися на місці", col: "D" },
    { name: "Знеструмлення об'єкту", col: "E" },
    { name: "Втрата зв'язку", col: "E" },
    { name: "З вини замовника", col: "F" },
    { name: "З технічних причин", col: "G" },
    { name: "Спрацювань складових комплексу тривожної сигналізації (хибні)", col: "G" },
    { name: "Затримано особу", col: "I" },
    { name: "Усічені тринування", col: "J" },
    { name: "Спрацювання на пошкоджені об’єкти внаслідок агресії з боку рф", col: "K" }
  ];

  const DEFAULT_TRIGGER_REASONS = [
    "ГО повідомлено",
    "ГО на об'єкті",
    "Переключено з дозволу ГО",
    "Зона (спрацювання)",
    "КТС розібрались на місці",
    "КТС випадко",
    "Учбова",
    "Відсутнє живлення",
    "Пропав зв'язок",
    "Невдале закриття",
    "Причина не встановлена",
    "Затримано порушника",
    "Тварини",
    "Відкрили не зняли",
    "Демонстраційний виїзд",
    "слідчі дії ДБР",
    "х.о не відповідає",
    "Відбій",
    "світло"
  ];

  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const prevISO = (isoDate) => {
    const m = String(isoDate || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return isoDate || todayISO();
    const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) - 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  };
  const parseHM = (v) => {
    const m = String(v || "").trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = Number(m[1]), min = Number(m[2]);
    if (h < 0 || h > 23 || min < 0 || min > 59) return null;
    return h * 60 + min;
  };
  const isInShiftWindow = (alarm, targetDate, boundaryHour) => {
    const aDate = String((alarm && alarm.date) || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(aDate) || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate || "")) return false;
    const mins = parseHM((alarm && (alarm.transmitTime || alarm.time)) || "");
    if (mins === null) return aDate === targetDate;
    const pDate = prevISO(targetDate);
    const bound = boundaryHour * 60;
    if (aDate === pDate && mins >= bound) return true;
    if (aDate === targetDate && mins < bound) return true;
    return false;
  };
  const nowHM = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };
  function current3hSlot() {
    const d = new Date();
    const idx = Math.floor(d.getHours() / 3);
    return OUTAGE_SLOTS[idx] || "00:00-03:00";
  }
  function normalizeSlotCode(slotStr) {
    const s = String(slotStr || "").trim();
    if (OUTAGE_SLOTS.includes(s)) return s;
    const legacyMap = {
      "00:00": "00:00-03:00",
      "03:00": "03:00-06:00",
      "06:00": "06:00-09:00",
      "09:00": "09:00-12:00",
      "12:00": "12:00-15:00",
      "15:00": "15:00-18:00",
      "18:00": "18:00-21:00",
      "21:00": "21:00-00:00"
    };
    return legacyMap[s] || "00:00-03:00";
  }
  function isoToFolderMDY(isoDate) {
    const raw = String(isoDate || todayISO()).trim();
    const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return raw;
    return `${m[2]}.${m[3]}.${m[1]}`;
  }
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const norm = (s) => String(s || "").replace(/[’ʻʼ`´]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
  const normNum = (s) => {
    const clean = String(s ?? "").replace(/[\s\u00A0]+/g, "").trim().toLowerCase();
    if (!clean) return "";
    if (/^0+$/.test(clean)) return "0";
    return clean.replace(/^0+(?=\d)/, "");
  };

  function cleanStr(v) {
    return String(v ?? "").trim();
  }

  function isSameVal(a, b) {
    const sa = norm(a);
    const sb = norm(b);
    return !!(sa && sb && sa === sb);
  }

  function resolveDeviceAndHub(obj) {
    if (!obj || typeof obj !== "object") {
      return { device: "", serial: "", hubId: "", hubModel: "" };
    }
    const rawDevice = cleanStr(obj.device || obj["Модель приладу"] || "");
    const rawSerial = cleanStr(
      obj.serial || obj.serialNumber || obj.serial_number || obj.sn || obj.hubId || obj.hub_id || obj["Серійний номер"] || ""
    );
    const rawHubModel = cleanStr(obj.hubModel || obj.hub_model || "");
    const serial = isSameVal(rawSerial, rawDevice) ? "" : rawSerial;
    return {
      device: rawDevice || rawHubModel,
      serial,
      hubId: serial,
      hubModel: rawHubModel
    };
  }

  function emptyCategoryRow() {
    const row = {};
    OUTAGE_CATS.forEach((c) => { row[c.key] = 0; });
    return row;
  }
  function emptyBlockData() {
    const blk = {};
    OUTAGE_REGIONS.forEach((r) => { blk[r] = emptyCategoryRow(); });
    return blk;
  }
  function cloneBlockData(src) {
    const dst = emptyBlockData();
    OUTAGE_REGIONS.forEach((r) => {
      OUTAGE_CATS.forEach((c) => {
        dst[r][c.key] = Number((src && src[r] && src[r][c.key]) || 0) || 0;
      });
    });
    return dst;
  }
  function getOutageSlotRecord(dateStr, slotStr) {
    const normSlot = normalizeSlotCode(slotStr);
    const list = Array.isArray(memState.outageReports3h) ? memState.outageReports3h : [];
    const found = list.find((item) => item.date === dateStr && normalizeSlotCode(item.slot) === normSlot);
    return {
      date: dateStr,
      slot: normSlot,
      op: (found && found.op) || (memState.operators[0] || ""),
      updatedAt: (found && found.updatedAt) || "",
      deenergized: cloneBlockData(found && found.deenergized),
      noComms: cloneBlockData(found && found.noComms)
    };
  }
  function blocksEqual(a, b) {
    const x = cloneBlockData(a), y = cloneBlockData(b);
    return OUTAGE_REGIONS.every((r) => OUTAGE_CATS.every((c) => x[r][c.key] === y[r][c.key]));
  }
  function outageStamp(rec) {
    return [Number(rec && rec.updatedAtMs) || 0, String((rec && rec.updatedAt) || "")];
  }
  function outageStampGte(a, b) {
    const x = outageStamp(a), y = outageStamp(b);
    if (x[0] !== y[0]) return x[0] > y[0];
    return x[1] >= y[1];
  }
  function mergeOutageLists(first, second) {
    const map = new Map();
    [first, second].forEach((list) => {
      (Array.isArray(list) ? list : []).forEach((rec) => {
        if (!rec || !rec.date) return;
        const key = `${rec.date}|${normalizeSlotCode(rec.slot)}`;
        const cur = map.get(key);
        if (!cur || outageStampGte(rec, cur)) map.set(key, { ...rec, slot: normalizeSlotCode(rec.slot) });
      });
    });
    return Array.from(map.values());
  }
  function outageSig(list) {
    return (Array.isArray(list) ? list : [])
      .map((x) => `${x.date}:${normalizeSlotCode(x.slot)}:${Number(x.updatedAtMs) || 0}:${x.updatedAt || ""}`)
      .sort().join("|");
  }

  function saveOutageSlotRecord(dateStr, slotStr, deBlk, ncBlk, opLabel = "") {
    const normSlot = normalizeSlotCode(slotStr);
    const list = Array.isArray(memState.outageReports3h) ? memState.outageReports3h : [];
    const existingIdx = list.findIndex((x) => x.date === dateStr && normalizeSlotCode(x.slot) === normSlot);
    const prevRec = existingIdx >= 0 ? list[existingIdx] : null;
    if (blocksEqual(prevRec && prevRec.deenergized, deBlk) && blocksEqual(prevRec && prevRec.noComms, ncBlk)) return;
    const payload = {
      id: existingIdx >= 0 ? list[existingIdx].id : ("o3_" + Date.now() + "_" + normSlot),
      date: dateStr,
      slot: normSlot,
      op: opLabel || (existingIdx >= 0 && list[existingIdx].op) || (session && session.label) || (memState.operators[0] || ""),
      updatedAt: `${todayISO()} ${nowHM()}`,
      updatedAtMs: Date.now(),
      deenergized: cloneBlockData(deBlk),
      noComms: cloneBlockData(ncBlk)
    };
    if (existingIdx >= 0) list[existingIdx] = payload;
    else list.push(payload);
    memState.outageReports3h = list;
    saveState(dateStr);
  }
  function hasSlotData(rec) {
    if (!rec) return false;
    for (const blk of [rec.deenergized, rec.noComms]) {
      for (const r of OUTAGE_REGIONS) {
        for (const c of OUTAGE_CATS) {
          if ((Number(blk && blk[r] && blk[r][c.key]) || 0) > 0) return true;
        }
      }
    }
    return false;
  }
  function sumRegionRow(regObj) {
    return OUTAGE_CATS.reduce((s, c) => s + (Number(regObj && regObj[c.key]) || 0), 0);
  }

  function buildDayFormattedExcelHtml(targetDate) {
    const dStr = targetDate || todayISO();
    const colLetters = ["C", "D", "E", "F", "G", "H"];

    const buildExcelBlockHtml = (titleLabel, blkData, startRowIndex) => {
      const catTot = {};
      OUTAGE_CATS.forEach((c) => { catTot[c.key] = 0; });
      OUTAGE_REGIONS.forEach((reg) => {
        const rObj = (blkData && blkData[reg]) || emptyCategoryRow();
        OUTAGE_CATS.forEach((c) => { catTot[c.key] += Number(rObj[c.key]) || 0; });
      });

      const firstRegRow = startRowIndex + 2;
      const lastRegRow = firstRegRow + OUTAGE_REGIONS.length - 1;
      const totalRowNum = lastRegRow + 1;

      const regRowsHtml = OUTAGE_REGIONS.map((reg, idx) => {
        const rNum = firstRegRow + idx;
        const rObj = (blkData && blkData[reg]) || emptyCategoryRow();
        const vals = OUTAGE_CATS.map((c) => Number(rObj[c.key]) || 0);
        return `
          <tr>
            <td style="border:1px solid #8faadc;padding:5px 8px;text-align:left;font-weight:600;background:#ffffff;">${esc(reg)}</td>
            <td style="border:1px solid #8faadc;padding:5px 8px;text-align:center;font-weight:700;background:#ffff00;" x:fmla="=SUM(C${rNum}:H${rNum})">${vals.reduce((a, b) => a + b, 0)}</td>
            ${vals.map((v) => `<td style="border:1px solid #8faadc;padding:5px 8px;text-align:center;background:#ffffff;">${v}</td>`).join("")}
          </tr>
        `;
      }).join("");

      const totalRowHtml = `
        <tr>
          <td style="border:1px solid #8faadc;padding:6px 8px;text-align:left;font-weight:700;background:#ffff00;">Всього</td>
          <td style="border:1px solid #8faadc;padding:6px 8px;text-align:center;font-weight:700;background:#ffff00;" x:fmla="=SUM(B${firstRegRow}:B${lastRegRow})">${OUTAGE_CATS.reduce((s, c) => s + catTot[c.key], 0)}</td>
          ${OUTAGE_CATS.map((c, idx) => {
            const colL = colLetters[idx];
            return `<td style="border:1px solid #8faadc;padding:6px 8px;text-align:center;font-weight:700;background:#ffff00;" x:fmla="=SUM(${colL}${firstRegRow}:${colL}${lastRegRow})">${catTot[c.key]}</td>`;
          }).join("")}
        </tr>
      `;

      return [`
        <tr>
          <td colspan="8" style="border:1px solid #76933c;padding:6px 8px;font-weight:700;background:#98fb98;color:#0f172a;">${esc(titleLabel)}</td>
        </tr>
        <tr>
          <th style="border:1px solid #8faadc;padding:6px 8px;text-align:left;font-weight:700;background:#d9e1f2;color:#0f172a;">${esc(titleLabel.replace(" всього", " по категоріях"))}</th>
          <th style="border:1px solid #8faadc;padding:6px 8px;text-align:center;font-weight:700;background:#ffff00;color:#0f172a;">Всього</th>
          ${OUTAGE_CATS.map((c) => `<th style="border:1px solid #8faadc;padding:6px 8px;text-align:center;font-weight:700;background:#d9e1f2;color:#0f172a;">${esc(c.label)}</th>`).join("")}
        </tr>
        ${regRowsHtml}
        ${totalRowHtml}
      `, totalRowNum + 1];
    };

    let curRow = 1;
    const sectionsHtml = OUTAGE_SLOTS.map((sl) => {
      const rec = getOutageSlotRecord(dStr, sl);
      const headerHtml = `
        <tr>
          <td colspan="8" style="border:1px solid #008b8b;padding:7px 8px;font-weight:700;font-size:13pt;background:#00ced1;color:#0f172a;">Звіт за ${esc(dStr)} (${esc(sl)})</td>
        </tr>
      `;
      const deResult = buildExcelBlockHtml("Знеструмлено всього", rec.deenergized, curRow + 1);
      const ncStart = deResult[1];
      const ncResult = buildExcelBlockHtml("Без зв'язку всього", rec.noComms, ncStart);
      const spacerHtml = `<tr><td colspan="8" style="height:10px;border:none;"></td></tr>`;
      curRow = ncResult[1] + 1;
      return headerHtml + deResult[0] + ncResult[0] + spacerHtml;
    }).join("");

    return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
    table { border-collapse: collapse; }
  </style>
</head>
<body>
  <table>
    <colgroup>
      <col width="220" />
      <col width="85" />
      <col width="95" />
      <col width="75" />
      <col width="75" />
      <col width="75" />
      <col width="110" />
      <col width="185" />
    </colgroup>
    <tbody>
      ${sectionsHtml}
    </tbody>
  </table>
</body>
</html>`;
  }

  function buildAnalysisExcelHtml(targetDate, rowsSpec, matrix) {
    const dStr = targetDate || todayISO();
    const pDate = prevISO(dStr);
    const bodyRows = rowsSpec.map((row) => {
      const vals = ANALYSIS_REGIONS.map((reg) => (matrix[row.key] && matrix[row.key][reg]) || 0);
      const tot = vals.reduce((a, b) => a + b, 0);
      const isSec = row.cls === "sec-row";
      const bg = isSec ? "#e2e8f0" : "#ffffff";
      const fw = isSec ? "700" : "400";
      return `
        <tr>
          <td style="border:1px solid #94a3b8;padding:5px 8px;text-align:left;font-weight:${fw};background:${bg};color:#0f172a;">${esc(row.label)}</td>
          ${vals.map((v) => `<td style="border:1px solid #94a3b8;padding:5px 8px;text-align:center;font-weight:${fw};background:${bg};color:#0f172a;">${v}</td>`).join("")}
          <td style="border:1px solid #94a3b8;padding:5px 8px;text-align:center;font-weight:700;background:#fef9c3;color:#0f172a;">${tot}</td>
        </tr>
      `;
    }).join("");

    return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8" /><style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;}table{border-collapse:collapse;}</style></head>
<body>
  <table>
    <thead>
      <tr>
        <th colspan="${ANALYSIS_REGIONS.length + 2}" style="border:1px solid #94a3b8;padding:7px 8px;text-align:left;background:#dbeafe;color:#0f172a;font-size:12pt;">Оперативний аналіз спрацювань засобів ОПС за ${esc(dStr)} (${esc(pDate)} 23:00 — ${esc(dStr)} 23:00)</th>
      </tr>
      <tr>
        <th style="border:1px solid #94a3b8;padding:6px 8px;background:#cbd5e1;color:#0f172a;text-align:left;">Причина спрацювань</th>
        ${ANALYSIS_REGIONS.map((r) => `<th style="border:1px solid #94a3b8;padding:6px 8px;background:#cbd5e1;color:#0f172a;text-align:center;">${esc(r)}</th>`).join("")}
        <th style="border:1px solid #94a3b8;padding:6px 8px;background:#fef9c3;color:#0f172a;text-align:center;">По області</th>
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
  </table>
</body>
</html>`;
  }

  function buildResponseTimeExcelHtml(targetDate, rt) {
    const dStr = targetDate || todayISO();
    const pDate = prevISO(dStr);
    return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8" /><style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;}table{border-collapse:collapse;}</style></head>
<body>
  <table>
    <thead>
      <tr>
        <th colspan="6" style="border:1px solid #94a3b8;padding:7px 8px;text-align:left;background:#dbeafe;color:#0f172a;font-size:12pt;">Час реагування нарядів за ${esc(dStr)} (хв) — період ${esc(pDate)} 08:00 — ${esc(dStr)} 08:00</th>
      </tr>
      <tr>
        <th style="border:1px solid #94a3b8;padding:6px 10px;background:#fef9c3;color:#0f172a;text-align:center;">Всі</th>
        <th style="border:1px solid #94a3b8;padding:6px 10px;background:#cbd5e1;color:#0f172a;text-align:center;">0-3</th>
        <th style="border:1px solid #94a3b8;padding:6px 10px;background:#cbd5e1;color:#0f172a;text-align:center;">3-6</th>
        <th style="border:1px solid #94a3b8;padding:6px 10px;background:#cbd5e1;color:#0f172a;text-align:center;">6-9</th>
        <th style="border:1px solid #94a3b8;padding:6px 10px;background:#cbd5e1;color:#0f172a;text-align:center;">9-15</th>
        <th style="border:1px solid #94a3b8;padding:6px 10px;background:#cbd5e1;color:#0f172a;text-align:center;">&gt;15</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="border:1px solid #94a3b8;padding:6px 10px;background:#fef9c3;color:#0f172a;text-align:center;font-weight:700;">${rt.all}</td>
        <td style="border:1px solid #94a3b8;padding:6px 10px;background:#ffffff;color:#0f172a;text-align:center;font-weight:700;">${rt.b0_3}</td>
        <td style="border:1px solid #94a3b8;padding:6px 10px;background:#ffffff;color:#0f172a;text-align:center;font-weight:700;">${rt.b3_6}</td>
        <td style="border:1px solid #94a3b8;padding:6px 10px;background:#ffffff;color:#0f172a;text-align:center;font-weight:700;">${rt.b6_9}</td>
        <td style="border:1px solid #94a3b8;padding:6px 10px;background:#ffffff;color:#0f172a;text-align:center;font-weight:700;">${rt.b9_15}</td>
        <td style="border:1px solid #94a3b8;padding:6px 10px;background:#ffffff;color:#0f172a;text-align:center;font-weight:700;">${rt.bOver15}</td>
      </tr>
    </tbody>
  </table>
</body>
</html>`;
  }

  async function syncDutyTableToBase(targetDate, extraPayload = {}) {
    const dStr = targetDate || todayISO();
    const folderName = isoToFolderMDY(dStr);
    const dailyPack = buildDailyTablesCsv(dStr);
    if (window.location.protocol !== "file:") {
      try {
        await fetch(API_DAILY_BASE_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date: dStr,
            folderName,
            alarmsCsv: dailyPack.alarmsCsv,
            callsCsv: dailyPack.callsCsv,
            ...extraPayload
          })
        });
      } catch (_) {}
    }
  }

  async function downloadDutyAnalysisTable(targetDate, rowsSpec, matrix) {
    const dStr = targetDate || todayISO();
    const htmlContent = buildAnalysisExcelHtml(dStr, rowsSpec, matrix);
    await syncDutyTableToBase(dStr, { analysisXls: htmlContent });
    triggerSingleFileDownload(`analiz_naryadiv-${dStr}.xls`, htmlContent, "application/vnd.ms-excel;charset=utf-8;");
  }

  async function downloadDutyResponseTimeTable(targetDate, rt) {
    const dStr = targetDate || todayISO();
    const htmlContent = buildResponseTimeExcelHtml(dStr, rt);
    await syncDutyTableToBase(dStr, { responseTimeXls: htmlContent });
    triggerSingleFileDownload(`chas_reaguvannya-${dStr}.xls`, htmlContent, "application/vnd.ms-excel;charset=utf-8;");
  }

  async function downloadDayOutageReport(targetDate) {
    const dStr = targetDate || todayISO();
    const folderName = isoToFolderMDY(dStr);
    const excelHtml = buildDayFormattedExcelHtml(dStr);
    const dailyPack = buildDailyTablesCsv(dStr);

    if (window.location.protocol !== "file:") {
      try {
        const resp = await fetch(API_DAILY_BASE_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date: dStr,
            folderName,
            outage3hXls: excelHtml,
            outageReports3h: (memState.outageReports3h || []).filter((x) => x.date === dStr),
            alarmsCsv: dailyPack.alarmsCsv,
            callsCsv: dailyPack.callsCsv
          })
        });
        if (resp.ok) {
          triggerSingleFileDownload(`znestrumlennya-${dStr}.xls`, excelHtml, "application/vnd.ms-excel;charset=utf-8;");
          return;
        }
      } catch (_) {}
    }
    triggerSingleFileDownload(`znestrumlennya-${dStr}.xls`, excelHtml, "application/vnd.ms-excel;charset=utf-8;");
  }

  function isApartmentText(text) {
    const raw = String(text || "").toLowerCase();
    if (!raw.trim()) return false;
    return /(?:^|[\s,.;:()/"'«»№-])(?:квартира|квартири|кв\.?|кв)(?=$|[\s,.;:()/"'«»№\d-])/i.test(raw);
  }

  function resolveRegionForAlarm(alarm) {
    const grpCode = String(alarm.responseGroup || "").trim();
    if (grpCode) {
      const direct = RESPONSE_GROUPS.find((g) => norm(g.code) === norm(grpCode));
      if (direct) return direct.region;
    }
    const hay = norm(`${alarm.responseGroup || ""} ${alarm.accepted || ""} ${alarm.note || ""} ${alarm.address || ""}`);
    for (const g of RESPONSE_GROUPS) {
      if (hay.includes(norm(g.code))) return g.region;
    }
    for (const reg of ANALYSIS_REGIONS) {
      if (hay.includes(norm(reg))) return reg;
    }
    return "Рівне";
  }

  function calcResponseMinutes(transmitStr, arrivalStr) {
    const t1 = parseHM(transmitStr);
    const t2 = parseHM(arrivalStr);
    if (t1 === null || t2 === null) return null;
    let diff = t2 - t1;
    if (diff < 0) diff += 24 * 60;
    if (diff > 180) return null;
    return diff;
  }

  function computeResponseTimeTable(targetDate) {
    const shiftAlarms = memState.alarms.filter((a) => isInShiftWindow(a, targetDate, 8));
    const buckets = { all: 0, b0_3: 0, b3_6: 0, b6_9: 0, b9_15: 0, bOver15: 0 };
    shiftAlarms.forEach((a) => {
      const mins = calcResponseMinutes(a.transmitTime || a.time, a.arrivalTime);
      if (mins === null) return;
      buckets.all++;
      if (mins <= 3) buckets.b0_3++;
      else if (mins <= 6) buckets.b3_6++;
      else if (mins <= 9) buckets.b6_9++;
      else if (mins <= 15) buckets.b9_15++;
      else buckets.bOver15++;
    });
    return buckets;
  }

  function normalizeCoordPair(rawLat, rawLon) {
    const cleanOne = (v) => {
      const s = String(v ?? "").trim().replace(/,/g, ".");
      const m = s.match(/^-?\d{1,3}(?:\.\d+)?$/);
      return m ? m[0] : "";
    };
    let a = cleanOne(rawLat);
    let b = cleanOne(rawLon);
    if (a && !b && String(rawLat).includes(",")) {
      const parts = String(rawLat).split(",").map((x) => cleanOne(x)).filter(Boolean);
      if (parts.length >= 2) { a = parts[0]; b = parts[1]; }
    }
    return (a && b) ? `${a}, ${b}` : (a || b || "");
  }

  function buildGoogleMapsUrl(coordsStr) {
    const q = encodeURIComponent(String(coordsStr || "").trim());
    return `https://www.google.com/maps/search/?api=1&query=${q}`;
  }

  function formatContactsWithPhones(contacts, phones) {
    const cList = Array.isArray(contacts) ? contacts.map((x) => String(x || "").trim()).filter(Boolean) : [];
    const pList = Array.isArray(phones) ? phones.map((x) => String(x || "").trim()).filter(Boolean) : [];
    if (!cList.length && !pList.length) return "—";
    const maxLen = Math.max(cList.length, pList.length);
    const lines = [];
    for (let i = 0; i < maxLen; i++) {
      const person = cList[i] || "";
      const phone = pList[i] || "";
      if (person && phone) {
        const alreadyHasPhone = norm(person).includes(norm(phone));
        lines.push(alreadyHasPhone ? person : `${person} — ${phone}`);
      } else if (person) {
        lines.push(person);
      } else if (phone) {
        lines.push(phone);
      }
    }
    return lines.join("\n") || "—";
  }

  const defaultState = () => ({
    updatedAtMs: 0,
    theme: "light-blue",
    autoExportOnChange: false,
    operators: [...DEFAULT_OPERATORS],
    electricians: [...DEFAULT_ELECTRICIANS],
    inspectors: [...DEFAULT_INSPECTORS],
    objectsCatalog: [],
    alarmTypes: DEFAULT_ALARM_TYPES.map((x) => ({ ...x })),
    triggerReasons: [...DEFAULT_TRIGGER_REASONS],
    alarms: [],
    calls: [],
    akbCalls: [],
    deleted: [],
    outageReports3h: []
  });

  let memState = defaultState();
  let memSession = null;
  window.memState = memState;

  function resolveElectricianNameForAccount(accOrUser, stateObj = memState) {
    const list = Array.isArray(stateObj.electricians) ? stateObj.electricians : DEFAULT_ELECTRICIANS;
    const rawName = typeof accOrUser === "string"
      ? accOrUser
      : (accOrUser && (accOrUser.electricianName || accOrUser.label || accOrUser.u)) || "";
    const matched = list.find((e) => norm(e) === norm(rawName));
    if (matched) return matched;
    if (typeof accOrUser === "object" && accOrUser && accOrUser.u) {
      const byLogin = list.find((e) => norm(e) === norm(accOrUser.u));
      if (byLogin) return byLogin;
    }
    return String(rawName || "").trim();
  }

  function resolveInspectorNameForAccount(accOrUser, stateObj = memState) {
    const list = Array.isArray(stateObj.inspectors) ? stateObj.inspectors : DEFAULT_INSPECTORS;
    const rawName = typeof accOrUser === "string"
      ? accOrUser
      : (accOrUser && (accOrUser.inspectorName || accOrUser.label || accOrUser.u)) || "";
    const matched = list.find((i) => norm(i) === norm(rawName));
    if (matched) return matched;
    if (typeof accOrUser === "object" && accOrUser && accOrUser.u) {
      const byLogin = list.find((i) => norm(i) === norm(accOrUser.u));
      if (byLogin) return byLogin;
    }
    return String(rawName || "").trim();
  }

  function ensureRosterDefaults(stateObj) {
    const ops = Array.isArray(stateObj.operators) ? [...stateObj.operators] : [];
    DEFAULT_OPERATORS.forEach((name) => {
      if (!ops.some((x) => norm(x) === norm(name))) ops.push(name);
    });
    stateObj.operators = ops;

    const elecs = Array.isArray(stateObj.electricians) ? [...stateObj.electricians] : [];
    DEFAULT_ELECTRICIANS.forEach((name) => {
      if (!elecs.some((x) => norm(x) === norm(name))) elecs.push(name);
    });
    stateObj.electricians = elecs;

    // Паролі/акаунти більше не живуть у стані (старі кеші очищаємо).
    delete stateObj.electricianAccounts;
    delete stateObj.inspectorAccounts;
    stateObj.electricians = elecs;

    const insps = Array.isArray(stateObj.inspectors) ? [...stateObj.inspectors] : [];
    DEFAULT_INSPECTORS.forEach((name) => {
      if (!insps.some((x) => norm(x) === norm(name))) insps.push(name);
    });
    stateObj.inspectors = insps;

    stateObj.inspectors = insps;

    const types = Array.isArray(stateObj.alarmTypes) ? [...stateObj.alarmTypes] : [];
    DEFAULT_ALARM_TYPES.forEach((defT) => {
      if (!types.some((t) => norm(t.name) === norm(defT.name))) types.push({ ...defT });
    });
    stateObj.alarmTypes = types;

    const reasons = Array.isArray(stateObj.triggerReasons) ? [...stateObj.triggerReasons] : [];
    DEFAULT_TRIGGER_REASONS.forEach((r) => {
      if (!reasons.some((x) => norm(x) === norm(r))) reasons.push(r);
    });
    stateObj.triggerReasons = reasons;

    if (!Array.isArray(stateObj.akbCalls)) {
      stateObj.akbCalls = [];
    }
    if (!Array.isArray(stateObj.outageReports3h)) {
      stateObj.outageReports3h = [];
    }
    if (!Array.isArray(stateObj.deleted)) {
      stateObj.deleted = [];
    }

    return stateObj;
  }

  function hydrateState(p) {
    const base = defaultState();
    return ensureRosterDefaults({
      ...base,
      ...p,
      updatedAtMs: Number(p && p.updatedAtMs) || 0,
      operators: Array.isArray(p && p.operators) ? p.operators : base.operators,
      electricians: Array.isArray(p && p.electricians) ? p.electricians : base.electricians,
      inspectors: Array.isArray(p && p.inspectors) ? p.inspectors : base.inspectors,
      objectsCatalog: Array.isArray(p && p.objectsCatalog) ? p.objectsCatalog : base.objectsCatalog,
      alarmTypes: Array.isArray(p && p.alarmTypes) ? p.alarmTypes : base.alarmTypes,
      triggerReasons: Array.isArray(p && p.triggerReasons) ? p.triggerReasons : base.triggerReasons,
      alarms: Array.isArray(p && p.alarms) ? p.alarms : base.alarms,
      calls: Array.isArray(p && p.calls) ? p.calls : base.calls,
      akbCalls: Array.isArray(p && p.akbCalls) ? p.akbCalls : base.akbCalls,
      outageReports3h: Array.isArray(p && p.outageReports3h) ? p.outageReports3h : base.outageReports3h
    });
  }

  function stateFingerprint(st) {
    return JSON.stringify({
      u: Number(st.updatedAtMs) || 0,
      a: (st.alarms || []).map((x) => `${x.id}:${x.date}:${x.transmitTime || x.time || ""}:${x.arrivalTime || ""}:${x.obj}:${x.type}:${x.triggerReason || ""}:${x.responseGroup || ""}:${x.rev || 0}`).join("|"),
      c: (st.calls || []).map((x) => `${x.id}:${x.date}:${x.time}:${x.obj}:${x.elec || ""}:${x.status}:${x.rev || 0}`).join("|"),
      k: (st.akbCalls || []).map((x) => `${x.id}:${x.date}:${x.time}:${x.objNum}:${x.device}:${x.obj}:${x.status}:${x.rev || 0}`).join("|"),
      p: outageSig(st.outageReports3h),
      o: (st.objectsCatalog || []).length,
      t: st.theme || "light-blue"
    });
  }

  function isUserEditingForm() {
    const editModal = document.getElementById("row-edit-modal");
    if (editModal && !editModal.hidden) return true;
    const active = document.activeElement;
    if (!active) return false;
    const tag = active.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
      return !active.classList.contains("chg-status") && !active.classList.contains("chg-akb-status");
    }
    return false;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        memState = hydrateState(JSON.parse(raw));
        window.memState = memState;
      }
    } catch (_) {}
    return memState;
  }

  function csvCell(v) { return `"${String(v ?? "").replace(/"/g, '""')}"`; }

  function buildDailyTablesCsv(targetDate) {
    const dStr = targetDate || todayISO();
    const dayAlarms = memState.alarms.filter((a) => a.date === dStr);
    const dayCalls = memState.calls.filter((c) => c.date === dStr);

    const alarmsLines = [
      ["№ об'єкта", "Назва об'єкта охорони", "Місцезнаходження об'єкта охорони", "Час передачі", "Хто прийняв", "Час прибуття", "Тип / причина", "Причина спрацювання", "КТС / номер шлейфа", "Оператор", "Примітка"].map(csvCell).join(";")
    ];
    dayAlarms.forEach((a) => {
      const catObj = findObjectByNum(a.objNum) || memState.objectsCatalog.find((o) => norm(o.name) === norm(a.obj));
      const dispNum = a.objNum || (catObj ? catObj.num : "");
      const dispAddr = a.address || (catObj ? catObj.address : "");
      const transmitT = a.transmitTime || a.time || "";
      const arrivalT = a.arrivalTime || "";
      const trigReason = a.triggerReason || "";
      const accVal = a.accepted || (String(a.responseGroup || "").startsWith("ГРПП") ? "ГРПП" : "НР");
      alarmsLines.push([dispNum, a.obj, dispAddr, transmitT, accVal, arrivalT, a.type, trigReason, a.loop, a.op, a.note].map(csvCell).join(";"));
    });

    const callsLines = [
      ["№ об'єкта", "Назва об'єкта охорони", "Місцезнаходження об'єкта охорони", "Дата виклику", "Час", "Виконати до", "Електрик", "Причина", "Статус", "Оператор"].map(csvCell).join(";")
    ];
    dayCalls.forEach((c) => {
      const catObj = findObjectByNum(c.objNum) || memState.objectsCatalog.find((o) => norm(o.name) === norm(c.obj));
      const dispNum = c.objNum || (catObj ? catObj.num : "");
      const dispAddr = c.address || (catObj ? catObj.address : "");
      callsLines.push([dispNum, c.obj, dispAddr, c.date, c.time, c.dueDate || c.date, c.elec || "", c.reason, c.status, c.op].map(csvCell).join(";"));
    });

    return {
      folder: `base/${isoToFolderMDY(dStr)}`,
      alarmsCsv: "\uFEFF" + alarmsLines.join("\r\n"),
      callsCsv: "\uFEFF" + callsLines.join("\r\n")
    };
  }

  async function syncDailyFolderToServer(targetDate) {
    if (window.location.protocol === "file:") return false;
    const dStr = targetDate || todayISO();
    const payload = buildDailyTablesCsv(dStr);
    const excelHtml = buildDayFormattedExcelHtml(dStr);
    try {
      const resp = await fetch(API_DAILY_BASE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: dStr,
          folderName: isoToFolderMDY(dStr),
          alarmsCsv: payload.alarmsCsv,
          callsCsv: payload.callsCsv,
          outage3hXls: excelHtml,
          outageReports3h: (memState.outageReports3h || []).filter((x) => x.date === dStr)
        })
      });
      return resp.ok;
    } catch (_) {
      return false;
    }
  }

  let saveTimer = null;
  let pendingSave = false;
  const pendingDates = new Set();
  let unsynced = false;
  let lastSeenServerMs = -1;

  async function persistStateToServer(stateObj, targetDates = "") {
    if (window.location.protocol === "file:") return false;
    try {
      const resp = await fetch(API_STATE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stateObj)
      });
      if (resp.status === 401) { forceLogout("Сесію завершено. Увійдіть знову."); return false; }
      if (!resp.ok) return false;
      let data = null;
      try { data = await resp.json(); } catch (_) {}
      if (data && Array.isArray(data.outageReports3h)) {
        memState.outageReports3h = mergeOutageLists(data.outageReports3h, memState.outageReports3h);
      }
      lastSeenServerMs = (data && data.changed) ? -1 : (Number(stateObj.updatedAtMs) || 0);
      const dates = Array.isArray(targetDates) ? targetDates : [targetDates || todayISO()];
      for (const d of dates) await syncDailyFolderToServer(d || todayISO());
      return true;
    } catch (_) {
      return false;
    }
  }

  async function flushSave() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    const dates = pendingDates.size ? Array.from(pendingDates) : [todayISO()];
    pendingDates.clear();
    const ok = await persistStateToServer(memState, dates);
    unsynced = !ok;
    pendingSave = saveTimer !== null;
  }

  async function loadStateFromServer(applyToUi = false) {
    if (window.location.protocol === "file:") return false;
    if (pendingSave) return true;
    try {
      try {
        const metaResp = await fetch(`${API_STATE_URL}-meta?t=${Date.now()}`, { cache: "no-store" });
        if (metaResp.status === 401) { forceLogout("Сесію завершено. Увійдіть знову."); return false; }
        if (metaResp.ok) {
          const meta = await metaResp.json();
          if (meta && meta.ok) {
            if (meta.exists === false) { unsynced = !(await persistStateToServer(memState)); return true; }
            if (Number(meta.updatedAtMs) === lastSeenServerMs && !unsynced) return true;
          }
        }
      } catch (_) {}

      const resp = await fetch(`${API_STATE_URL}?t=${Date.now()}`, { cache: "no-store" });
      if (resp.status === 401) { forceLogout("Сесію завершено. Увійдіть знову."); return false; }
      if (!resp.ok) return false;
      const payload = await resp.json();
      if (payload && payload.ok && payload.state) {
        const srvState = hydrateState(payload.state);
        const prevFp = stateFingerprint(memState);
        const localMs = Number(memState.updatedAtMs) || 0;
        const srvMs = Number(srvState.updatedAtMs) || 0;
        const srvSig = recordsSig(srvState);
        const mergedDeleted = mergeDeleted(srvState.deleted, memState.deleted);
        const delSet = new Set(mergedDeleted.map((d) => d.id));
        const merged = {
          deleted: mergedDeleted,
          outageReports3h: mergeOutageLists(srvState.outageReports3h, memState.outageReports3h),
          alarms: mergeById(srvState.alarms, memState.alarms, delSet),
          calls: mergeById(srvState.calls, memState.calls, delSet),
          akbCalls: mergeById(srvState.akbCalls, memState.akbCalls, delSet)
        };

        if (srvMs > localMs) {
          Object.assign(srvState, merged);
          memState = srvState;
        } else {
          Object.assign(memState, merged);
        }
        window.memState = memState;
        lastSeenServerMs = srvMs;

        if (prevFp !== stateFingerprint(memState)) {
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(memState)); } catch (_) {}
          if (applyToUi && session && !isUserEditingForm()) renderApp();
        } else {
          updateObjUi();
        }

        const needPush = unsynced || localMs > srvMs || recordsSig(memState) !== srvSig;
        if (needPush) {
          const ok = await persistStateToServer(memState, todayISO());
          unsynced = !ok;
        }
        return true;
      }
      if (payload && payload.ok && payload.state === null) {
        unsynced = !(await persistStateToServer(memState));
        return true;
      }
    } catch (_) {}
    return false;
  }

  function saveState(dateToAutoExport = "") {
    ensureRosterDefaults(memState);
    memState.updatedAtMs = Date.now();
    window.memState = memState;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(memState)); } catch (_) {}
    if (window.location.protocol !== "file:") {
      pendingSave = true;
      pendingDates.add(dateToAutoExport || todayISO());
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(flushSave, 500);
    }
    if (memState.autoExportOnChange && dateToAutoExport) {
      downloadDateReport(dateToAutoExport);
    }
  }

  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        memState = hydrateState(JSON.parse(e.newValue));
        window.memState = memState;
        if (session && !isUserEditingForm()) renderApp();
      } catch (_) {}
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (pendingSave) flushSave();
    } else if (session) {
      loadStateFromServer(true);
    }
  });

  setInterval(() => {
    if (!document.hidden && session) loadStateFromServer(true);
  }, POLL_INTERVAL_MS);

  let activeComboMenu = null;
  function closeActiveCombo() {
    if (activeComboMenu && activeComboMenu.parentNode) {
      activeComboMenu.parentNode.removeChild(activeComboMenu);
    }
    activeComboMenu = null;
  }
  document.addEventListener("click", (e) => {
    if (activeComboMenu && !activeComboMenu.contains(e.target) && !e.target.closest(".combo-wrap")) {
      closeActiveCombo();
    }
  });
  window.addEventListener("scroll", (e) => {
    if (activeComboMenu && e && (e.target === activeComboMenu || activeComboMenu.contains(e.target))) {
      return;
    }
    closeActiveCombo();
  }, true);

  function enhanceComboInput(inputEl, optionsList, initialValue = "", containerEl = document.body) {
    const parent = inputEl.parentNode;
    const wrap = document.createElement("div");
    wrap.className = "combo-wrap";
    const box = document.createElement("div");
    box.className = "combo-box";

    inputEl.classList.add("combo-input");
    inputEl.autocomplete = "off";
    inputEl.value = initialValue;

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "combo-toggle";
    toggleBtn.title = "Відкрити список";
    toggleBtn.textContent = "▾";

    parent.replaceChild(wrap, inputEl);
    box.appendChild(inputEl);
    box.appendChild(toggleBtn);
    wrap.appendChild(box);

    function openMenu(filterByTyped = false) {
      closeActiveCombo();
      const typed = norm(inputEl.value);
      const filtered = filterByTyped && typed
        ? optionsList.filter((item) => norm(item).includes(typed))
        : optionsList;
      const listToShow = filtered.length ? filtered : optionsList;

      const menu = document.createElement("div");
      menu.className = "combo-menu";
      const rect = box.getBoundingClientRect();
      menu.style.left = `${rect.left}px`;
      menu.style.top = `${rect.bottom + 4}px`;
      menu.style.minWidth = `${Math.max(rect.width, 240)}px`;
      if (containerEl && containerEl !== document.body) {
        menu.style.zIndex = "1200";
      }

      listToShow.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `combo-item ${norm(opt) === norm(inputEl.value) ? "active" : ""}`;
        btn.textContent = opt;
        btn.onmousedown = (ev) => {
          ev.preventDefault();
          inputEl.value = opt;
          inputEl.dispatchEvent(new Event("change", { bubbles: true }));
          closeActiveCombo();
        };
        menu.appendChild(btn);
      });

      menu.addEventListener("wheel", (ev) => {
        const atTop = menu.scrollTop <= 0 && ev.deltaY < 0;
        const atBottom = menu.scrollTop + menu.clientHeight >= menu.scrollHeight - 1 && ev.deltaY > 0;
        if (!atTop && !atBottom) {
          ev.stopPropagation();
        }
      }, { passive: true });

      containerEl.appendChild(menu);
      activeComboMenu = menu;
    }

    toggleBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (activeComboMenu) closeActiveCombo();
      else openMenu(false);
    });

    inputEl.addEventListener("input", () => {
      if (activeComboMenu) openMenu(true);
    });

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        openMenu(false);
      } else if (e.key === "Escape") {
        closeActiveCombo();
      }
    });
  }

  function ensureRowEditModal() {
    let modal = document.getElementById("row-edit-modal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "row-edit-modal";
    modal.className = "modal-backdrop";
    modal.hidden = true;
    modal.style.cssText = "display:none;position:fixed;inset:0;z-index:1100;align-items:center;justify-content:center;padding:16px;";
    modal.innerHTML = `
      <div class="modal-card" style="width:100%;max-width:860px;max-height:90vh;overflow:auto;margin:0;">
        <div class="modal-head">
          <h3 id="row-edit-title" class="card-title">Редагування запису</h3>
          <button type="button" id="close-row-edit-modal" class="btn btn-ghost btn-sm">✕</button>
        </div>
        <div id="row-edit-body" class="modal-body"></div>
      </div>
    `;
    const closeFn = () => {
      closeActiveCombo();
      modal.hidden = true;
      modal.style.display = "none";
    };
    modal.querySelector("#close-row-edit-modal").onclick = closeFn;
    modal.onclick = (e) => { if (e.target === modal) closeFn(); };
    document.body.appendChild(modal);
    return modal;
  }

  function openEditAlarmModal(alarmId) {
    const item = memState.alarms.find((x) => x.id === alarmId);
    if (!item) return;
    const modal = ensureRowEditModal();
    const title = modal.querySelector("#row-edit-title");
    const body = modal.querySelector("#row-edit-body");
    title.textContent = `Редагування спрацювання — ${item.date}`;

    const opOpts = memState.operators.map((o) => `<option value="${esc(o)}" ${item.op === o ? "selected" : ""}>${esc(o)}</option>`).join("");
    const grpOpts = `<option value="">— Оберіть НР / ГРПП —</option>` + RESPONSE_GROUPS.map((g) => `<option value="${esc(g.code)}" ${item.responseGroup === g.code ? "selected" : ""}>${esc(g.code)}</option>`).join("");
    const alarmTypeNames = memState.alarmTypes.map((t) => t.name);
    const triggerReasonNames = [...(memState.triggerReasons || [])];

    body.innerHTML = `
      <form id="edit-alarm-form" class="form-grid">
        <div class="field"><label>Час передачі</label><input type="time" id="ea-tx" value="${esc(item.transmitTime || item.time || "")}" required /></div>
        <div class="field"><label>Час прибуття</label><input type="time" id="ea-arr" value="${esc(item.arrivalTime || "")}" /></div>
        <div class="field"><label>№ об'єкта</label><input type="text" id="ea-num" value="${esc(item.objNum || "")}" /></div>
        <div class="field"><label>Назва об'єкта охорони</label><input type="text" id="ea-obj" value="${esc(item.obj || "")}" required /></div>
        <div class="field"><label>Місцезнаходження</label><input type="text" id="ea-addr" value="${esc(item.address || "")}" /></div>
        <div class="field"><label>КТС / номер шлейфа</label><input type="text" id="ea-loop" value="${esc(item.loop || "")}" /></div>
        <div class="field"><label>Наряд / ГРПП</label><select id="ea-grp">${grpOpts}</select></div>
        <div class="field"><label>Оператор</label><select id="ea-op">${opOpts}</select></div>
        <div class="field"><label>Тип / причина</label><input type="text" id="ea-type" /></div>
        <div class="field"><label>Причина спрацювання</label><input type="text" id="ea-reason" /></div>
        <div class="field" style="grid-column:1 / -1;"><label>Примітка</label><input type="text" id="ea-note" value="${esc(item.note || "")}" /></div>
        <div class="field" style="grid-column:1 / -1;display:flex;gap:8px;justify-content:flex-end;margin-top:4px;">
          <button type="button" id="ea-cancel" class="btn btn-ghost">Скасувати</button>
          <button type="submit" class="btn btn-primary">Зберегти зміни</button>
        </div>
      </form>
    `;

    modal.hidden = false;
    modal.style.display = "flex";

    const typeInput = body.querySelector("#ea-type");
    const reasonInput = body.querySelector("#ea-reason");
    enhanceComboInput(typeInput, alarmTypeNames, item.type || "", modal);
    enhanceComboInput(reasonInput, triggerReasonNames, item.triggerReason || "", modal);

    const closeModal = () => {
      closeActiveCombo();
      modal.hidden = true;
      modal.style.display = "none";
    };
    body.querySelector("#ea-cancel").onclick = closeModal;

    body.querySelector("#edit-alarm-form").onsubmit = (e) => {
      e.preventDefault();
      const txVal = body.querySelector("#ea-tx").value || item.transmitTime || item.time || nowHM();
      const arrVal = body.querySelector("#ea-arr").value || "";
      const grpVal = body.querySelector("#ea-grp").value || "";
      const typeVal = typeInput.value.trim();
      const reasonVal = reasonInput.value.trim();

      if (typeVal && !memState.alarmTypes.some((t) => norm(t.name) === norm(typeVal))) {
        memState.alarmTypes.push({ name: typeVal, col: "G" });
      }
      if (reasonVal && !(memState.triggerReasons || []).some((r) => norm(r) === norm(reasonVal))) {
        memState.triggerReasons.push(reasonVal);
      }

      item.time = txVal;
      item.transmitTime = txVal;
      item.arrivalTime = arrVal;
      item.objNum = body.querySelector("#ea-num").value.trim();
      item.obj = body.querySelector("#ea-obj").value.trim();
      item.address = body.querySelector("#ea-addr").value.trim();
      item.loop = body.querySelector("#ea-loop").value.trim();
      item.responseGroup = grpVal;
      item.accepted = grpVal.startsWith("ГРПП") ? "ГРПП" : "НР";
      item.op = body.querySelector("#ea-op").value;
      item.type = typeVal;
      item.triggerReason = reasonVal;
      item.note = body.querySelector("#ea-note").value.trim();
      item.rev = Date.now();

      saveState(item.date);
      closeModal();
      renderOperator();
    };
  }

  function openEditCallModal(callId) {
    const item = memState.calls.find((x) => x.id === callId);
    if (!item) return;
    const modal = ensureRowEditModal();
    const title = modal.querySelector("#row-edit-title");
    const body = modal.querySelector("#row-edit-body");
    title.textContent = `Редагування виклику електрика — ${item.date}`;

    const opOpts = memState.operators.map((o) => `<option value="${esc(o)}" ${item.op === o ? "selected" : ""}>${esc(o)}</option>`).join("");
    const elecOpts = `<option value="">— Не призначено —</option>` + memState.electricians.map((el) => `<option value="${esc(el)}" ${norm(item.elec) === norm(el) ? "selected" : ""}>${esc(el)}</option>`).join("");
    const stCur = item.status || "Очікує";

    body.innerHTML = `
      <form id="edit-call-form" class="form-grid">
        <div class="field"><label>Час</label><input type="time" id="ec-time" value="${esc(item.time || "")}" required /></div>
        <div class="field"><label>Виконати до</label><input type="date" id="ec-due" value="${esc(item.dueDate || item.date || "")}" required /></div>
        <div class="field"><label>№ об'єкта</label><input type="text" id="ec-num" value="${esc(item.objNum || "")}" /></div>
        <div class="field"><label>Назва об'єкта охорони</label><input type="text" id="ec-obj" value="${esc(item.obj || "")}" required /></div>
        <div class="field"><label>Місцезнаходження</label><input type="text" id="ec-addr" value="${esc(item.address || "")}" /></div>
        <div class="field"><label>Електрик</label><select id="ec-elec">${elecOpts}</select></div>
        <div class="field"><label>Причина</label><input type="text" id="ec-reason" value="${esc(item.reason || "")}" required /></div>
        <div class="field"><label>Статус</label><select id="ec-st"><option value="Очікує" ${stCur === "Очікує" ? "selected" : ""}>Очікує</option><option value="В роботі" ${stCur === "В роботі" ? "selected" : ""}>В роботі</option><option value="Виконано" ${stCur === "Виконано" ? "selected" : ""}>Виконано</option></select></div>
        <div class="field"><label>Оператор</label><select id="ec-op">${opOpts}</select></div>
        <div class="field" style="grid-column:1 / -1;display:flex;gap:8px;justify-content:flex-end;margin-top:4px;">
          <button type="button" id="ec-cancel" class="btn btn-ghost">Скасувати</button>
          <button type="submit" class="btn btn-primary">Зберегти зміни</button>
        </div>
      </form>
    `;

    modal.hidden = false;
    modal.style.display = "flex";

    const closeModal = () => {
      closeActiveCombo();
      modal.hidden = true;
      modal.style.display = "none";
    };
    body.querySelector("#ec-cancel").onclick = closeModal;

    body.querySelector("#edit-call-form").onsubmit = (e) => {
      e.preventDefault();
      item.time = body.querySelector("#ec-time").value || item.time || nowHM();
      item.dueDate = body.querySelector("#ec-due").value || item.date;
      item.objNum = body.querySelector("#ec-num").value.trim();
      item.obj = body.querySelector("#ec-obj").value.trim();
      item.address = body.querySelector("#ec-addr").value.trim();
      item.elec = body.querySelector("#ec-elec").value;
      item.reason = body.querySelector("#ec-reason").value.trim();
      item.status = body.querySelector("#ec-st").value;
      item.op = body.querySelector("#ec-op").value;
      item.rev = Date.now();

      saveState(item.date);
      closeModal();
      renderOperator();
    };
  }

  function canManageCatalog() {
    return !!(session && session.role === "admin");
  }

  function updateObjUi() {
    const badge = document.getElementById("obj-count-badge");
    const btn = document.getElementById("load-db-btn");
    const allowed = canManageCatalog();
    if (btn) btn.hidden = !allowed;
    if (badge) {
      badge.hidden = !allowed;
      if (allowed) badge.textContent = `Об'єктів: ${memState.objectsCatalog.length}`;
    }
  }

  function findObjectByNum(numStr) {
    const k = normNum(numStr);
    if (!k) return null;
    const cat = Array.isArray(memState.objectsCatalog) ? memState.objectsCatalog : [];
    return (
      cat.find((o) => o && normNum(o.num) === k) ||
      cat.find((o) => o && normNum(o.code) === k) ||
      null
    );
  }
  window.findObjectByNum = findObjectByNum;

  function decodeFileBuffer(buf) {
    const bytes = new Uint8Array(buf);
    if (bytes.length >= 2 && bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder("utf-16le").decode(bytes);
    if (bytes.length >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder("utf-16be").decode(bytes);
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch (_) {
      try { return new TextDecoder("windows-1251").decode(bytes); }
      catch (__) { return new TextDecoder("utf-8").decode(bytes); }
    }
  }

  function parseDelimitedText(text, delim) {
    const rows = [];
    let row = [];
    let cur = "";
    let inQuotes = false;
    const clean = text.replace(/^\uFEFF/, "");
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];
      if (ch === '"') {
        if (inQuotes && next === '"') { cur += '"'; i++; }
        else { inQuotes = !inQuotes; }
      } else if (ch === delim && !inQuotes) {
        row.push(cur.trim());
        cur = "";
      } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
        if (ch === "\r" && next === "\n") i++;
        row.push(cur.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = [];
        cur = "";
      } else {
        cur += ch;
      }
    }
    if (cur.length || row.length) {
      row.push(cur.trim());
      if (row.some((c) => c !== "")) rows.push(row);
    }
    return rows;
  }

  function detectDelimiter(text) {
    const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim()).slice(0, 12);
    const sample = lines.join("\n");
    if (sample.includes("\t")) return "\t";
    const semi = (sample.match(/;/g) || []).length;
    const comma = (sample.match(/,/g) || []).length;
    return semi >= comma ? ";" : ",";
  }

  function isAddressLike(s) {
    const t = norm(s);
    return t.includes("вул.") || t.includes("вулиця") || t.includes("м.") || t.includes("с.") || t.includes("смт") || t.includes("район") || t.includes("область") || t.includes("просп.") || t.includes("пров.") || t.includes("мікрорайон") || t.includes("м-н") || t.startsWith("рівне,");
  }

  function isPhoneLike(s) {
    const str = String(s || "").trim();
    if (!str || /[.,]/.test(str)) return false;
    const digits = str.replace(/\D/g, "");
    return digits.length >= 9 && digits.length <= 13 && (str.startsWith("+") || str.startsWith("0") || str.startsWith("380"));
  }

  function isDeviceLike(s) {
    return /^(orion|оріон|ajax|тірас|tiras|lun|лунь|дунай|жабо|satel|мак|макс|hub|yavir|явір)/i.test(String(s || "").trim());
  }

  function normalizeSerialVal(s) {
    let str = String(s ?? "").trim();
    if (!str) return "";
    if (/^\d+\.0+$/.test(str)) str = str.replace(/\.0+$/, "");
    return str;
  }

  function getOrCreateCatalogEntry(map, num) {
    const key = normNum(num);
    if (!map.has(key)) {
      map.set(key, {
        num: String(num).trim(),
        code: "",
        name: "",
        device: "",
        serial: "",
        hubId: "",
        hubModel: "",
        address: "",
        lat: "",
        lon: "",
        category: "",
        state: "",
        note: "",
        contacts: [],
        phones: []
      });
    }
    return map.get(key);
  }

  function findHeaderMap(rows) {
    const maxScan = Math.min(rows.length, 10);
    for (let rIdx = 0; rIdx < maxScan; rIdx++) {
      const cells = rows[rIdx].map((c) => norm(c));
      const map = {};
      cells.forEach((h, cIdx) => {
        if (!h) return;
        if (h.includes("пультовий") || h === "№" || h === "номер об'єкта") map.num = cIdx;
        else if (h.includes("категорія ризику")) map.code = cIdx;
        else if (h.includes("назва об'єкта") || h === "назва") map.name = cIdx;
        else if (h === "адреса") map.address = cIdx;
        else if (h === "широта") map.lat = cIdx;
        else if (h === "довгота") map.lon = cIdx;
        else if (h.includes("тип об'єкта")) map.category = cIdx;
        else if (h.includes("додаткова інформація")) map.note = cIdx;
        else if (h.includes("модель приладу") || h === "прилад") map.device = cIdx;
        else if (h.includes("серійний номер") || h.includes("серійник")) map.serial = cIdx;
        else if (h.includes("контактні особи") || h.includes("контакт")) map.contact = cIdx;
        else if (h.includes("номер телефону") || h === "телефон") map.phone = cIdx;
      });
      if (map.num !== undefined && (map.name !== undefined || map.serial !== undefined || map.device !== undefined)) {
        return { headerRowIdx: rIdx, colMap: map };
      }
    }
    return null;
  }

  function buildCatalogFromRows(rows) {
    const map = new Map();
    let lastObj = null;
    const hdr = findHeaderMap(rows);

    if (hdr) {
      const { headerRowIdx, colMap } = hdr;
      for (let i = headerRowIdx + 1; i < rows.length; i++) {
        const cells = rows[i].map((c) => String(c ?? "").trim());
        const rawNum = colMap.num !== undefined ? cells[colMap.num] || "" : "";
        const isNewNum = /^\d{1,7}([-/]\d+)?$/.test(rawNum);
        let obj = null;

        if (isNewNum) {
          obj = getOrCreateCatalogEntry(map, rawNum);
          if (colMap.code !== undefined && cells[colMap.code]) obj.code = cells[colMap.code];
          if (colMap.name !== undefined && cells[colMap.name]) obj.name = cells[colMap.name];
          if (colMap.address !== undefined && cells[colMap.address]) obj.address = cells[colMap.address];
          if (colMap.lat !== undefined && cells[colMap.lat]) obj.lat = cells[colMap.lat].replace(/,/g, ".");
          if (colMap.lon !== undefined && cells[colMap.lon]) obj.lon = cells[colMap.lon].replace(/,/g, ".");
          if (colMap.category !== undefined && cells[colMap.category]) obj.category = cells[colMap.category];
          if (colMap.note !== undefined && cells[colMap.note]) obj.note = cells[colMap.note];
          if (colMap.device !== undefined && cells[colMap.device]) obj.device = cells[colMap.device];
          if (colMap.serial !== undefined && cells[colMap.serial]) {
            const ser = normalizeSerialVal(cells[colMap.serial]);
            if (ser) { obj.serial = ser; obj.hubId = ser; }
          }
          lastObj = obj;
        } else {
          obj = lastObj;
        }

        if (!obj) continue;
        const cPerson = colMap.contact !== undefined ? (cells[colMap.contact] || "") : "";
        const cPhone = colMap.phone !== undefined ? (cells[colMap.phone] || "") : "";
        if (cPerson && !obj.contacts.includes(cPerson)) obj.contacts.push(cPerson);
        if (cPhone && !obj.phones.includes(cPhone)) obj.phones.push(cPhone);
      }
      return Array.from(map.values());
    }

    rows.forEach((r) => {
      const cells = r.map((c) => String(c ?? "").trim());
      const c0 = cells[0] || "";
      const isNewNum = /^\d{1,7}([-/]\d+)?$/.test(c0);
      let obj = null;

      if (isNewNum) {
        obj = getOrCreateCatalogEntry(map, c0);
        if (cells[1]) obj.code = cells[1];
        if (!obj.name && cells[2]) obj.name = cells[2];
        if (!obj.address && cells[3]) obj.address = cells[3];
        for (const val of cells.slice(2)) {
          if (!val) continue;
          if (!obj.address && isAddressLike(val)) obj.address = val;
          else if (!obj.device && isDeviceLike(val)) obj.device = val;
          else if (!obj.serial && /^\d{5,15}(\.0+)?$/.test(val) && normNum(val) !== normNum(obj.num)) {
            const ser = normalizeSerialVal(val);
            obj.serial = ser;
            obj.hubId = ser;
          }
        }
        lastObj = obj;
      } else {
        obj = lastObj;
      }

      if (!obj) return;
      for (const val of cells) {
        if (!val || normNum(val) === normNum(obj.num) || val === obj.name || val === obj.address || val === obj.device || val === obj.serial) continue;
        if (isPhoneLike(val)) {
          if (!obj.phones.includes(val)) obj.phones.push(val);
        } else if (!isAddressLike(val) && val.length > 1) {
          if (!obj.contacts.includes(val)) obj.contacts.push(val);
        }
      }
    });

    return Array.from(map.values());
  }

  function mergeCatalogItems(incomingList) {
    const map = new Map();
    for (const existing of memState.objectsCatalog) {
      map.set(normNum(existing.num), { serial: "", hubId: "", hubModel: "", contacts: [], phones: [], ...existing });
    }
    for (const inc of incomingList) {
      const target = getOrCreateCatalogEntry(map, inc.num);
      const incSerial = normalizeSerialVal(inc.serial || inc.hubId || "");
      if (inc.code) target.code = inc.code;
      if (inc.name) target.name = inc.name;
      if (inc.device) target.device = inc.device;
      if (incSerial) {
        target.serial = incSerial;
        target.hubId = incSerial;
      }
      if (inc.address) target.address = inc.address;
      if (inc.lat) target.lat = inc.lat;
      if (inc.lon) target.lon = inc.lon;
      if (inc.category) target.category = inc.category;
      if (inc.state) target.state = inc.state;
      if (inc.note) target.note = inc.note;
      if (Array.isArray(inc.contacts) && inc.contacts.length) target.contacts = inc.contacts;
      if (Array.isArray(inc.phones) && inc.phones.length) target.phones = inc.phones;
    }
    memState.objectsCatalog = Array.from(map.values());
    window.memState = memState;
  }

  function importDbText(rawText) {
    if (!canManageCatalog()) return 0;
    const trimmed = String(rawText || "").trim();
    if (!trimmed) return 0;

    let list = [];
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.objects) ? parsed : []);
      list = arr.map((o) => {
        const pair = normalizeCoordPair(o.lat, o.lon);
        const [la = "", lo = ""] = pair ? pair.split(", ") : [];
        const ser = normalizeSerialVal(o.serial || o.hubId || o["Серійний номер"] || "");
        return { ...o, lat: la, lon: lo, serial: ser, hubId: ser };
      });
    } else {
      const rows = parseDelimitedText(trimmed, detectDelimiter(trimmed));
      list = buildCatalogFromRows(rows);
    }

    if (!list.length) return 0;
    mergeCatalogItems(list);
    saveState();
    updateObjUi();
    return list.length;
  }

  function openObjectModal(numOrName, fallbackObj = "", fallbackAddr = "") {
    const modal = document.getElementById("obj-detail-modal");
    const title = document.getElementById("obj-modal-title");
    const body = document.getElementById("obj-modal-body");
    const found = findObjectByNum(numOrName) || memState.objectsCatalog.find((o) => norm(o.name) === norm(fallbackObj)) || null;

    if (!found) {
      title.textContent = `Об'єкт ${numOrName ? `№ ${numOrName}` : ""}`;
      body.innerHTML = `
        <div class="detail-grid">
          <div class="detail-box"><div class="detail-k">Номер (№)</div><div class="detail-v">${esc(numOrName || "—")}</div></div>
          <div class="detail-box"><div class="detail-k">Назва</div><div class="detail-v">${esc(fallbackObj || "—")}</div></div>
          <div class="detail-box"><div class="detail-k">Адреса</div><div class="detail-v">${esc(fallbackAddr || "—")}</div></div>
        </div>
        <p class="muted" style="margin-top:12px;">Детальної картки для цього номера в базі не знайдено.</p>
      `;
      modal.hidden = false;
      return;
    }

    const { device, serial } = resolveDeviceAndHub(found);
    title.textContent = `Об'єкт № ${found.num} — ${found.name || "Без назви"}`;
    const coordsStr = normalizeCoordPair(found.lat, found.lon);
    const coordsHtml = coordsStr
      ? `<a class="coord-link" href="${esc(buildGoogleMapsUrl(coordsStr))}" target="_blank" rel="noopener noreferrer" title="Відкрити в Google Maps">${esc(coordsStr)}</a>`
      : "—";
    const contactsWithPhones = formatContactsWithPhones(found.contacts, found.phones);
    const extraNote = cleanStr(found.note || found["Додаткова інформація"] || found.state || "");

    body.innerHTML = `
      <div class="detail-grid">
        <div class="detail-box"><div class="detail-k">Пультовий номер (№)</div><div class="detail-v">${esc(found.num)}</div></div>
        <div class="detail-box"><div class="detail-k">Модель приладу</div><div class="detail-v">${esc(device || "—")}</div></div>
        <div class="detail-box"><div class="detail-k">Серійний номер</div><div class="detail-v">${esc(serial || "—")}</div></div>
        <div class="detail-box"><div class="detail-k">Адреса</div><div class="detail-v">${esc(found.address || "—")}</div></div>
        <div class="detail-box"><div class="detail-k">Тип об'єкта</div><div class="detail-v">${esc(found.category || "—")}</div></div>
        <div class="detail-box"><div class="detail-k">Координати</div><div class="detail-v">${coordsHtml}</div></div>
        <div class="detail-box" style="grid-column:1 / -1;"><div class="detail-k">Контактні особи та телефони</div><div class="detail-v" style="white-space:pre-line;">${esc(contactsWithPhones)}</div></div>
      </div>
      <div class="detail-box" style="margin-top:10px;">
        <div class="detail-k">Додаткова інформація</div>
        <div class="detail-v" style="white-space:pre-line;">${esc(extraNote || "—")}</div>
      </div>
    `;
    modal.hidden = false;
  }

  document.getElementById("close-obj-modal").onclick = () => { document.getElementById("obj-detail-modal").hidden = true; };
  document.getElementById("obj-detail-modal").onclick = (e) => { if (e.target.id === "obj-detail-modal") e.target.hidden = true; };

  const dbFileInput = document.getElementById("db-file-input");
  const loadDbBtn = document.getElementById("load-db-btn");

  loadDbBtn.onclick = () => {
    if (!canManageCatalog()) return;
    dbFileInput.click();
  };

  dbFileInput.onchange = (e) => {
    if (!canManageCatalog()) { dbFileInput.value = ""; return; }
    const f = e.target.files && e.target.files[0];
    dbFileInput.value = "";
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const txt = decodeFileBuffer(reader.result);
      importDbText(txt);
      renderApp();
    };
    reader.readAsArrayBuffer(f);
  };

  function triggerSingleFileDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function downloadDateReport(targetDate) {
    const dStr = targetDate || todayISO();
    const folderTag = isoToFolderMDY(dStr);
    const sentToBase = await syncDailyFolderToServer(dStr);
    if (sentToBase) return;
    const pack = buildDailyTablesCsv(dStr);
    triggerSingleFileDownload(`base-${folderTag}-spratsyuvannya.csv`, pack.alarmsCsv, "text/csv;charset=utf-8;");
    setTimeout(() => {
      triggerSingleFileDownload(`base-${folderTag}-vyklyky.csv`, pack.callsCsv, "text/csv;charset=utf-8;");
    }, 200);
  }

  // ---- Авторизація (серверна) ----
  let accountsCache = null;

  function forceLogout(message) {
    session = null;
    memSession = null;
    accountsCache = null;
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    memState = defaultState();
    window.memState = memState;
    if (message && loginError) {
      loginError.textContent = message;
      loginError.hidden = false;
    }
    renderApp();
  }

  async function apiJson(url, method, body) {
    const resp = await fetch(url, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : {},
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store"
    });
    if (resp.status === 401 && session) forceLogout("Сесію завершено. Увійдіть знову.");
    let data = null;
    try { data = await resp.json(); } catch (_) {}
    return { ok: resp.ok && !!(data && data.ok), status: resp.status, data: data || {} };
  }

  async function refreshAccounts() {
    if (!session || session.role !== "admin") return;
    const r = await apiJson("/api/accounts", "GET");
    accountsCache = r.ok && Array.isArray(r.data.accounts) ? r.data.accounts : [];
    if (session && session.role === "admin" && adminView === "admin" && adminTab === "dir") renderAdmin();
  }

  function applyTheme(t, persist = true) {
    const theme = t === "dark-blue" ? "dark-blue" : "light-blue";
    memState.theme = theme;
    window.memState = memState;
    document.documentElement.setAttribute("data-theme", theme);
    document.querySelectorAll(".theme-btn").forEach((b) => b.classList.toggle("active", b.dataset.themeVal === theme));
    if (persist) saveState();
  }

  const rememberCheckbox = document.getElementById("remember-me");
  try {
    const rRaw = localStorage.getItem(REMEMBER_KEY);
    if (rRaw) {
      const rObj = JSON.parse(rRaw);
      if (rememberCheckbox) rememberCheckbox.checked = rObj.remember !== false;
      if (rObj.remember !== false && rObj.savedUser) document.getElementById("login-user").value = rObj.savedUser;
    }
  } catch (_) {}

  // Сесія тримається лише в HttpOnly-cookie на сервері; у браузері її не зберігаємо.
  let session = null;
  try { sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(SESSION_KEY); } catch (_) {}

  let opMode = "alarms", opDate = todayISO(), adminTab = "stats", adminView = "admin", dutyTab = "analysis", elecTab = "active", inspTab = "active", fromDate = "", toDate = "";
  let outageSlot = current3hSlot();
  let dutyOutageSlot = current3hSlot();

  const loginScreen = document.getElementById("login-screen");
  const appShell = document.getElementById("app-shell");
  const loginForm = document.getElementById("login-form");
  const loginError = document.getElementById("login-error");
  const main = document.getElementById("main-content");

  function setScreenVisibility(isLoggedIn) {
    loginScreen.hidden = isLoggedIn;
    appShell.hidden = !isLoggedIn;
    loginScreen.style.display = isLoggedIn ? "none" : "grid";
    appShell.style.display = isLoggedIn ? "block" : "none";
  }

  function statusBadge(status) {
    const st = String(status || "Очікує");
    if (st === "Виконано") return `<span class="badge-ok">Виконано</span>`;
    if (st === "В роботі") return `<span class="badge-grpp">В роботі</span>`;
    return `<span class="badge-repeat">${esc(st)}</span>`;
  }
  function dueBadge(dueDate, status) {
    const d = String(dueDate || "").trim();
    if (!d) return "—";
    if (status === "Виконано") return esc(d);
    if (d < todayISO()) return `<span class="badge-overdue">${esc(d)} · прострочено</span>`;
    return esc(d);
  }

  function recRev(r) { return Number(r && r.rev) || 0; }
  function mergeDeleted(a, b) {
    const map = new Map();
    [a, b].forEach((list) => (Array.isArray(list) ? list : []).forEach((d) => {
      if (d && d.id && !map.has(d.id)) map.set(d.id, { id: d.id, at: Number(d.at) || 0 });
    }));
    return Array.from(map.values());
  }
  function mergeById(first, second, deletedSet) {
    const map = new Map();
    [first, second].forEach((list) => (Array.isArray(list) ? list : []).forEach((r) => {
      if (!r || !r.id || deletedSet.has(r.id)) return;
      const cur = map.get(r.id);
      if (!cur || recRev(r) >= recRev(cur)) map.set(r.id, r);
    }));
    return Array.from(map.values());
  }
  function idSig(list) {
    return (Array.isArray(list) ? list : []).map((x) => `${x.id}:${recRev(x)}`).sort().join("|");
  }
  function recordsSig(st) {
    return [outageSig(st.outageReports3h), idSig(st.alarms), idSig(st.calls), idSig(st.akbCalls), (st.deleted || []).length].join("#");
  }
  function markDeleted(id) {
    if (!Array.isArray(memState.deleted)) memState.deleted = [];
    memState.deleted.push({ id, at: Date.now() });
  }

  function renderApp() {
    closeActiveCombo();
    ensureRosterDefaults(memState);
    window.memState = memState;
    updateObjUi();
    if (!session) {
      document.body.classList.remove("role-electrician");
      main.innerHTML = "";
      setScreenVisibility(false);
      return;
    }
    setScreenVisibility(true);
    applyTheme(memState.theme, false);

    if (session.role === "electrician") {
      document.body.classList.add("role-electrician");
      const boundName = resolveElectricianNameForAccount(session, memState);
      if (boundName) {
        session.electricianName = boundName;
        session.label = boundName;
      }
    } else if (session.role === "inspector") {
      document.body.classList.remove("role-electrician");
      const boundInsp = resolveInspectorNameForAccount(session, memState);
      if (boundInsp) {
        session.inspectorName = boundInsp;
        session.label = boundInsp;
      }
    } else {
      document.body.classList.remove("role-electrician");
    }

    const roleTag = document.getElementById("role-tag");
    if (session.role === "admin") { roleTag.textContent = "АДМІН"; roleTag.className = "role-tag admin"; }
    else if (session.role === "electrician") { roleTag.textContent = "ЕЛЕКТРИК"; roleTag.className = "role-tag electrician"; }
    else if (session.role === "inspector") { roleTag.textContent = "ІНСПЕКТОР"; roleTag.className = "role-tag duty"; }
    else if (session.role === "duty") { roleTag.textContent = "ЧЕРГОВИЙ УПО"; roleTag.className = "role-tag duty"; }
    else { roleTag.textContent = "ОПЕРАТОР"; roleTag.className = "role-tag operator"; }
    document.getElementById("user-caption").textContent = session.label;

    const nav = document.getElementById("nav-bar");
    nav.innerHTML = "";
    if (session.role === "admin") {
      [{ id: "admin", title: "Адмін-панель і статистика" }, { id: "operator", title: "Робоче місце оператора" }].forEach((tab) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `nav-btn ${adminView === tab.id ? "active" : ""}`;
        btn.textContent = tab.title;
        btn.onclick = () => { adminView = tab.id; renderApp(); };
        nav.appendChild(btn);
      });
    }

    const isOpOrAdminOp = session.role === "operator" || (session.role === "admin" && adminView === "operator");
    try {
      if (session.role === "electrician") renderElectricianCabinet();
      else if (session.role === "inspector") renderInspectorCabinet();
      else if (session.role === "duty") renderDutyCabinet();
      else if (isOpOrAdminOp) renderOperator();
      else renderAdmin();
    } catch (err) {
      console.error(err);
      main.innerHTML = `<section class="card"><div class="alert-error">Помилка відображення: ${esc(err && err.message)}. Оновіть сторінку (Ctrl+F5).</div></section>`;
    }
  }

  function renderInspectorCabinet() {
    if (!session || session.role !== "inspector") return;
    const myName = resolveInspectorNameForAccount(session, memState);
    const allAkb = Array.isArray(memState.akbCalls) ? memState.akbCalls : [];

    const activeItems = allAkb
      .filter((item) => item.status !== "Виконано" && (!item.inspector || norm(item.inspector) === norm(myName)))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.time).localeCompare(String(a.time)));

    const doneItems = allAkb
      .filter((item) => item.status === "Виконано" && (!item.inspector || norm(item.inspector) === norm(myName)))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.time).localeCompare(String(a.time)));

    const visibleItems = inspTab === "done" ? doneItems : activeItems;

    const rowsHtml = visibleItems.map((item) => `
      <tr>
        <td><strong>${esc(item.objNum || "—")}</strong></td>
        <td><strong>${esc(item.obj || "—")}</strong></td>
        <td>${esc(item.device || "—")}</td>
        <td>${esc(item.address || "—")}</td>
        <td>${esc(item.date)}</td>
        <td><strong>${esc(item.time || "—")}</strong></td>
        <td>${statusBadge(item.status || "В роботі")}</td>
        <td>
          <div class="time-row">
            <button type="button" class="btn btn-ghost btn-sm view-akb-obj" data-num="${esc(item.objNum || "")}" data-obj="${esc(item.obj || "")}" data-addr="${esc(item.address || "")}">Деталі</button>
            <select class="status-select chg-akb-status" data-id="${esc(item.id)}">
              <option value="В роботі" ${item.status !== "Виконано" ? "selected" : ""}>В роботі</option>
              <option value="Виконано" ${item.status === "Виконано" ? "selected" : ""}>Виконано</option>
            </select>
          </div>
        </td>
      </tr>
    `).join("");

    main.innerHTML = `
      <section class="card context-bar">
        <div class="mode-switch">
          <button type="button" id="ins-tab-active" class="mode-btn ${inspTab === "active" ? "active" : ""}">В роботі (${activeItems.length})</button>
          <button type="button" id="ins-tab-done" class="mode-btn ${inspTab === "done" ? "active" : ""}">Виконано (${doneItems.length})</button>
        </div>
        <div>
          <span class="muted">Інспектор: <strong>${esc(myName)}</strong></span>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${inspTab === "done" ? "Виконані виклики по АКБ" : "Виклики по АКБ в роботі"} — ${esc(myName)} (${visibleItems.length})</h2>
        </div>
        ${visibleItems.length ? `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>№ об'єкта</th>
                  <th>Назва</th>
                  <th>Прилад</th>
                  <th>Адреса</th>
                  <th>Дата</th>
                  <th>Час</th>
                  <th>Статус</th>
                  <th>Дії</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        ` : `<p class="muted">${inspTab === "done" ? "Виконаних викликів по АКБ ще немає." : "Активних викликів по АКБ немає."}</p>`}
      </section>
    `;

    document.getElementById("ins-tab-active").onclick = () => { inspTab = "active"; renderInspectorCabinet(); };
    document.getElementById("ins-tab-done").onclick = () => { inspTab = "done"; renderInspectorCabinet(); };

    main.querySelectorAll(".view-akb-obj").forEach((btn) => {
      btn.onclick = () => openObjectModal(btn.dataset.num, btn.dataset.obj, btn.dataset.addr);
    });

    main.querySelectorAll(".chg-akb-status").forEach((sel) => {
      sel.onchange = () => {
        const target = (memState.akbCalls || []).find((x) => x.id === sel.dataset.id);
        if (!target) return;
        target.status = sel.value;
        target.inspector = target.inspector || myName;
        target.rev = Date.now();
        saveState(target.date || todayISO());
        renderInspectorCabinet();
      };
    });
  }

  function computeOperationalAnalysis(targetDate) {
    const shiftAlarms = memState.alarms.filter((a) => isInShiftWindow(a, targetDate, 23));
    const keys = [
      "total_gz", "os_alarms", "kts_alarms", "apt_alarms", "drill_alarms", "demo_nop",
      "detained_111", "acc_kts_112", "other_113", "false_12", "ops_121", "tel_122",
      "gsm_123", "power_124", "client_125", "weak_126", "glass_127", "transport_128",
      "wind_129", "other_1210", "unknown_1211", "repeat_alarms"
    ];
    const matrix = {};
    keys.forEach((k) => {
      matrix[k] = {};
      ANALYSIS_REGIONS.forEach((r) => { matrix[k][r] = 0; });
    });
    const dayObjCounts = new Map();
    shiftAlarms.forEach((a) => {
      if (norm(a.obj)) {
        const dk = `${resolveRegionForAlarm(a)}__${norm(a.obj)}`;
        dayObjCounts.set(dk, (dayObjCounts.get(dk) || 0) + 1);
      }
    });
    shiftAlarms.forEach((a) => {
      const reg = resolveRegionForAlarm(a);
      const tNorm = norm(a.type), rNorm = norm(a.triggerReason), nNorm = norm(a.note);
      const allText = `${tNorm} ${rNorm} ${nNorm}`;
      const isApt = isApartmentText(`${a.obj || ""} ${a.address || ""} ${a.note || ""}`);
      const isKts = allText.includes("ктс") || tNorm.includes("натиснення");
      const isDrill = tNorm.includes("тренуван") || rNorm.includes("учбов") || allText.includes("учбов");
      const isDemo = tNorm.includes("демонстрац") || rNorm.includes("демонстрац") || allText.includes("ноп");
      const isDetained = tNorm.includes("затриман") || rNorm.includes("затриман");
      const isPower = tNorm.includes("знеструм") || rNorm.includes("живлен") || rNorm.includes("світл") || allText.includes("електроенерг");
      const isGsm = tNorm.includes("зв'язку") || tNorm.includes("звязку") || rNorm.includes("зв'язок") || rNorm.includes("зв'язку") || allText.includes("gsm") || allText.includes("gprs");
      const isClient = tNorm.includes("замовник");
      const isTech = tNorm.includes("технічн") || tNorm.includes("хибн") || rNorm.includes("випадк") || rNorm.includes("розібрались") || rNorm.includes("причина не встановлена") || rNorm.includes("невдале закриття") || rNorm.includes("відкрили не зняли") || rNorm.includes("тварин");
      const isFalse = isTech || isPower || isGsm || isClient || tNorm.includes("хибн");

      matrix.total_gz[reg]++;
      if (isApt) matrix.apt_alarms[reg]++;
      else if (isKts) matrix.kts_alarms[reg]++;
      else matrix.os_alarms[reg]++;
      if (isDrill) matrix.drill_alarms[reg]++;
      if (isDemo) matrix.demo_nop[reg]++;
      if (isDetained) matrix.detained_111[reg]++;
      if (isKts && (rNorm.includes("випадк") || tNorm.includes("демонстрац") || !rNorm)) matrix.acc_kts_112[reg]++;
      if (rNorm.includes("розібрались") || rNorm.includes("причина не встановлена") || rNorm.includes("невдале закриття") || rNorm.includes("відкрили не зняли") || rNorm.includes("тварин")) matrix.other_113[reg]++;
      if (isFalse) {
        matrix.false_12[reg]++;
        if (isTech) matrix.ops_121[reg]++;
        if (allText.includes("телефон") || allText.includes("атс")) matrix.tel_122[reg]++;
        if (isGsm) matrix.gsm_123[reg]++;
        if (isPower) matrix.power_124[reg]++;
        if (isClient) matrix.client_125[reg]++;
        if (allText.includes("укріплен")) matrix.weak_126[reg]++;
        if (allText.includes("скла") || allText.includes("розбит")) matrix.glass_127[reg]++;
        if (allText.includes("транспорт") || allText.includes("літак") || allText.includes("салют")) matrix.transport_128[reg]++;
        if (allText.includes("вітер")) matrix.wind_129[reg]++;
        if (rNorm.includes("тварин") || rNorm.includes("невдале закриття") || rNorm.includes("відкрили не зняли")) matrix.other_1210[reg]++;
        if (rNorm.includes("причина не встановлена")) matrix.unknown_1211[reg]++;
      }
    });
    dayObjCounts.forEach((cnt, dk) => {
      if (cnt >= 2) {
        const reg = dk.split("__")[0];
        if (matrix.repeat_alarms[reg] !== undefined) matrix.repeat_alarms[reg] += (cnt - 1);
      }
    });
    return matrix;
  }

  function renderDutyCabinet() {
    if (!session || session.role !== "duty") return;
    const matrix = computeOperationalAnalysis(opDate);
    const rt = computeResponseTimeTable(opDate);
    const pDate = prevISO(opDate);

    const rowsSpec = [
      { key: "total_gz", label: "Загальна кількість виїздів ГЗ", cls: "sec-row" },
      { key: "os_alarms", label: "з них по сигналах \"Тривога\" ОС", cls: "sub-row" },
      { key: "kts_alarms", label: "з них по сигналах \"Тривога\" КТС", cls: "sub-row" },
      { key: "apt_alarms", label: "з них по сигналах \"Тривога\" квартири", cls: "sub-row" },
      { key: "drill_alarms", label: "учбова \"Тривога\"", cls: "sub-row" },
      { key: "demo_nop", label: "виїзди на об'єкти НОП / демонстраційні", cls: "sub-row" },
      { key: "detained_111", label: "затримано порушників", cls: "sub-row" },
      { key: "acc_kts_112", label: "випадкове натиснення КТС", cls: "sub-row" },
      { key: "other_113", label: "інші (з розшифровкою)", cls: "sub-row" },
      { key: "false_12", label: "Загальна кількість хибних спрацювань", cls: "sec-row" },
      { key: "ops_121", label: "з них по причині ОПС", cls: "sub-row" },
      { key: "tel_122", label: "несправність телефонних ліній, АТС", cls: "sub-row" },
      { key: "gsm_123", label: "відсутність покриття GSM, GPRS (немає зв'язку)", cls: "sub-row" },
      { key: "power_124", label: "відключення електроенергії", cls: "sub-row" },
      { key: "client_125", label: "з вини замовника", cls: "sub-row" },
      { key: "weak_126", label: "незадовільна технічна укріпленість", cls: "sub-row" },
      { key: "glass_127", label: "розбиття скла", cls: "sub-row" },
      { key: "transport_128", label: "проїзд транспорту, пролітання літаків, салют", cls: "sub-row" },
      { key: "wind_129", label: "сильний вітер", cls: "sub-row" },
      { key: "other_1210", label: "інші причини (з розшифровкою)", cls: "sub-row" },
      { key: "unknown_1211", label: "причина не встановлена", cls: "sub-row" },
      { key: "repeat_alarms", label: "повторні спрацювання", cls: "sub-row" }
    ];

    const activeSlot = normalizeSlotCode(dutyOutageSlot);
    const rec = getOutageSlotRecord(opDate, activeSlot);

    main.innerHTML = `
      <section class="card context-bar">
        <div class="mode-switch">
          <button type="button" id="d-tab-analysis" class="mode-btn ${dutyTab === "analysis" ? "active" : ""}">Оперативний аналіз та реагування</button>
          <button type="button" id="d-tab-outages" class="mode-btn ${dutyTab === "outages" ? "active" : ""}">Знеструмлення (3 год)</button>
        </div>
        <div class="date-box">
          <label class="muted"><strong>Дата:</strong></label>
          <input type="date" id="duty-date" value="${opDate}" />
          <button type="button" id="duty-today" class="btn btn-ghost btn-sm">Сьогодні</button>
        </div>
      </section>

      ${dutyTab === "analysis" ? `
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Оперативний аналіз спрацювань засобів ОПС за ${esc(opDate)} р.</h2>
              <span class="muted">Період: ${esc(pDate)} 23:00 — ${esc(opDate)} 23:00</span>
            </div>
            <button type="button" id="duty-dl-analysis" class="btn btn-primary btn-sm">Завантажити</button>
          </div>
          <div class="table-wrap">
            <table class="analysis-table">
              <thead>
                <tr>
                  <th class="col-reason">Причина спрацювань</th>
                  ${ANALYSIS_REGIONS.map((r) => `<th class="reg-head">${esc(r)}</th>`).join("")}
                  <th class="reg-head total-col">По області</th>
                </tr>
              </thead>
              <tbody>
                ${rowsSpec.map((row) => {
                  const regionVals = ANALYSIS_REGIONS.map((reg) => matrix[row.key][reg] || 0);
                  const oblastSum = regionVals.reduce((acc, v) => acc + v, 0);
                  return `
                    <tr class="${row.cls}">
                      <td class="col-reason">${esc(row.label)}</td>
                      ${regionVals.map((v) => `<td class="num-cell">${v}</td>`).join("")}
                      <td class="num-cell total-col">${oblastSum}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Час реагування нарядів за ${esc(opDate)} р. (хв)</h2>
              <span class="muted">Період: ${esc(pDate)} 08:00 — ${esc(opDate)} 08:00</span>
            </div>
            <button type="button" id="duty-dl-rt" class="btn btn-primary btn-sm">Завантажити</button>
          </div>
          <div class="table-wrap">
            <table class="rt-table">
              <thead>
                <tr>
                  <th class="rt-all-head">Всі</th>
                  <th>0-3</th>
                  <th>3-6</th>
                  <th>6-9</th>
                  <th>9-15</th>
                  <th>&gt;15</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="rt-all-val">${rt.all}</td>
                  <td class="rt-val">${rt.b0_3}</td>
                  <td class="rt-val">${rt.b3_6}</td>
                  <td class="rt-val">${rt.b6_9}</td>
                  <td class="rt-val">${rt.b9_15}</td>
                  <td class="rt-val">${rt.bOver15}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      ` : `
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">${esc(activeSlot)} — ${esc(opDate)}</h2>
            <button type="button" id="duty-save-slot" class="btn btn-primary btn-sm">Зберегти зміни</button>
          </div>
          <div class="slot-bar" style="margin-bottom:16px;">
            ${OUTAGE_SLOTS.map((sl) => {
              const sRec = getOutageSlotRecord(opDate, sl);
              return `<button type="button" class="slot-pill ${sl === activeSlot ? "active" : ""} ${hasSlotData(sRec) ? "filled" : ""}" data-dslot="${esc(sl)}">${esc(sl)}</button>`;
            }).join("")}
          </div>
          ${renderOutageEditorBlock("dde", "Знеструмлено по категоріях", rec.deenergized)}
          ${renderOutageEditorBlock("dnc", "Без зв'язку по категоріях", rec.noComms)}
          <div class="outage-footer-bar">
            <div class="date-box">
              <input type="date" id="duty-dl-date" value="${opDate}" />
              <button type="button" id="duty-dl-today" class="btn btn-ghost btn-sm">Сьогодні</button>
            </div>
            <button type="button" id="duty-dl-outage" class="btn btn-primary">Завантажити звіт</button>
          </div>
        </section>
      `}
    `;

    document.getElementById("d-tab-analysis").onclick = () => { dutyTab = "analysis"; renderDutyCabinet(); };
    document.getElementById("d-tab-outages").onclick = () => { dutyTab = "outages"; renderDutyCabinet(); };
    document.getElementById("duty-date").onchange = (e) => { opDate = e.target.value || todayISO(); renderDutyCabinet(); };
    document.getElementById("duty-today").onclick = () => { opDate = todayISO(); renderDutyCabinet(); };

    if (dutyTab === "analysis") {
      const dlAnBtn = document.getElementById("duty-dl-analysis");
      if (dlAnBtn) dlAnBtn.onclick = () => downloadDutyAnalysisTable(opDate, rowsSpec, matrix);
      const dlRtBtn = document.getElementById("duty-dl-rt");
      if (dlRtBtn) dlRtBtn.onclick = () => downloadDutyResponseTimeTable(opDate, rt);
    }

    if (dutyTab === "outages") {
      bindOutageEditorEvents(activeSlot);
      const dSaveBtn = document.getElementById("duty-save-slot");
      if (dSaveBtn) {
        dSaveBtn.onclick = () => {
          const blk = readOutageEditorBlocksFromDom();
          saveOutageSlotRecord(opDate, activeSlot, blk.deenergized, blk.noComms);
          renderDutyCabinet();
        };
      }
      main.querySelectorAll("[data-dslot]").forEach((btn) => {
        btn.onclick = () => {
          const blk = readOutageEditorBlocksFromDom();
          saveOutageSlotRecord(opDate, activeSlot, blk.deenergized, blk.noComms);
          dutyOutageSlot = btn.dataset.dslot;
          renderDutyCabinet();
        };
      });
      const dDlDate = document.getElementById("duty-dl-date");
      const dDlToday = document.getElementById("duty-dl-today");
      const dDlBtn = document.getElementById("duty-dl-outage");
      if (dDlDate) dDlDate.onchange = (e) => { opDate = e.target.value || todayISO(); renderDutyCabinet(); };
      if (dDlToday) dDlToday.onclick = () => { opDate = todayISO(); renderDutyCabinet(); };
      if (dDlBtn) {
        dDlBtn.onclick = () => {
          const blk = readOutageEditorBlocksFromDom();
          saveOutageSlotRecord(opDate, activeSlot, blk.deenergized, blk.noComms);
          downloadDayOutageReport((dDlDate && dDlDate.value) || opDate);
        };
      }
    }
  }

  function renderElectricianCabinet() {
    if (!session || session.role !== "electrician") return;
    const myName = resolveElectricianNameForAccount(session, memState);
    const allMyCalls = memState.calls.filter((c) => norm(c.elec) === norm(myName));

    const activeCalls = allMyCalls
      .filter((c) => c.status !== "Виконано")
      .sort((a, b) => String(a.dueDate || a.date).localeCompare(String(b.dueDate || b.date)) || String(a.time).localeCompare(String(b.time)));

    const archivedCalls = allMyCalls
      .filter((c) => c.status === "Виконано")
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.time).localeCompare(String(b.time)));

    const visibleCalls = elecTab === "archive" ? archivedCalls : activeCalls;

    const rowsHtml = visibleCalls.map((c) => {
      const catObj = findObjectByNum(c.objNum) || memState.objectsCatalog.find((o) => norm(o.name) === norm(c.obj));
      const dispNum = c.objNum || (catObj ? catObj.num : "—");
      const dispAddr = c.address || (catObj ? catObj.address : "—");

      return `
        <tr>
          <td><strong>${esc(dispNum)}</strong></td>
          <td>${esc(c.date)}</td>
          <td><strong>${esc(c.time)}</strong></td>
          <td>${dueBadge(c.dueDate, c.status)}</td>
          <td><strong>${esc(c.obj)}</strong></td>
          <td>${esc(dispAddr)}</td>
          <td>${esc(c.reason)}</td>
          <td><strong>${esc(c.elec)}</strong></td>
          <td>${statusBadge(c.status)}</td>
          <td>
            <div class="time-row">
              <button type="button" class="btn btn-ghost btn-sm view-obj-btn" data-num="${esc(c.objNum || "")}" data-obj="${esc(c.obj || "")}" data-addr="${esc(dispAddr || "")}">Деталі</button>
              <select class="status-select chg-status" data-id="${esc(c.id)}">
                <option value="Очікує" ${c.status === "Очікує" ? "selected" : ""}>Очікує</option>
                <option value="В роботі" ${c.status === "В роботі" ? "selected" : ""}>В роботі</option>
                <option value="Виконано" ${c.status === "Виконано" ? "selected" : ""}>Виконано</option>
              </select>
            </div>
          </td>
        </tr>`;
    }).join("");

    const cardsHtml = visibleCalls.map((c) => {
      const catObj = findObjectByNum(c.objNum) || memState.objectsCatalog.find((o) => norm(o.name) === norm(c.obj));
      const dispNum = c.objNum || (catObj ? catObj.num : "—");
      const dispAddr = c.address || (catObj ? catObj.address : "—");
      return `
        <div class="elec-call-card">
          <div class="elec-call-top">
            <div class="elec-call-title">${dispNum && dispNum !== "—" ? `№ ${esc(dispNum)} — ` : ""}${esc(c.obj)}</div>
            ${statusBadge(c.status)}
          </div>
          <div class="elec-call-meta">
            <div>
              <div class="elec-call-field-k">Дата / Час</div>
              <div class="elec-call-field-v">${esc(c.date)} • ${esc(c.time)}</div>
            </div>
            <div>
              <div class="elec-call-field-k">Виконати до</div>
              <div class="elec-call-field-v">${dueBadge(c.dueDate, c.status)}</div>
            </div>
            <div>
              <div class="elec-call-field-k">Адреса</div>
              <div class="elec-call-field-v">${esc(dispAddr)}</div>
            </div>
            <div>
              <div class="elec-call-field-k">Причина</div>
              <div class="elec-call-field-v">${esc(c.reason)}</div>
            </div>
          </div>
          <div class="elec-call-actions">
            <button type="button" class="btn btn-ghost view-obj-btn" data-num="${esc(c.objNum || "")}" data-obj="${esc(c.obj || "")}" data-addr="${esc(dispAddr || "")}">Деталі</button>
            <select class="status-select chg-status" data-id="${esc(c.id)}">
              <option value="Очікує" ${c.status === "Очікує" ? "selected" : ""}>Очікує</option>
              <option value="В роботі" ${c.status === "В роботі" ? "selected" : ""}>В роботі</option>
              <option value="Виконано" ${c.status === "Виконано" ? "selected" : ""}>Виконано</option>
            </select>
          </div>
        </div>`;
    }).join("");

    const emptyMsg = elecTab === "archive"
      ? "В архіві ще немає виконаних об'єктів."
      : "Активних призначених викликів немає.";

    main.innerHTML = `
      <section class="card context-bar">
        <div class="mode-switch">
          <button type="button" id="e-tab-active" class="mode-btn ${elecTab === "active" ? "active" : ""}">Поточні (${activeCalls.length})</button>
          <button type="button" id="e-tab-archive" class="mode-btn ${elecTab === "archive" ? "active" : ""}">Архів виконаних (${archivedCalls.length})</button>
        </div>
        <div>
          <span class="muted">Електрик: <strong>${esc(myName)}</strong></span>
        </div>
      </section>
      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${elecTab === "archive" ? "Архів виконаних об'єктів" : "Мої виклики"} — ${esc(myName)} (${visibleCalls.length})</h2>
        </div>
        ${visibleCalls.length ? `
          <div class="table-wrap elec-desktop-table">
            <table>
              <thead><tr><th>№</th><th>Дата</th><th>Час</th><th>До</th><th>Об'єкт</th><th>Адреса</th><th>Причина</th><th>Електрик</th><th>Статус</th><th>Дії</th></tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
          <div class="elec-mobile-list">${cardsHtml}</div>
        ` : `<p class="muted">${emptyMsg}</p>`}
      </section>
    `;

    document.getElementById("e-tab-active").onclick = () => { elecTab = "active"; renderElectricianCabinet(); };
    document.getElementById("e-tab-archive").onclick = () => { elecTab = "archive"; renderElectricianCabinet(); };

    main.querySelectorAll(".view-obj-btn").forEach((b) => { b.onclick = () => openObjectModal(b.dataset.num, b.dataset.obj, b.dataset.addr); });
    main.querySelectorAll(".chg-status").forEach((sel) => {
      sel.onchange = () => {
        const item = memState.calls.find((x) => x.id === sel.dataset.id);
        if (!item) return;
        item.elec = myName;
        item.status = sel.value;
        item.rev = Date.now();
        saveState(item.date);
        renderElectricianCabinet();
      };
    });
  }

  function renderOutageEditorBlock(prefix, title, blkData) {
    const rowsHtml = OUTAGE_REGIONS.map((reg) => {
      const rowObj = (blkData && blkData[reg]) || emptyCategoryRow();
      const rSum = sumRegionRow(rowObj);
      return `
        <tr data-reg="${esc(reg)}">
          <td>${esc(reg)}</td>
          <td class="outage-sum-cell" id="${prefix}-rsum-${esc(reg)}">${rSum}</td>
          ${OUTAGE_CATS.map((c) => `
            <td>
              <input
                type="number"
                min="0"
                step="1"
                class="outage-cat-input"
                data-prefix="${prefix}"
                data-reg="${esc(reg)}"
                data-cat="${c.key}"
                value="${Number(rowObj[c.key]) || 0}"
              />
            </td>
          `).join("")}
        </tr>
      `;
    }).join("");

    return `
      <div style="margin-bottom:16px;">
        <div class="muted" style="font-weight:800;color:var(--text);margin-bottom:8px;">${esc(title)}</div>
        <div class="table-wrap">
          <table class="outage-cat-table">
            <thead>
              <tr>
                <th>Територія</th>
                <th>Всього</th>
                ${OUTAGE_CATS.map((c) => `<th>${esc(c.label)}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
              <tr class="outage-total-row">
                <td>Всього</td>
                <td class="outage-sum-cell" id="${prefix}-grand">0</td>
                ${OUTAGE_CATS.map((c) => `<td id="${prefix}-csum-${c.key}">0</td>`).join("")}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function getEditorPrefixes() {
    if (main.querySelector('.outage-cat-input[data-prefix="dde"]')) return ["dde", "dnc"];
    return ["de", "nc"];
  }

  function recalcOutageEditorTotals() {
    getEditorPrefixes().forEach((prefix) => {
      const catTotals = {};
      OUTAGE_CATS.forEach((c) => { catTotals[c.key] = 0; });
      let grand = 0;

      OUTAGE_REGIONS.forEach((reg) => {
        let rSum = 0;
        OUTAGE_CATS.forEach((c) => {
          const inp = main.querySelector(`.outage-cat-input[data-prefix="${prefix}"][data-reg="${reg}"][data-cat="${c.key}"]`);
          const val = Math.max(0, parseInt(inp && inp.value, 10) || 0);
          rSum += val;
          catTotals[c.key] += val;
        });
        grand += rSum;
        const rCell = document.getElementById(`${prefix}-rsum-${reg}`);
        if (rCell) rCell.textContent = String(rSum);
      });

      OUTAGE_CATS.forEach((c) => {
        const cCell = document.getElementById(`${prefix}-csum-${c.key}`);
        if (cCell) cCell.textContent = String(catTotals[c.key]);
      });
      const gCell = document.getElementById(`${prefix}-grand`);
      if (gCell) gCell.textContent = String(grand);
    });
  }

  function readOutageEditorBlocksFromDom() {
    const [p1, p2] = getEditorPrefixes();
    const readBlk = (prefix) => {
      const blk = emptyBlockData();
      OUTAGE_REGIONS.forEach((reg) => {
        OUTAGE_CATS.forEach((c) => {
          const inp = main.querySelector(`.outage-cat-input[data-prefix="${prefix}"][data-reg="${reg}"][data-cat="${c.key}"]`);
          blk[reg][c.key] = Math.max(0, parseInt(inp && inp.value, 10) || 0);
        });
      });
      return blk;
    };
    return { deenergized: readBlk(p1), noComms: readBlk(p2) };
  }

  function bindOutageEditorEvents(slotCode) {
    main.querySelectorAll(".outage-cat-input").forEach((inp) => {
      inp.oninput = () => {
        recalcOutageEditorTotals();
        const blk = readOutageEditorBlocksFromDom();
        saveOutageSlotRecord(opDate, slotCode, blk.deenergized, blk.noComms);
      };
    });
    recalcOutageEditorTotals();
  }

  function mountTopSwitchWithRoundButton(activeTab, dayAlarms, dayCalls, dayAkb = []) {
    const switchEl = document.getElementById("top-mode-switch");
    if (!switchEl) return;
    switchEl.innerHTML = `
      <button type="button" id="m-alarms" class="mode-btn ${activeTab === "alarms" ? "active" : ""}">База спрацювань (${dayAlarms.length})</button>
      <button type="button" id="m-calls" class="mode-btn ${activeTab === "calls" ? "active" : ""}">Виклики електриків (${dayCalls.length})</button>
      <button type="button" id="m-akb" class="mode-btn ${activeTab === "akb" ? "active" : ""}">АКБ (${dayAkb.length})</button>
    `;
    const roundBtn = createRoundTableButton(activeTab === "outages3h", () => {
      opMode = activeTab === "outages3h" ? "alarms" : "outages3h";
      renderOperator();
    });
    switchEl.appendChild(roundBtn);

    document.getElementById("m-alarms").onclick = () => { opMode = "alarms"; renderOperator(); };
    document.getElementById("m-calls").onclick = () => { opMode = "calls"; renderOperator(); };
    document.getElementById("m-akb").onclick = () => { opMode = "akb"; renderOperator(); };
  }

  function renderOutage3hOperatorView(dayAlarms, dayCalls, dayAkb = []) {
    const currentSlot = normalizeSlotCode(outageSlot);
    const rec = getOutageSlotRecord(opDate, currentSlot);

    main.innerHTML = `
      <section class="card context-bar">
        <div id="top-mode-switch" class="mode-switch"></div>
        <div class="date-box">
          <label class="muted"><strong>Дата:</strong></label>
          <input type="date" id="op-date" value="${opDate}" />
          <button type="button" id="op-today" class="btn btn-ghost btn-sm">Сьогодні</button>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${esc(currentSlot)} — ${esc(opDate)}</h2>
        </div>

        <div class="slot-bar" style="margin-bottom:16px;">
          ${OUTAGE_SLOTS.map((sl) => {
            const sRec = getOutageSlotRecord(opDate, sl);
            return `<button type="button" class="slot-pill ${sl === currentSlot ? "active" : ""} ${hasSlotData(sRec) ? "filled" : ""}" data-oslot="${esc(sl)}">${esc(sl)}</button>`;
          }).join("")}
        </div>

        ${renderOutageEditorBlock("de", "Знеструмлено по категоріях", rec.deenergized)}
        ${renderOutageEditorBlock("nc", "Без зв'язку по категоріях", rec.noComms)}

        <div class="outage-footer-bar">
          <div class="date-box">
            <input type="date" id="o3-dl-date" value="${opDate}" />
            <button type="button" id="o3-dl-today" class="btn btn-ghost btn-sm">Сьогодні</button>
          </div>
          <button type="button" id="o3-download-day" class="btn btn-primary">Завантажити звіт</button>
        </div>
      </section>
    `;

    mountTopSwitchWithRoundButton("outages3h", dayAlarms, dayCalls, dayAkb);
    document.getElementById("op-date").onchange = (e) => { opDate = e.target.value || todayISO(); renderOperator(); };
    document.getElementById("op-today").onclick = () => { opDate = todayISO(); renderOperator(); };

    const dlDateInput = document.getElementById("o3-dl-date");
    dlDateInput.onchange = (e) => {
      opDate = e.target.value || todayISO();
      renderOperator();
    };
    document.getElementById("o3-dl-today").onclick = () => {
      opDate = todayISO();
      renderOperator();
    };

    main.querySelectorAll("[data-oslot]").forEach((btn) => {
      btn.onclick = () => {
        const blk = readOutageEditorBlocksFromDom();
        saveOutageSlotRecord(opDate, currentSlot, blk.deenergized, blk.noComms);
        outageSlot = btn.dataset.oslot;
        renderOperator();
      };
    });

    bindOutageEditorEvents(currentSlot);

    document.getElementById("o3-download-day").onclick = () => {
      const blk = readOutageEditorBlocksFromDom();
      saveOutageSlotRecord(opDate, currentSlot, blk.deenergized, blk.noComms);
      const chosenDate = dlDateInput.value || opDate || todayISO();
      downloadDayOutageReport(chosenDate);
    };
  }

  function renderOperatorAkbTab(dayAlarms, dayCalls, dayAkb) {
    const opOpts = memState.operators.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join("");
    const inspOpts = `<option value="">— Усі інспектори —</option>` +
      (memState.inspectors || DEFAULT_INSPECTORS).map((i) => `<option value="${esc(i)}">${esc(i)}</option>`).join("");

    main.innerHTML = `
      <section class="card context-bar">
        <div id="top-mode-switch" class="mode-switch"></div>
        <div class="date-box">
          <label class="muted"><strong>Дата:</strong></label>
          <input type="date" id="op-date" value="${opDate}" />
          <button type="button" id="op-today" class="btn btn-ghost btn-sm">Сьогодні</button>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">Новий виклик по АКБ — ${esc(opDate)}</h2>
          <span class="muted">Введіть «№» — дані підтягнуться з бази або впишіть вручну</span>
        </div>
        <form id="f-akb" class="form-grid">
          <div class="field"><label>№ об'єкта</label><input type="text" id="akb-num" placeholder="Напр. 101" required /></div>
          <div class="field"><label>Прилад</label><input type="text" id="akb-dev" placeholder="Модель приладу" required /></div>
          <div class="field"><label>Адреса</label><input type="text" id="akb-addr" placeholder="Адреса об'єкта" required /></div>
          <div class="field"><label>Назва об'єкта</label><input type="text" id="akb-obj" placeholder="Назва об'єкта" required /></div>
          <div class="field"><label>Час</label><div class="time-row"><input type="time" id="akb-time" value="${nowHM()}" required /><button type="button" id="btn-now-akb" class="btn-now">Зараз</button></div></div>
          <div class="field"><label>Інспектор</label><select id="akb-insp">${inspOpts}</select></div>
          <div class="field"><label>Оператор</label><select id="akb-op">${opOpts}</select></div>
          <div class="field"><button type="submit" class="btn btn-primary btn-block">+ Додати виклик АКБ</button></div>
        </form>
      </section>

      <section class="card">
        <div class="card-header">
          <h3 class="card-title">Таблиця викликів по АКБ за ${esc(opDate)}</h3>
          <span class="muted">Записів: ${dayAkb.length}</span>
        </div>
        <div class="table-wrap">
          ${dayAkb.length ? `
            <table>
              <thead>
                <tr>
                  <th>№ об'єкта</th>
                  <th>Прилад</th>
                  <th>Адреса</th>
                  <th>Назва</th>
                  <th>Час</th>
                  <th>Інспектор</th>
                  <th>Статус</th>
                  <th>Оператор</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${dayAkb.map((item) => `
                  <tr>
                    <td><strong>${esc(item.objNum || "—")}</strong></td>
                    <td>${esc(item.device || "—")}</td>
                    <td>${esc(item.address || "—")}</td>
                    <td><strong>${esc(item.obj || "—")}</strong></td>
                    <td><strong>${esc(item.time || "—")}</strong></td>
                    <td>${esc(item.inspector || "—")}</td>
                    <td>${statusBadge(item.status || "В роботі")}</td>
                    <td>${esc(item.op || "—")}</td>
                    <td><button type="button" class="btn btn-danger btn-sm del-akb" data-id="${esc(item.id)}">✕</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          ` : `<p class="muted">Записів по АКБ за цю дату немає.</p>`}
        </div>
      </section>
    `;

    mountTopSwitchWithRoundButton("akb", dayAlarms, dayCalls, dayAkb);
    document.getElementById("op-date").onchange = (e) => { opDate = e.target.value || todayISO(); renderOperator(); };
    document.getElementById("op-today").onclick = () => { opDate = todayISO(); renderOperator(); };
    document.getElementById("btn-now-akb").onclick = () => { document.getElementById("akb-time").value = nowHM(); };

    const numEl = document.getElementById("akb-num");
    const devEl = document.getElementById("akb-dev");
    const addrEl = document.getElementById("akb-addr");
    const objEl = document.getElementById("akb-obj");

    numEl.oninput = () => {
      const found = findObjectByNum(numEl.value);
      if (found) {
        const { device } = resolveDeviceAndHub(found);
        if (device) devEl.value = device;
        if (found.address) addrEl.value = found.address;
        if (found.name) objEl.value = found.name;
      }
    };

    document.getElementById("f-akb").onsubmit = (e) => {
      e.preventDefault();
      if (!Array.isArray(memState.akbCalls)) memState.akbCalls = [];
      memState.akbCalls.push({
        id: "akb_" + Date.now(),
        rev: Date.now(),
        date: opDate,
        time: document.getElementById("akb-time").value || nowHM(),
        objNum: numEl.value.trim(),
        device: devEl.value.trim(),
        address: addrEl.value.trim(),
        obj: objEl.value.trim(),
        inspector: document.getElementById("akb-insp").value,
        op: document.getElementById("akb-op").value,
        status: "В роботі"
      });
      saveState(opDate);
      renderOperator();
    };

    main.querySelectorAll(".del-akb").forEach((btn) => {
      btn.onclick = () => {
        markDeleted(btn.dataset.id);
        memState.akbCalls = (memState.akbCalls || []).filter((x) => x.id !== btn.dataset.id);
        saveState(opDate);
        renderOperator();
      };
    });
  }

  function renderOperator() {
    if (!session || (session.role !== "operator" && session.role !== "admin")) return;
    const dayAlarms = memState.alarms.filter((a) => a.date === opDate);
    const dayCalls = memState.calls.filter((c) => c.date === opDate);
    const dayAkb = (memState.akbCalls || []).filter((k) => k.date === opDate);

    if (opMode === "outages3h") {
      renderOutage3hOperatorView(dayAlarms, dayCalls, dayAkb);
      return;
    }
    if (opMode === "akb") {
      renderOperatorAkbTab(dayAlarms, dayCalls, dayAkb);
      return;
    }

    const nrCounts = new Map();
    dayAlarms.forEach((a) => {
      const isGrpp = a.accepted === "ГРПП" || String(a.responseGroup || "").startsWith("ГРПП");
      if (!isGrpp && norm(a.obj)) nrCounts.set(norm(a.obj), (nrCounts.get(norm(a.obj)) || 0) + 1);
    });

    const opOpts = memState.operators.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join("");
    const elecOpts = `<option value="">— Не призначено —</option>` + memState.electricians.map((e) => `<option value="${esc(e)}">${esc(e)}</option>`).join("");
    const grpOpts = `<option value="">— Оберіть НР / ГРПП —</option>` + RESPONSE_GROUPS.map((g) => `<option value="${esc(g.code)}">${esc(g.code)}</option>`).join("");
    const alarmTypeNames = memState.alarmTypes.map((t) => t.name);
    const triggerReasonNames = [...(memState.triggerReasons || [])];
    const defaultType = alarmTypeNames[0] || "";
    const defaultReason = triggerReasonNames[0] || "";

    main.innerHTML = `
      <section class="card context-bar">
        <div id="top-mode-switch" class="mode-switch"></div>
        <div class="date-box">
          <label class="muted"><strong>Дата:</strong></label>
          <input type="date" id="op-date" value="${opDate}" />
          <button type="button" id="op-today" class="btn btn-ghost btn-sm">Сьогодні</button>
          <button type="button" id="export-day-btn" class="btn btn-primary btn-sm">Завантажити таблиці</button>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">${opMode === "alarms" ? `Нове спрацювання — ${opDate}` : `Новий виклик електрика — ${opDate}`}</h2>
          <span class="muted">Введіть «№» — дані підтягнуться автоматично; у списках можна обрати або вписати свій текст</span>
        </div>
        ${opMode === "alarms" ? `
          <form id="f-alarm" class="form-grid">
            <div class="field"><label>Час передачі</label><div class="time-row"><input type="time" id="a-tx" value="${nowHM()}" required /><button type="button" id="btn-now-tx" class="btn-now">Зараз</button></div></div>
            <div class="field"><label>Час прибуття</label><div class="time-row"><input type="time" id="a-arr" /><button type="button" id="btn-now-arr" class="btn-now">Зараз</button></div></div>
            <div class="field"><label>№ об'єкта</label><input type="text" id="a-num" placeholder="Напр. 101" /></div>
            <div class="field"><label>Назва об'єкта охорони</label><input type="text" id="a-obj" required /></div>
            <div class="field"><label>Місцезнаходження</label><input type="text" id="a-addr" /></div>
            <div class="field"><label>КТС / номер шлейфа</label><input type="text" id="a-loop" /></div>
            <div class="field"><label>Наряд / ГРПП</label><select id="a-grp">${grpOpts}</select></div>
            <div class="field"><label>Оператор</label><select id="a-op">${opOpts}</select></div>
            <div class="field"><label>Тип / причина</label><input type="text" id="a-type" placeholder="Оберіть або впишіть" /></div>
            <div class="field"><label>Причина спрацювання</label><input type="text" id="a-reason" placeholder="Оберіть або впишіть" /></div>
            <div class="field"><label>Примітка</label><input type="text" id="a-note" /></div>
            <div class="field"><button type="submit" class="btn btn-primary btn-block">+ Додати</button></div>
          </form>
        ` : `
          <form id="f-call" class="form-grid">
            <div class="field"><label>Час</label><div class="time-row"><input type="time" id="c-time" value="${nowHM()}" required /><button type="button" id="btn-now-call" class="btn-now">Зараз</button></div></div>
            <div class="field"><label>Виконати до</label><input type="date" id="c-due" value="${opDate}" required /></div>
            <div class="field"><label>№ об'єкта</label><input type="text" id="c-num" placeholder="Напр. 101" /></div>
            <div class="field"><label>Назва об'єкта охорони</label><input type="text" id="c-obj" required /></div>
            <div class="field"><label>Місцезнаходження</label><input type="text" id="c-addr" /></div>
            <div class="field"><label>Електрик</label><select id="c-elec">${elecOpts}</select></div>
            <div class="field"><label>Оператор</label><select id="c-op">${opOpts}</select></div>
            <div class="field"><label>Причина</label><input type="text" id="c-reason" required /></div>
            <div class="field"><label>Статус</label><select id="c-st"><option value="Очікує">Очікує</option><option value="В роботі">В роботі</option><option value="Виконано">Виконано</option></select></div>
            <div class="field"><button type="submit" class="btn btn-primary btn-block">+ Зафіксувати</button></div>
          </form>
        `}
        <div id="rep-banner" class="repeat-banner" hidden></div>
      </section>

      <section class="card">
        <div class="card-header">
          <h3 class="card-title">${opMode === "alarms" ? `Таблиця спрацювань за ${opDate}` : `Таблиця викликів електриків за ${opDate}`}</h3>
          <span class="muted">Записів: ${opMode === "alarms" ? dayAlarms.length : dayCalls.length}</span>
        </div>
        <div class="table-wrap">
          ${opMode === "alarms" ? renderAlarmsTable(dayAlarms, nrCounts) : renderCallsTable(dayCalls)}
        </div>
      </section>
    `;

    mountTopSwitchWithRoundButton(opMode, dayAlarms, dayCalls, dayAkb);
    document.getElementById("op-date").onchange = (e) => { opDate = e.target.value || todayISO(); renderOperator(); };
    document.getElementById("op-today").onclick = () => { opDate = todayISO(); renderOperator(); };
    document.getElementById("export-day-btn").onclick = () => downloadDateReport(opDate);

    const nowTxBtn = document.getElementById("btn-now-tx");
    if (nowTxBtn) nowTxBtn.onclick = () => { document.getElementById("a-tx").value = nowHM(); };
    const nowArrBtn = document.getElementById("btn-now-arr");
    if (nowArrBtn) nowArrBtn.onclick = () => { document.getElementById("a-arr").value = nowHM(); };
    const nowCallBtn = document.getElementById("btn-now-call");
    if (nowCallBtn) nowCallBtn.onclick = () => { document.getElementById("c-time").value = nowHM(); };

    if (opMode === "alarms") {
      const typeInput = document.getElementById("a-type");
      const reasonInput = document.getElementById("a-reason");
      enhanceComboInput(typeInput, alarmTypeNames, defaultType);
      enhanceComboInput(reasonInput, triggerReasonNames, defaultReason);

      const numEl = document.getElementById("a-num"), objEl = document.getElementById("a-obj"), addrEl = document.getElementById("a-addr"), loopEl = document.getElementById("a-loop"), grpEl = document.getElementById("a-grp"), ban = document.getElementById("rep-banner");
      const getAcceptedByGroup = () => (grpEl.value.startsWith("ГРПП") ? "ГРПП" : "НР");
      const checkRep = () => {
        const k = norm(objEl.value);
        const accVal = getAcceptedByGroup();
        const cnt = (!k || accVal === "ГРПП") ? 0 : (nrCounts.get(k) || 0);
        ban.hidden = cnt < 1;
        if (cnt >= 1) ban.textContent = `Увага: по цьому об'єкту за ${opDate} вже є виїздів НР: ${cnt}. Цей буде ${cnt + 1}-м (повторним).`;
      };
      numEl.oninput = () => {
        const found = findObjectByNum(numEl.value);
        if (found) {
          if (found.name) objEl.value = found.name;
          if (found.address) addrEl.value = found.address;
        }
        checkRep();
      };
      objEl.oninput = checkRep; grpEl.onchange = checkRep;

      document.getElementById("f-alarm").onsubmit = (e) => {
        e.preventDefault();
        const transmitTimeVal = document.getElementById("a-tx").value || nowHM();
        const arrivalTimeVal = document.getElementById("a-arr").value || "";
        const typeVal = typeInput.value.trim();
        const reasonVal = reasonInput.value.trim();
        const acceptedVal = getAcceptedByGroup();
        if (typeVal && !memState.alarmTypes.some((t) => norm(t.name) === norm(typeVal))) {
          memState.alarmTypes.push({ name: typeVal, col: "G" });
        }
        if (reasonVal && !(memState.triggerReasons || []).some((r) => norm(r) === norm(reasonVal))) {
          memState.triggerReasons.push(reasonVal);
        }
        memState.alarms.push({
          id: "a_" + Date.now(), rev: Date.now(), date: opDate, time: transmitTimeVal,
          transmitTime: transmitTimeVal, arrivalTime: arrivalTimeVal,
          responseGroup: grpEl.value,
          objNum: numEl.value.trim(), obj: objEl.value.trim(), address: addrEl.value.trim(), loop: loopEl.value.trim(),
          accepted: acceptedVal, op: document.getElementById("a-op").value, type: typeVal,
          triggerReason: reasonVal, note: document.getElementById("a-note").value.trim()
        });
        saveState(opDate); renderOperator();
      };
      main.querySelectorAll(".edit-a").forEach((b) => {
        b.onclick = () => openEditAlarmModal(b.dataset.id);
      });
      main.querySelectorAll(".del-a").forEach((b) => {
        b.onclick = () => { markDeleted(b.dataset.id); memState.alarms = memState.alarms.filter((x) => x.id !== b.dataset.id); saveState(opDate); renderOperator(); };
      });
    } else {
      const numEl = document.getElementById("c-num"), objEl = document.getElementById("c-obj"), addrEl = document.getElementById("c-addr");
      numEl.oninput = () => {
        const found = findObjectByNum(numEl.value);
        if (found) {
          if (found.name) objEl.value = found.name;
          if (found.address) addrEl.value = found.address;
        }
      };
      document.getElementById("f-call").onsubmit = (e) => {
        e.preventDefault();
        const chosenElec = document.getElementById("c-elec").value;
        memState.calls.push({
          id: "c_" + Date.now(), rev: Date.now(), date: opDate, time: document.getElementById("c-time").value || nowHM(),
          dueDate: document.getElementById("c-due").value || opDate, objNum: numEl.value.trim(), obj: objEl.value.trim(),
          address: addrEl.value.trim(), elec: chosenElec,
          op: document.getElementById("c-op").value, reason: document.getElementById("c-reason").value.trim(), status: document.getElementById("c-st").value
        });
        saveState(opDate); renderOperator();
      };
      main.querySelectorAll(".edit-c").forEach((b) => {
        b.onclick = () => openEditCallModal(b.dataset.id);
      });
      main.querySelectorAll(".del-c").forEach((b) => {
        b.onclick = () => { markDeleted(b.dataset.id); memState.calls = memState.calls.filter((x) => x.id !== b.dataset.id); saveState(opDate); renderOperator(); };
      });
    }
  }

  function renderAlarmsTable(items, nrCounts) {
    if (!items.length) return `<p class="muted">Записів немає.</p>`;
    const seen = new Map();
    return `<table><thead><tr><th>№ об'єкта</th><th>Назва об'єкта охорони</th><th>Місцезнаходження</th><th>Час передачі</th><th>Наряд / ГЗ</th><th>Час прибуття</th><th>Тип / причина</th><th>Причина спрацювання</th><th>КТС / номер шлейфа</th><th>Повтор</th><th>Оператор</th><th>Примітка</th><th></th></tr></thead><tbody>${
      items.map((a) => {
        const isGrpp = a.accepted === "ГРПП" || String(a.responseGroup || "").startsWith("ГРПП"), k = norm(a.obj);
        let badge = "—";
        if (!isGrpp && k) {
          const seq = (seen.get(k) || 0) + 1; seen.set(k, seq);
          if ((nrCounts.get(k) || 0) >= 2 && seq >= 2) badge = `<span class="badge-repeat">Повтор (${seq}-й)</span>`;
        }
        const catObj = findObjectByNum(a.objNum) || memState.objectsCatalog.find((o) => norm(o.name) === norm(a.obj));
        const transmitT = a.transmitTime || a.time || "—";
        const arrivalT = a.arrivalTime || "—";
        return `<tr><td><strong>${esc(a.objNum || (catObj && catObj.num) || "—")}</strong></td><td>${esc(a.obj)}</td><td>${esc(a.address || (catObj && catObj.address) || "—")}</td><td><strong>${esc(transmitT)}</strong></td><td>${a.responseGroup ? `<strong>${esc(a.responseGroup)}</strong>` : "—"}</td><td><strong>${esc(arrivalT)}</strong></td><td>${esc(a.type)}</td><td><strong>${esc(a.triggerReason || "—")}</strong></td><td>${esc(a.loop || "—")}</td><td>${badge}</td><td>${esc(a.op)}</td><td>${esc(a.note || "—")}</td><td><div style="display:inline-flex;gap:6px;align-items:center;"><button type="button" class="btn btn-ghost btn-sm edit-a" data-id="${esc(a.id)}" title="Редагувати запис">✎</button><button type="button" class="btn btn-danger btn-sm del-a" data-id="${esc(a.id)}" title="Видалити запис">✕</button></div></td></tr>`;
      }).join("")
    }</tbody></table>`;
  }

  function renderCallsTable(items) {
    if (!items.length) return `<p class="muted">Записів немає.</p>`;
    return `<table><thead><tr><th>№ об'єкта</th><th>Назва об'єкта охорони</th><th>Місцезнаходження</th><th>Час</th><th>До</th><th>Електрик</th><th>Причина</th><th>Статус</th><th>Оператор</th><th></th></tr></thead><tbody>${
      items.map((c) => {
        const catObj = findObjectByNum(c.objNum) || memState.objectsCatalog.find((o) => norm(o.name) === norm(c.obj));
        const elecCell = c.elec ? `<strong>${esc(c.elec)}</strong>` : `<span class="muted">Ще не взято</span>`;
        return `<tr><td><strong>${esc(c.objNum || (catObj && catObj.num) || "—")}</strong></td><td>${esc(c.obj)}</td><td>${esc(c.address || (catObj && catObj.address) || "—")}</td><td><strong>${esc(c.time)}</strong></td><td>${dueBadge(c.dueDate, c.status)}</td><td>${elecCell}</td><td>${esc(c.reason)}</td><td>${statusBadge(c.status)}</td><td>${esc(c.op)}</td><td><div style="display:inline-flex;gap:6px;align-items:center;"><button type="button" class="btn btn-ghost btn-sm edit-c" data-id="${esc(c.id)}" title="Редагувати виклик">✎</button><button type="button" class="btn btn-danger btn-sm del-c" data-id="${esc(c.id)}" title="Видалити виклик">✕</button></div></td></tr>`;
      }).join("")
    }</tbody></table>`;
  }

  function renderAdmin() {
    if (!session || session.role !== "admin") return;
    const inPeriod = (d) => (!fromDate || d >= fromDate) && (!toDate || d <= toDate);
    const alarms = memState.alarms.filter((a) => inPeriod(a.date));
    const calls = memState.calls.filter((c) => inPeriod(c.date));
    const colMap = new Map(memState.alarmTypes.map((t) => [t.name, t.col]));
    const byType = new Map(memState.alarmTypes.map((t) => [t.name, 0]));
    const cols = { D: 0, E: 0, F: 0, G: 0, I: 0, J: 0, K: 0 };
    const dayObj = new Map();
    let grppCount = 0;

    alarms.forEach((a) => {
      if (a.accepted === "ГРПП") { grppCount++; return; }
      byType.set(a.type, (byType.get(a.type) || 0) + 1);
      const c = colMap.get(a.type);
      if (c && cols[c] !== undefined) cols[c]++;
      if (norm(a.obj)) {
        const k = `${a.date}__${norm(a.obj)}`;
        dayObj.set(k, (dayObj.get(k) || 0) + 1);
      }
    });

    let repDispatches = 0, repObjects = 0;
    dayObj.forEach((cnt) => { if (cnt >= 2) { repObjects++; repDispatches += cnt - 1; } });

    const totalC = cols.D + cols.E + cols.F + cols.G + cols.J + cols.K;
    const elecSelectOpts = memState.electricians.map((e) => `<option value="${esc(e)}">${esc(e)}</option>`).join("");
    const allAccs = Array.isArray(accountsCache) ? accountsCache : [];
    const elecAccs = allAccs.filter((a) => a.role === "electrician");
    const inspAccs = allAccs.filter((a) => a.role === "inspector");

    main.innerHTML = `
      <section class="card context-bar">
        <div class="mode-switch">
          <button type="button" id="t-stats" class="mode-btn ${adminTab === "stats" ? "active" : ""}">Статистика та звіт (Рівненська обл.)</button>
          <button type="button" id="t-dir" class="mode-btn ${adminTab === "dir" ? "active" : ""}">Акаунти, причини та типи</button>
        </div>
        ${adminTab === "stats" ? `
          <div class="date-box">
            <span class="muted"><strong>З:</strong></span><input type="date" id="s-from" value="${fromDate}" />
            <span class="muted"><strong>По:</strong></span><input type="date" id="s-to" value="${toDate}" />
            <button type="button" id="s-clr" class="btn btn-ghost btn-sm">Увесь час</button>
            <button type="button" id="s-dl" class="btn btn-primary btn-sm">Завантажити таблиці</button>
          </div>` : ""}
      </section>

      ${adminTab === "stats" ? `
        <section class="card">
          <div class="card-header"><h2 class="card-title">Ключові показники</h2><span class="muted">Пропущено ГРПП: ${grppCount}</span></div>
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Всього виїздів НР (C)</div><div class="kpi-val">${totalC}</div></div>
            <div class="kpi-box"><div class="kpi-label">Повторних виїздів за добу</div><div class="kpi-val">${repDispatches}</div></div>
            <div class="kpi-box"><div class="kpi-label">Об'єктів із ≥ 2 виїздами/добу</div><div class="kpi-val">${repObjects}</div></div>
            <div class="kpi-box"><div class="kpi-label">Викликів електриків</div><div class="kpi-val">${calls.length}</div></div>
          </div>
        </section>
        <section class="card">
          <h3 class="card-title" style="margin-bottom:10px;">Зведена таблиця — УПО Рівненської обл. (C–K)</h3>
          <div class="table-wrap">
            <table><thead><tr><th>C. Всього НР</th><th>D. Реальні</th><th>E. Знестр./зв'язок</th><th>F. Замовник</th><th>G. Технічні/хибні</th><th>H. Повторні</th><th>I. Затримання</th><th>J. Тренування</th><th>K. Агресія рф</th></tr></thead>
            <tbody><tr><td><strong>${totalC}</strong></td><td><strong>${cols.D}</strong></td><td><strong>${cols.E}</strong></td><td><strong>${cols.F}</strong></td><td><strong>${cols.G}</strong></td><td><strong>${repDispatches}</strong> <span class="muted">(${repObjects})</span></td><td><strong>${cols.I}</strong></td><td><strong>${cols.J}</strong></td><td><strong>${cols.K}</strong></td></tr></tbody></table>
          </div>
        </section>
        <section class="card"><h3 class="card-title" style="margin-bottom:10px;">По типах спрацювань</h3><div class="table-wrap"><table><thead><tr><th>Тип</th><th>К-сть</th></tr></thead><tbody>${Array.from(byType.entries()).map(([k, v]) => `<tr><td>${esc(k)}</td><td><strong>${v}</strong></td></tr>`).join("")}</tbody></table></div></section>
      ` : `
        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Акаунти електриків (прив'язка до імені)</h3>
            <label class="muted" style="display:flex;align-items:center;gap:6px;cursor:pointer;">
              <input type="checkbox" id="auto-export-chk" ${memState.autoExportOnChange ? "checked" : ""} />
              Автоматично створювати файл звіту за дату при зміні записів
            </label>
          </div>
          <div class="form-grid" style="margin-bottom:14px;">
            <div class="field"><label>Прив'язаний електрик</label><select id="acc-elec-sel">${elecSelectOpts}</select></div>
            <div class="field"><label>Логін</label><input type="text" id="acc-elec-user" placeholder="Напр. elec2" /></div>
            <div class="field"><label>Пароль (мін. 8 символів)</label><input type="password" id="acc-elec-pass" autocomplete="new-password" /></div>
            <div class="field"><button type="button" id="add-elec-acc" class="btn btn-primary btn-block">+ Прив'язати акаунт</button></div>
          </div>
          <div id="acc-elec-msg" class="muted" style="margin-bottom:10px;"></div>
          <div class="table-wrap">
            <table><thead><tr><th>Прив'язаний електрик</th><th>Логін</th><th></th></tr></thead><tbody>${
              elecAccs.map((acc) => `<tr><td><strong>${esc(acc.boundName)}</strong></td><td><code>${esc(acc.u)}</code></td><td><button type="button" class="btn btn-danger btn-sm del-acc" data-u="${esc(acc.u)}">Видалити</button></td></tr>`).join("") || `<tr><td colspan="3" class="muted">${accountsCache === null ? "Завантаження…" : "Акаунтів електриків ще немає."}</td></tr>`
            }</tbody></table>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Акаунти інспекторів</h3>
          </div>
          <div class="form-grid" style="margin-bottom:14px;">
            <div class="field"><label>Прізвище / Ім'я інспектора</label><input type="text" id="acc-insp-name" placeholder="Напр. Коваленко" /></div>
            <div class="field"><label>Логін</label><input type="text" id="acc-insp-user" placeholder="Напр. Коваленко" /></div>
            <div class="field"><label>Пароль (мін. 8 символів)</label><input type="password" id="acc-insp-pass" autocomplete="new-password" /></div>
            <div class="field"><button type="button" id="add-insp-acc" class="btn btn-primary btn-block">+ Створити акаунт інспектора</button></div>
          </div>
          <div id="acc-insp-msg" class="muted" style="margin-bottom:10px;"></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Інспектор</th><th>Логін</th><th></th></tr></thead>
              <tbody>
                ${inspAccs.map((acc) => `
                  <tr>
                    <td><strong>${esc(acc.boundName)}</strong></td>
                    <td><code>${esc(acc.u)}</code></td>
                    <td><button type="button" class="btn btn-danger btn-sm del-insp-acc" data-u="${esc(acc.u)}">Видалити</button></td>
                  </tr>
                `).join("") || `<tr><td colspan="3" class="muted">${accountsCache === null ? "Завантаження…" : "Акаунтів інспекторів ще немає."}</td></tr>`}
              </tbody>
            </table>
          </div>
        </section>

        <section class="two-col">
          <div class="card">
            <h3 class="card-title" style="margin-bottom:10px;">Причини спрацювання</h3>
            <div class="inline-add"><input type="text" id="n-tr" placeholder="Нова причина спрацювання" /><button type="button" id="add-tr" class="btn btn-primary btn-sm">Додати</button></div>
            <div class="tag-list">${(memState.triggerReasons || []).map((r, i) => `<span class="tag-item">${esc(r)}<button type="button" class="tag-remove del-tr" data-i="${i}">×</button></span>`).join("")}</div>
          </div>
          <div class="card">
            <h3 class="card-title" style="margin-bottom:10px;">Типи спрацювань</h3>
            <div class="inline-add"><input type="text" id="n-tn" placeholder="Назва типу" /><select id="n-tc" style="max-width:210px;"><option value="D">D — Реальні</option><option value="E">E — Знестр./зв'язок</option><option value="F">F — Замовник</option><option value="G">G — Технічні/хибні</option><option value="I">I — Затримання</option><option value="J">J — Тренування</option><option value="K">K — Агресія рф</option></select><button type="button" id="add-t" class="btn btn-primary btn-sm">Додати</button></div>
            <div class="table-wrap"><table><thead><tr><th>Тип</th><th>Колонка</th><th></th></tr></thead><tbody>${memState.alarmTypes.map((t, i) => `<tr><td>${esc(t.name)}</td><td><strong>${esc(t.col)}</strong></td><td><button type="button" class="btn btn-danger btn-sm del-t" data-i="${i}">Видалити</button></td></tr>`).join("")}</tbody></table></div>
          </div>
        </section>
      `}
    `;

    document.getElementById("t-stats").onclick = () => { adminTab = "stats"; renderAdmin(); };
    document.getElementById("t-dir").onclick = () => { adminTab = "dir"; renderAdmin(); };

    if (adminTab === "stats") {
      document.getElementById("s-from").onchange = (e) => { fromDate = e.target.value; renderAdmin(); };
      document.getElementById("s-to").onchange = (e) => { toDate = e.target.value; renderAdmin(); };
      document.getElementById("s-clr").onclick = () => { fromDate = ""; toDate = ""; renderAdmin(); };
      document.getElementById("s-dl").onclick = () => downloadDateReport(toDate || fromDate || todayISO());
    } else {
      document.getElementById("auto-export-chk").onchange = (e) => { memState.autoExportOnChange = !!e.target.checked; saveState(); };
      if (accountsCache === null) refreshAccounts();
      document.getElementById("add-elec-acc").onclick = async () => {
        const elecName = resolveElectricianNameForAccount(document.getElementById("acc-elec-sel").value, memState);
        const u = document.getElementById("acc-elec-user").value.trim();
        const p = document.getElementById("acc-elec-pass").value;
        const msg = document.getElementById("acc-elec-msg");
        if (!elecName || !u || !p) { msg.textContent = "Оберіть електрика зі списку та заповніть логін і пароль."; return; }
        const r = await apiJson("/api/accounts", "POST", { u, p, role: "electrician", boundName: elecName });
        if (!r.ok) { msg.textContent = r.data.error || "Не вдалося створити акаунт."; return; }
        await refreshAccounts();
      };
      main.querySelectorAll(".del-acc").forEach((b) => {
        b.onclick = async () => {
          await apiJson("/api/accounts/delete", "POST", { u: b.dataset.u });
          await refreshAccounts();
        };
      });
      document.getElementById("add-insp-acc").onclick = async () => {
        const inspName = document.getElementById("acc-insp-name").value.trim();
        const u = document.getElementById("acc-insp-user").value.trim();
        const p = document.getElementById("acc-insp-pass").value;
        const msg = document.getElementById("acc-insp-msg");
        if (!inspName || !u || !p) {
          msg.textContent = "Заповніть ім'я/прізвище інспектора, логін і пароль.";
          return;
        }
        const r = await apiJson("/api/accounts", "POST", { u, p, role: "inspector", boundName: inspName });
        if (!r.ok) { msg.textContent = r.data.error || "Не вдалося створити акаунт."; return; }
        if (!Array.isArray(memState.inspectors)) memState.inspectors = [...DEFAULT_INSPECTORS];
        if (!memState.inspectors.some((x) => norm(x) === norm(inspName))) {
          memState.inspectors.push(inspName);
          saveState();
        }
        await refreshAccounts();
      };
      main.querySelectorAll(".del-insp-acc").forEach((b) => {
        b.onclick = async () => {
          await apiJson("/api/accounts/delete", "POST", { u: b.dataset.u });
          await refreshAccounts();
        };
      });
      document.getElementById("add-tr").onclick = () => {
        const v = document.getElementById("n-tr").value.trim();
        if (v && !(memState.triggerReasons || []).some((x) => norm(x) === norm(v))) {
          memState.triggerReasons.push(v);
          saveState(); renderAdmin();
        }
      };
      main.querySelectorAll(".del-tr").forEach((b) => {
        b.onclick = () => { memState.triggerReasons.splice(Number(b.dataset.i), 1); saveState(); renderAdmin(); };
      });
      document.getElementById("add-t").onclick = () => {
        const name = document.getElementById("n-tn").value.trim(), col = document.getElementById("n-tc").value;
        if (name) { memState.alarmTypes.push({ name, col }); saveState(); renderAdmin(); }
      };
      main.querySelectorAll(".del-t").forEach((b) => {
        b.onclick = () => { memState.alarmTypes.splice(Number(b.dataset.i), 1); saveState(); renderAdmin(); };
      });
    }
  }

  function persistSessionState(sessObj, shouldRemember) {
    // зберігаємо лише ім'я користувача для автопідстановки (без токенів і паролів)
    try {
      if (shouldRemember) {
        localStorage.setItem(REMEMBER_KEY, JSON.stringify({ remember: true, savedUser: sessObj.u || "" }));
      } else {
        localStorage.setItem(REMEMBER_KEY, JSON.stringify({ remember: false, savedUser: "" }));
      }
    } catch (_) {}
  }

  let loginBusy = false;
  async function handleLogin(e) {
    if (e) e.preventDefault();
    if (loginBusy) return;
    loginError.hidden = true;
    const u = document.getElementById("login-user").value.trim();
    const p = document.getElementById("login-pass").value;
    const keep = !!(rememberCheckbox && rememberCheckbox.checked);
    loginBusy = true;
    let data = null;
    try {
      const resp = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ u, p, remember: keep }),
        cache: "no-store"
      });
      try { data = await resp.json(); } catch (_) {}
      if (!resp.ok || !data || !data.ok || !data.session) {
        loginError.textContent = (data && data.error) || "Невірний логін або пароль.";
        loginError.hidden = false;
        return;
      }
    } catch (_) {
      loginError.textContent = "Сервер недоступний. Спробуйте пізніше.";
      loginError.hidden = false;
      return;
    } finally {
      loginBusy = false;
    }
    const found = data.session;
    // кеш попереднього користувача на цьому пристрої не використовуємо
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    memState = defaultState();
    window.memState = memState;
    session = {
      u: found.u,
      role: found.role,
      label: found.label,
      electricianName: found.electricianName || "",
      inspectorName: found.inspectorName || ""
    };
    memSession = session;
    persistSessionState(session, keep);
    adminView = found.role === "admin" ? "admin" : "operator";
    dutyTab = "analysis";
    elecTab = "active";
    inspTab = "active";
    outageSlot = current3hSlot();
    dutyOutageSlot = current3hSlot();
    loginForm.reset();
    if (keep) document.getElementById("login-user").value = found.u;
    renderApp();
    loadStateFromServer(true);
  }

  if (rememberCheckbox) {
    rememberCheckbox.addEventListener("change", () => {
      const keep = !!rememberCheckbox.checked;
      try {
        if (!keep) {
          localStorage.removeItem(SESSION_KEY);
          localStorage.setItem(REMEMBER_KEY, JSON.stringify({ remember: false, savedUser: "" }));
        } else if (session) persistSessionState(session, true);
      } catch (_) {}
    });
  }

  loginForm.addEventListener("submit", handleLogin);
  document.getElementById("logout-btn").addEventListener("click", async () => {
    try { await fetch("/api/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }); } catch (_) {}
    forceLogout();
  });
  const pwdBtn = document.getElementById("pwd-btn");
  if (pwdBtn) {
    pwdBtn.addEventListener("click", async () => {
      const oldPw = window.prompt("Поточний пароль:");
      if (oldPw === null) return;
      const newPw = window.prompt("Новий пароль (мінімум 8 символів):");
      if (newPw === null) return;
      if (newPw.length < 8) { window.alert("Пароль має містити щонайменше 8 символів."); return; }
      const again = window.prompt("Повторіть новий пароль:");
      if (again !== newPw) { window.alert("Паролі не збігаються."); return; }
      const r = await apiJson("/api/password", "POST", { old: oldPw, new: newPw });
      window.alert(r.ok ? "Пароль змінено." : (r.data.error || "Не вдалося змінити пароль."));
    });
  }
  document.querySelectorAll(".theme-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.themeVal, true));
  });

  // Запуск: сторінка входу; якщо є дійсна серверна сесія (cookie) — відновлюємо її.
  renderApp();
  (async () => {
    try {
      const resp = await fetch("/api/me", { cache: "no-store" });
      if (!resp.ok) return;
      const data = await resp.json();
      if (!data || !data.ok || !data.session) return;
      const s = data.session;
      session = { u: s.u, role: s.role, label: s.label, electricianName: s.electricianName || "", inspectorName: s.inspectorName || "" };
      memSession = session;
      adminView = s.role === "admin" ? "admin" : "operator";
      loadState();
      renderApp();
      loadStateFromServer(true);
    } catch (_) {}
  })();
})();