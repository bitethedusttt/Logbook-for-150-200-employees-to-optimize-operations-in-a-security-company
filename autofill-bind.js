(() => {
  function normKey(val) {
    const s = String(val ?? "")
      .replace(/[\s\u00A0]+/g, "")
      .trim()
      .toLowerCase();
    if (!s) return "";
    if (/^0+$/.test(s)) return "0";
    return s.replace(/^0+(?=\d)/, "");
  }

  function getCatalogArray() {
    if (Array.isArray(window.memState?.objectsCatalog)) return window.memState.objectsCatalog;
    if (Array.isArray(window.objectsCatalog)) return window.objectsCatalog;
    return [];
  }

  function findRecord(rawNum) {
    if (typeof window.findObjectByNum === "function") {
      const direct = window.findObjectByNum(rawNum);
      if (direct) return direct;
    }
    const key = normKey(rawNum);
    if (!key) return null;
    const cat = getCatalogArray();
    return (
      cat.find((o) => o && normKey(o.num) === key) ||
      cat.find((o) => o && normKey(o.code) === key) ||
      null
    );
  }

  function removeLegacyInfoBoxes() {
    document.querySelectorAll('[id^="obj-info-"]').forEach((el) => el.remove());
  }

  function setMatchState(inputEl, state) {
    if (!inputEl) return;
    inputEl.dataset.objMatch = state;
    if (state === "found") {
      inputEl.style.borderColor = "#16a34a";
      inputEl.style.backgroundColor = "rgba(22, 163, 74, 0.10)";
      inputEl.style.boxShadow = "0 0 0 2px rgba(22, 163, 74, 0.18)";
    } else if (state === "missing") {
      inputEl.style.borderColor = "#dc2626";
      inputEl.style.backgroundColor = "rgba(220, 38, 38, 0.10)";
      inputEl.style.boxShadow = "0 0 0 2px rgba(220, 38, 38, 0.18)";
    } else {
      inputEl.style.borderColor = "";
      inputEl.style.backgroundColor = "";
      inputEl.style.boxShadow = "";
    }
  }

  const GROUPS = [
    { numId: "a-num", nameId: "a-obj", addrId: "a-addr" },
    { numId: "ea-num", nameId: "ea-obj", addrId: "ea-addr" },
    { numId: "c-num", nameId: "c-obj", addrId: "c-addr" },
    { numId: "ec-num", nameId: "ec-obj", addrId: "ec-addr" },
    { numId: "akb-num", nameId: "akb-obj", addrId: "akb-addr", devId: "akb-dev" }
  ];

  function refreshGroup(grp) {
    removeLegacyInfoBoxes();
    const numEl = document.getElementById(grp.numId);
    if (!numEl) return;

    const rawNum = numEl.value.trim();
    if (!rawNum) {
      setMatchState(numEl, "empty");
      return;
    }

    const rec = findRecord(rawNum);
    if (!rec) {
      setMatchState(numEl, "missing");
      return;
    }

    setMatchState(numEl, "found");

    const nameEl = grp.nameId ? document.getElementById(grp.nameId) : null;
    const addrEl = grp.addrId ? document.getElementById(grp.addrId) : null;
    const devEl = grp.devId ? document.getElementById(grp.devId) : null;

    if (nameEl && rec.name) nameEl.value = rec.name;
    if (addrEl && rec.address) addrEl.value = rec.address;
    if (devEl && rec.device) devEl.value = rec.device;
  }

  function handleEvent(e) {
    const t = e.target;
    if (!t || !t.id) return;
    const grp = GROUPS.find((g) => g.numId === t.id);
    if (grp) refreshGroup(grp);
  }

  document.addEventListener("input", handleEvent);
  document.addEventListener("change", handleEvent);
  document.addEventListener("DOMContentLoaded", removeLegacyInfoBoxes);
})();