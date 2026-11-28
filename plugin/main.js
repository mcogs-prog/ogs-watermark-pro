const { app, core, action } = require("photoshop");
const { localFileSystem } = require("uxp").storage;

const SETTINGS_FILE = "ogs_watermark_v300_settings.json";
const GROUP_NAME = "OGŚ Watermark v3.0";

const I18N = {
  pl: {
    presets: "Presety", mode: "Tryb znaku wodnego", modeText: "Tekst", modeLogo: "Logo", modeBoth: "Tekst+Logo",
    line1: "Linia 1 (podpis / copyright)", line2: "Linia 2 ({YEAR} {DATE} {DOC})", font: "Czcionka", color: "Kolor",
    logoFile: "Plik logo (PNG / JPG / WEBP)", pickLogo: "Wybierz logo...", position: "Pozycja i układ",
    posTL: "↖ Lewy górny", posTR: "↗ Prawy górny", posBL: "↙ Lewy dolny", posBR: "↘ Prawy dolny", posC: "● Środek kadru",
    allCorners: "Wstaw we wszystkie 4 rogi", tileGrid: "Siatka kafelków po skosie", scale: "Skala (% szerokości)",
    margin: "Margines (%)", opacity: "Krycie (%)", angle: "Obrót / kąt (°)", security: "🛡 Ochrona i warstwa",
    grpLayer: "Grupuj w „OGŚ Watermark v3.0”", smartObj: "Konwertuj na Smart Object (ochrona)",
    microGrid: "Subtelna mikrosiatka ochronna", applyBtn: "Wstaw znak wodny (v3.0.0)", clearBtn: "Usuń warstwy OGŚ Watermark"
  },
  en: {
    presets: "Presets", mode: "Watermark mode", modeText: "Text", modeLogo: "Logo", modeBoth: "Text+Logo",
    line1: "Line 1 (signature / copyright)", line2: "Line 2 ({YEAR} {DATE} {DOC})", font: "Font", color: "Color",
    logoFile: "Logo file (PNG / JPG / WEBP)", pickLogo: "Choose logo...", position: "Position & layout",
    posTL: "↖ Top-Left", posTR: "↗ Top-Right", posBL: "↙ Bottom-Left", posBR: "↘ Bottom-Right", posC: "● Center",
    allCorners: "Place in all 4 corners", tileGrid: "Diagonal tile grid", scale: "Scale (% width)",
    margin: "Margin (%)", opacity: "Opacity (%)", angle: "Rotation angle (°)", security: "🛡 Protection & layer",
    grpLayer: "Group in \"OGŚ Watermark v3.0\"", smartObj: "Convert to Smart Object (protection)",
    microGrid: "Subtle protective micro-grid", applyBtn: "Apply Watermark (v3.0.0)", clearBtn: "Remove OGŚ Watermark layers"
  },
  lt: {
    presets: "Šablonai", mode: "Ženklo režimas", modeText: "Tekstas", modeLogo: "Logo", modeBoth: "Tekstas+Logo",
    line1: "1 eilutė (parašas / copyright)", line2: "2 eilutė ({YEAR} {DATE} {DOC})", font: "Šriftas", color: "Spalva",
    logoFile: "Logo failas (PNG / JPG / WEBP)", pickLogo: "Pasirinkti logo...", position: "Vieta ir išdėstymas",
    posTL: "↖ Viršus-kairė", posTR: "↗ Viršus-dešinė", posBL: "↙ Apačia-kairė", posBR: "↘ Apačia-dešinė", posC: "● Centras",
    allCorners: "Visi 4 kampai iš karto", tileGrid: "Įstrižas tinklelis", scale: "Mastelis (% pločio)",
    margin: "Paraštė (%)", opacity: "Nepermatomumas (%)", angle: "Pasukimas (°)", security: "🛡 Apsauga ir sluoksnis",
    grpLayer: "Grupuoti į „OGŚ Watermark v3.0“", smartObj: "Konvertuoti į Smart Object",
    microGrid: "Subtilus apsauginis mikrotinklelis", applyBtn: "Uždėti ženklą (v3.0.0)", clearBtn: "Pašalinti OGŚ Watermark sluoksnius"
  },
  de: {
    presets: "Vorlagen", mode: "Wasserzeichen-Modus", modeText: "Text", modeLogo: "Logo", modeBoth: "Text+Logo",
    line1: "Zeile 1 (Signatur / Copyright)", line2: "Zeile 2 ({YEAR} {DATE} {DOC})", font: "Schriftart", color: "Farbe",
    logoFile: "Logodatei (PNG / JPG / WEBP)", pickLogo: "Logo wählen...", position: "Position & Layout",
    posTL: "↖ Oben-Links", posTR: "↗ Oben-Rechts", posBL: "↙ Unten-Links", posBR: "↘ Unten-Rechts", posC: "● Mitte",
    allCorners: "Alle 4 Ecken", tileGrid: "Diagonales Raster", scale: "Größe (% Breite)",
    margin: "Rand (%)", opacity: "Deckkraft (%)", angle: "Drehung (°)", security: "🛡 Schutz & Ebene",
    grpLayer: "In „OGŚ Watermark v3.0“ gruppieren", smartObj: "In Smartobjekt konvertieren",
    microGrid: "Feines Schutz-Mikroraster", applyBtn: "Wasserzeichen anwenden (v3.0.0)", clearBtn: "OGŚ Watermark-Ebenen entfernen"
  }
};

const state = {
  lang: "pl", lightTheme: false, activeSlot: 1, mode: "text",
  line1: "© Waldemar A. Dylewski", line2: "", font: "Arial-BoldMT", colorMode: "#FFFFFF", customHex: "#FF6600",
  logoToken: "", logoName: "", pos: "BL", allCorners: false, tile: false,
  scale: 22, margin: 4, opacity: 85, angle: 0,
  groupWatermark: true, smartObject: false, microGrid: false,
  presets: { 1: null, 2: null, 3: null, 4: null }
};

function setStatus(msg) {
  const el = document.getElementById("statusBar");
  if (el) el.textContent = msg;
}

function getActiveHexColor() {
  if (state.colorMode === "custom") {
    const raw = (state.customHex || "#FFFFFF").trim();
    const clean = raw.startsWith("#") ? raw : "#" + raw;
    return /^#[0-9A-Fa-f]{6}$/.test(clean) ? clean.toUpperCase() : "#FFFFFF";
  }
  return state.colorMode;
}

function hexToRgbObj(hex) {
  const h = (hex || "#FFFFFF").replace("#", "");
  return {
    red: parseInt(h.substring(0, 2), 16) || 0,
    green: parseInt(h.substring(2, 4), 16) || 0,
    blue: parseInt(h.substring(4, 6), 16) || 0
  };
}

function expandDocTags(text, doc) {
  if (!text) return "";
  const now = new Date();
  const year = String(now.getFullYear());
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const docTitle = doc && doc.title ? doc.title.replace(/\.[^.]+$/, "") : "Document";
  return text
    .replace(/\{YEAR\}/gi, year)
    .replace(/\{DATE\}/gi, `${dd}.${mm}.${year}`)
    .replace(/\{DOC\}/gi, docTitle)
    .trim();
}

function snapshotPreset() {
  return {
    mode: state.mode, line1: state.line1, line2: state.line2,
    font: state.font, colorMode: state.colorMode, customHex: state.customHex,
    logoToken: state.logoToken, logoName: state.logoName,
    pos: state.pos, allCorners: state.allCorners, tile: state.tile,
    scale: state.scale, margin: state.margin, opacity: state.opacity, angle: state.angle,
    groupWatermark: state.groupWatermark, smartObject: state.smartObject, microGrid: state.microGrid
  };
}

function applyPresetData(p) {
  if (!p) return;
  Object.assign(state, {
    mode: p.mode || "text", line1: p.line1 ?? "© Waldemar A. Dylewski", line2: p.line2 ?? "",
    font: p.font || "Arial-BoldMT", colorMode: p.colorMode || "#FFFFFF", customHex: p.customHex || "#FF6600",
    logoToken: p.logoToken || "", logoName: p.logoName || "", pos: p.pos || "BL",
    allCorners: Boolean(p.allCorners), tile: Boolean(p.tile),
    scale: Number(p.scale ?? 22), margin: Number(p.margin ?? 4),
    opacity: Number(p.opacity ?? 85), angle: Number(p.angle ?? 0),
    groupWatermark: p.groupWatermark !== undefined ? Boolean(p.groupWatermark) : true,
    smartObject: Boolean(p.smartObject), microGrid: Boolean(p.microGrid)
  });
}

async function saveSettings() {
  try {
    const folder = await localFileSystem.getDataFolder();
    const file = await folder.createFile(SETTINGS_FILE, { overwrite: true });
    await file.write(JSON.stringify({
      lang: state.lang, lightTheme: state.lightTheme, activeSlot: state.activeSlot,
      current: snapshotPreset(), presets: state.presets
    }, null, 2));
  } catch (_) {}
}

async function loadSettings() {
  try {
    const folder = await localFileSystem.getDataFolder();
    const entry = await folder.getEntry(SETTINGS_FILE);
    if (!entry || !entry.isFile) return;
    const data = JSON.parse(await entry.read());
    if (data.lang && I18N[data.lang]) state.lang = data.lang;
    state.lightTheme = Boolean(data.lightTheme);
    if (data.presets) state.presets = Object.assign({ 1: null, 2: null, 3: null, 4: null }, data.presets);
    if (data.activeSlot >= 1 && data.activeSlot <= 4) state.activeSlot = data.activeSlot;
    if (data.current) applyPresetData(data.current);
  } catch (_) {}
}

function applyLanguageUi() {
  const dict = I18N[state.lang] || I18N.pl;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
  const saveWord = state.lang === "en" ? "Save" : (state.lang === "lt" ? "Saugoti" : (state.lang === "de" ? "Speichern" : "Zapisz"));
  const btnSave = document.getElementById("btnSavePreset");
  if (btnSave) btnSave.textContent = `${saveWord} P${state.activeSlot}`;
}

function syncUiFromState() {
  document.body.classList.toggle("light", state.lightTheme);
  const btnTheme = document.getElementById("btnTheme");
  if (btnTheme) btnTheme.textContent = state.lightTheme ? "🌙" : "☀";
  const selLang = document.getElementById("selLang");
  if (selLang) selLang.value = state.lang;
  applyLanguageUi();

  document.querySelectorAll(".btn-mode").forEach(b => {
    b.classList.toggle("active", b.dataset.mode === state.mode);
  });
  document.getElementById("textBoxGroup").style.display = (state.mode === "logo") ? "none" : "block";
  document.getElementById("logoBoxGroup").style.display = (state.mode === "text") ? "none" : "block";

  document.getElementById("txtLine1").value = state.line1;
  document.getElementById("txtLine2").value = state.line2;
  document.getElementById("selFont").value = state.font;
  document.getElementById("selColor").value = state.colorMode;
  document.getElementById("txtHex").value = state.customHex;
  document.getElementById("txtLogoName").textContent = state.logoName ? `✓ ${state.logoName}` : "—";

  document.querySelectorAll(".btn-pos").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.pos === state.pos && !state.allCorners && !state.tile);
  });
  document.querySelectorAll(".btn-preset").forEach(btn => {
    btn.classList.toggle("active", Number(btn.dataset.slot) === state.activeSlot);
  });

  document.getElementById("chkAllCorners").checked = state.allCorners;
  document.getElementById("chkTile").checked = state.tile;
  document.getElementById("sldScale").value = state.scale;
  document.getElementById("sldMargin").value = state.margin;
  document.getElementById("sldOpacity").value = state.opacity;
  document.getElementById("sldAngle").value = state.angle;

  document.getElementById("valScale").textContent = `${Math.round(state.scale)}%`;
  document.getElementById("valMargin").textContent = `${Math.round(state.margin)}%`;
  document.getElementById("valOpacity").textContent = `${Math.round(state.opacity)}%`;
  document.getElementById("valAngle").textContent = `${Math.round(state.angle)}°`;

  document.getElementById("chkGroupWatermark").checked = state.groupWatermark;
  document.getElementById("chkSmartObject").checked = state.smartObject;
  document.getElementById("chkMicroGrid").checked = state.microGrid;
}

function getLayerBox(layer) {
  const b = layer.boundsNoEffects || layer.bounds;
  const left = Number(b.left) || 0;
  const top = Number(b.top) || 0;
  const width = (b.width !== undefined ? Number(b.width) : (Number(b.right) - left)) || 100;
  const height = (b.height !== undefined ? Number(b.height) : (Number(b.bottom) - top)) || 30;
  return { left, top, width, height };
}

function computeTargetCoords(docW, docH, boxW, boxH, posKey, marginPct) {
  const mX = Math.round(docW * (marginPct / 100));
  const mY = Math.round(docH * (marginPct / 100));
  if (posKey === "C") {
    return { x: Math.round((docW - boxW) / 2), y: Math.round((docH - boxH) / 2) };
  }
  return {
    x: posKey.endsWith("R") ? Math.max(mX, docW - boxW - mX) : mX,
    y: posKey.startsWith("B") ? Math.max(mY, docH - boxH - mY) : mY
  };
}

async function moveLayerTo(layer, targetX, targetY) {
  const b = getLayerBox(layer);
  const dx = targetX - b.left;
  const dy = targetY - b.top;
  if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
    await layer.translate(dx, dy);
  }
}

async function scaleLayerToWidth(layer, targetWidthPx) {
  const b = getLayerBox(layer);
  const curW = Math.max(1, b.width);
  const pct = (targetWidthPx / curW) * 100;
  if (Math.abs(pct - 100) > 0.5) {
    await layer.scale(pct, pct);
  }
}

async function makeTextLayerBatchPlay(doc, text, fontSizePx, hexColor) {
  const rgb = hexToRgbObj(hexColor);
  const sizePt = Math.max(10, Math.round(fontSizePx * 72 / (doc.resolution || 72)));
  await action.batchPlay([
    {
      _obj: "make",
      _target: [{ _ref: "textLayer" }],
      using: {
        _obj: "textLayer",
        textKey: text,
        textClickPoint: {
          _obj: "paint",
          horizontal: { _unit: "percentUnit", _value: 50 },
          vertical: { _unit: "percentUnit", _value: 50 }
        },
        textStyleRange: [
          {
            _obj: "textStyleRange",
            from: 0,
            to: text.length,
            textStyle: {
              _obj: "textStyle",
              fontPostScriptName: state.font || "Arial-BoldMT",
              
              size: { _unit: "pointsUnit", _value: sizePt },
              color: { _obj: "RGBColor", red: rgb.red, grain: rgb.green, blue: rgb.blue }
            }
          }
        ]
      }
    }
  ], { synchronousExecution: true });
  return doc.activeLayers[0];
}

async function placeLogoFileAsLayer(doc, logoEntry) {
  const token = await localFileSystem.createSessionToken(logoEntry);
  await action.batchPlay([
    {
      _obj: "placeEvent",
      null: { _path: token, _kind: "local" },
      freeTransformCenterState: { _enum: "quadCenterState", _value: "QCSAverage" },
      offset: {
        _obj: "offset",
        horizontal: { _unit: "pixelsUnit", _value: 0 },
        vertical: { _unit: "pixelsUnit", _value: 0 }
      }
    }
  ], { synchronousExecution: true });
  return doc.activeLayers[0];
}

async function applyWatermark() {
  const doc = app.activeDocument;
  if (!doc) {
    setStatus("Brak otwartego dokumentu w Photoshopie.");
    return;
  }

  let logoEntry = null;
  if ((state.mode === "logo" || state.mode === "both") && state.logoToken) {
    try {
      logoEntry = await localFileSystem.getEntryForPersistentToken(state.logoToken);
    } catch (_) {
      logoEntry = null;
    }
  }
  if (state.mode === "logo" && !logoEntry) {
    setStatus("Wybierz najpierw plik logo (PNG / JPG / WEBP).");
    return;
  }

  setStatus("Wstawianie znaku wodnego...");

  await core.executeAsModal(async () => {
    const docW = doc.width;
    const docH = doc.height;
    const targetW = Math.max(40, Math.round(docW * (state.scale / 100)));
    const fontSizePx = Math.max(16, Math.round(targetW * 0.17));
    const l1 = expandDocTags(state.line1, doc);
    const l2 = expandDocTags(state.line2, doc);
    const fullText = l1 ? (l2 ? `${l1}\r${l2}` : l1) : "OGŚ Watermark PRO";
    const hexColor = getActiveHexColor();
    const createdLayers = [];

    if (state.microGrid) {
      const gridText = l1 || "PROTECTED • OGŚ";
      const microSize = Math.max(12, Math.round(docW * 0.015));
      const stepX = Math.max(200, Math.round(docW / 3));
      const stepY = Math.max(150, Math.round(docH / 4));
      for (let y = stepY; y < docH - 40; y += stepY) {
        for (let x = Math.round(docW * 0.06); x < docW - 120; x += stepX) {
          const mLayer = await makeTextLayerBatchPlay(doc, gridText, microSize, "#FFFFFF");
          await moveLayerTo(mLayer, x, y);
          await mLayer.rotate(-22);
          mLayer.opacity = 12;
          createdLayers.push(mLayer);
        }
      }
    }

    if (state.tile) {
      const tileAngle = Math.abs(state.angle) > 0.4 ? state.angle : -28;
      const stepX = Math.max(180, Math.round(targetW * 1.45));
      const stepY = Math.max(130, Math.round(docH / 4.5));
      for (let y = Math.round(docH * 0.08); y < docH - 30; y += stepY) {
        for (let x = Math.round(docW * 0.05); x < docW - 60; x += stepX) {
          if (state.mode === "logo" && logoEntry) {
            const lyr = await placeLogoFileAsLayer(doc, logoEntry);
            await scaleLayerToWidth(lyr, targetW * 0.75);
            await moveLayerTo(lyr, x, y);
            await lyr.rotate(tileAngle);
            lyr.opacity = Math.max(5, Math.min(100, Math.round(state.opacity)));
            createdLayers.push(lyr);
          } else {
            const lyr = await makeTextLayerBatchPlay(doc, fullText, fontSizePx * 0.9, hexColor);
            await moveLayerTo(lyr, x, y);
            await lyr.rotate(tileAngle);
            lyr.opacity = Math.max(5, Math.min(100, Math.round(state.opacity)));
            createdLayers.push(lyr);
          }
        }
      }
    } else {
      const positions = state.allCorners ? ["TL", "TR", "BL", "BR"] : [state.pos];
      for (const posKey of positions) {
        if (state.mode === "logo" && logoEntry) {
          const logoLyr = await placeLogoFileAsLayer(doc, logoEntry);
          await scaleLayerToWidth(logoLyr, targetW);
          const b = getLayerBox(logoLyr);
          const coords = computeTargetCoords(docW, docH, b.width, b.height, posKey, state.margin);
          await moveLayerTo(logoLyr, coords.x, coords.y);
          if (Math.abs(state.angle) > 0.4) await logoLyr.rotate(state.angle);
          logoLyr.opacity = Math.max(5, Math.min(100, Math.round(state.opacity)));
          createdLayers.push(logoLyr);
        } else if (state.mode === "both" && logoEntry) {
          const logoW = Math.max(24, Math.round(targetW * 0.26));
          const logoLyr = await placeLogoFileAsLayer(doc, logoEntry);
          await scaleLayerToWidth(logoLyr, logoW);

          const textLyr = await makeTextLayerBatchPlay(doc, fullText, fontSizePx, hexColor);
          const lb = getLayerBox(logoLyr);
          const tb = getLayerBox(textLyr);
          const gap = Math.max(10, Math.round(lb.width * 0.25));
          const totalW = lb.width + gap + tb.width;
          const totalH = Math.max(lb.height, tb.height);

          const coords = computeTargetCoords(docW, docH, totalW, totalH, posKey, state.margin);
          await moveLayerTo(logoLyr, coords.x, coords.y + (totalH - lb.height) / 2);
          await moveLayerTo(textLyr, coords.x + lb.width + gap, coords.y + (totalH - tb.height) / 2);

          logoLyr.opacity = Math.max(5, Math.min(100, Math.round(state.opacity)));
          textLyr.opacity = Math.max(5, Math.min(100, Math.round(state.opacity)));

          if (Math.abs(state.angle) > 0.4) {
            const pairGrp = await doc.createLayerGroup({ name: `WM_${posKey}`, fromLayers: [logoLyr, textLyr] });
            await pairGrp.rotate(state.angle);
            createdLayers.push(pairGrp);
          } else {
            createdLayers.push(logoLyr, textLyr);
          }
        } else {
          const textLyr = await makeTextLayerBatchPlay(doc, fullText, fontSizePx, hexColor);
          const tb = getLayerBox(textLyr);
          const coords = computeTargetCoords(docW, docH, tb.width, tb.height, posKey, state.margin);
          await moveLayerTo(textLyr, coords.x, coords.y);
          if (Math.abs(state.angle) > 0.4) await textLyr.rotate(state.angle);
          textLyr.opacity = Math.max(5, Math.min(100, Math.round(state.opacity)));
          createdLayers.push(textLyr);
        }
      }
    }

    if (state.groupWatermark && createdLayers.length > 0) {
      const group = await doc.createLayerGroup({ name: GROUP_NAME, fromLayers: createdLayers });
      if (state.smartObject) {
        doc.layers.forEach(l => { l.selected = false; });
        group.selected = true;
        await action.batchPlay([{ _obj: "newPlacedLayer" }], { synchronousExecution: true });
      }
    }
  }, { commandName: "OGŚ Watermark PRO v3.0.0" });

  await saveSettings();
  setStatus(`✓ Gotowe • OGŚ Watermark PRO v3.0.0 (${state.mode.toUpperCase()})`);
}

async function clearWatermarkLayers() {
  const doc = app.activeDocument;
  if (!doc) { setStatus("Brak otwartego dokumentu."); return; }
  await core.executeAsModal(async () => {
    const toDelete = doc.layers.filter(l => l.name && l.name.startsWith("OGŚ Watermark"));
    for (const l of toDelete) l.delete();
  }, { commandName: "Usuń warstwy OGŚ Watermark" });
  setStatus("Usunięto warstwy OGŚ Watermark.");
}

function wireEvents() {
  document.getElementById("selLang").addEventListener("change", async e => {
    state.lang = e.target.value; syncUiFromState(); await saveSettings();
  });
  document.getElementById("btnTheme").addEventListener("click", async () => {
    state.lightTheme = !state.lightTheme; syncUiFromState(); await saveSettings();
  });
  document.querySelectorAll(".btn-mode").forEach(b => {
    b.addEventListener("click", async () => {
      state.mode = b.dataset.mode; syncUiFromState(); await saveSettings();
    });
  });

  document.getElementById("txtLine1").addEventListener("input", e => { state.line1 = e.target.value; });
  document.getElementById("txtLine2").addEventListener("input", e => { state.line2 = e.target.value; });
  document.getElementById("selFont").addEventListener("change", e => { state.font = e.target.value; });
  document.getElementById("selColor").addEventListener("change", e => { state.colorMode = e.target.value; });
  document.getElementById("txtHex").addEventListener("input", e => { state.customHex = e.target.value; });

  document.getElementById("btnPickLogo").addEventListener("click", async () => {
    try {
      const file = await localFileSystem.getFileForOpening({ types: ["png", "jpg", "jpeg", "webp"] });
      if (!file) return;
      state.logoToken = localFileSystem.createPersistentToken(file);
      state.logoName = file.name;
      syncUiFromState(); await saveSettings();
      setStatus(`Logo: ${file.name}`);
    } catch (_) {}
  });

  document.querySelectorAll(".btn-pos").forEach(btn => {
    btn.addEventListener("click", () => {
      state.pos = btn.dataset.pos; state.allCorners = false; state.tile = false; syncUiFromState();
    });
  });

  document.getElementById("chkAllCorners").addEventListener("change", e => {
    state.allCorners = e.target.checked; if (state.allCorners) state.tile = false; syncUiFromState();
  });
  document.getElementById("chkTile").addEventListener("change", e => {
    state.tile = e.target.checked; if (state.tile) state.allCorners = false; syncUiFromState();
  });

  const bindRange = (id, key, suffix) => {
    document.getElementById(id).addEventListener("input", e => {
      state[key] = Number(e.target.value);
      const valEl = document.getElementById("val" + id.slice(3));
      if (valEl) valEl.textContent = `${Math.round(state[key])}${suffix}`;
    });
  };
  bindRange("sldScale", "scale", "%");
  bindRange("sldMargin", "margin", "%");
  bindRange("sldOpacity", "opacity", "%");
  bindRange("sldAngle", "angle", "°");

  document.getElementById("chkGroupWatermark").addEventListener("change", e => { state.groupWatermark = e.target.checked; });
  document.getElementById("chkSmartObject").addEventListener("change", e => { state.smartObject = e.target.checked; });
  document.getElementById("chkMicroGrid").addEventListener("change", e => { state.microGrid = e.target.checked; });

  document.querySelectorAll(".btn-preset").forEach(btn => {
    btn.addEventListener("click", async () => {
      const slot = Number(btn.dataset.slot);
      state.activeSlot = slot;
      if (state.presets[slot]) applyPresetData(state.presets[slot]);
      syncUiFromState(); await saveSettings();
      setStatus(`Preset P${slot}`);
    });
  });

  document.getElementById("btnSavePreset").addEventListener("click", async () => {
    state.presets[state.activeSlot] = snapshotPreset();
    await saveSettings();
    setStatus(`Zapisano P${state.activeSlot}`);
  });

  document.getElementById("btnApply").addEventListener("click", async () => {
    try {
      await applyWatermark();
    } catch (err) {
      setStatus("Błąd: " + (err && err.message ? err.message : String(err)));
    }
  });

  document.getElementById("btnClearMarks").addEventListener("click", async () => {
    try {
      await clearWatermarkLayers();
    } catch (err) {
      setStatus("Błąd: " + (err && err.message ? err.message : String(err)));
    }
  });
}

async function init() {
  wireEvents();
  await loadSettings();
  syncUiFromState();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}