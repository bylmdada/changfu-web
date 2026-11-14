/**
 * 長福會 — 互動與動態
 * 資料與渲染在 main.js；這裡只放互動。
 * 注意：sync-search-content.cjs 會在 VM 裡執行 main.js，所以這些程式碼刻意放在獨立檔案，
 * 不要搬進 main.js 的 top level。
 */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  /* ---------------------------------------------------------------
     1. 進場：字型就緒後才開始動畫，標題才不會在換字型時跳動
     --------------------------------------------------------------- */
  function initEntrance() {
    const go = () => requestAnimationFrame(() => document.documentElement.classList.add("is-ready"));
    if (document.fonts && document.fonts.ready) {
      Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 900))]).then(go);
    } else {
      go();
    }
  }

  /* ---------------------------------------------------------------
     2. 服務時段狀態點（週一至週五 08:00–17:00，台北時間）
        這是依一般服務時段計算，不代表國定假日當天的實際狀況。
     --------------------------------------------------------------- */
  function taipeiNow() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Taipei", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23",
    }).formatToParts(new Date());
    const get = (type) => parts.find((p) => p.type === type).value;
    return {
      day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday")),
      minutes: (Number(get("hour")) % 24) * 60 + Number(get("minute")),
    };
  }

  function initHours() {
    const nodes = $$("[data-hours]");
    if (!nodes.length) return;
    const update = () => {
      let open = false;
      try {
        const { day, minutes } = taipeiNow();
        open = day >= 1 && day <= 5 && minutes >= 8 * 60 && minutes < 17 * 60;
      } catch (e) {
        return; // 不支援 Intl 時，維持靜態的營業時間文字
      }
      nodes.forEach((node) => {
        node.dataset.open = String(open);
        node.hidden = false;
        const state = open ? "目前在服務時段" : "目前不在服務時段";
        const stateEl = $("[data-hours-state]", node);
        const textEl = $("[data-hours-text]", node);
        if (stateEl) stateEl.textContent = state;
        else if (textEl) textEl.textContent = state + "・週一至週五 08:00–17:00";
      });
    };
    update();
    setInterval(update, 60 * 1000);
  }

  /* ---------------------------------------------------------------
     3. 服務據點：類型篩選 + 「宜蘭縱線」地圖
        據點卡片永遠完整留在 HTML 裡（給搜尋引擎與無 JS 的訪客），
        篩選只切換 hidden 屬性。
     --------------------------------------------------------------- */
  // 鄉鎮概略位置（示意用，不是據點的精確座標）：[經度, 緯度]
  const TOWNS = {
    "礁溪": { lon: 121.774, lat: 24.827, side: "right", under: true },
    "宜蘭市": { lon: 121.753, lat: 24.757, side: "right", under: true },
    "羅東": { lon: 121.766, lat: 24.677, side: "right", under: false },
    "三星": { lon: 121.66, lat: 24.668, side: "left", under: true },
    "冬山": { lon: 121.789, lat: 24.634, side: "right", under: true },
    "蘇澳": { lon: 121.856, lat: 24.595, side: "left", under: true },
  };
  const MAINLINE = ["礁溪", "宜蘭市", "羅東", "冬山", "蘇澳"]; // 由北到南
  const SPUR = ["羅東", "三星"]; // 三星在內陸，從羅東分出去
  const TYPE_ICON = { "長照機構": "ph-house", "樂智據點": "ph-brain", "輔具中心": "ph-wheelchair" };
  const LAYOUT = {
    v: { w: 320, h: 560, x: (t) => 40 + ((t.lon - 121.62) / 0.28) * 240, y: (t) => 40 + ((24.84 - t.lat) / 0.26) * 480 },
    h: { w: 360, h: 230, x: (t) => 28 + ((24.84 - t.lat) / 0.26) * 304, y: (t) => 40 + ((121.9 - t.lon) / 0.28) * 140 },
  };

  // Catmull-Rom → cubic Bézier：線一定會經過每個站
  function curve(points) {
    const f = (n) => n.toFixed(1);
    let d = `M${f(points[0][0])} ${f(points[0][1])}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i - 1] || points[i], p1 = points[i], p2 = points[i + 1], p3 = points[i + 2] || p2;
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d;
  }

  function mapSvg(kind, towns) {
    const L = LAYOUT[kind];
    const pt = (name) => [L.x(TOWNS[name]), L.y(TOWNS[name])];
    const main = MAINLINE.filter((n) => towns.has(n)).map(pt);
    const spur = SPUR.every((n) => towns.has(n)) ? SPUR.map(pt) : null;
    const sea = kind === "v"
      ? '<path class="lm-sea" d="M268 0C256 52 280 104 266 158S252 262 268 316S254 430 264 560H320V0Z"/><path class="lm-wave" d="M286 70c8-6 16 6 24 0M280 190c8-6 16 6 24 0M290 330c8-6 16 6 24 0M284 450c8-6 16 6 24 0"/>'
      : '<path class="lm-sea" d="M0 0H360V30C322 40 292 24 252 34S162 28 122 36S40 30 0 38Z"/><path class="lm-wave" d="M30 14c8-6 16 6 24 0M150 12c8-6 16 6 24 0M270 14c8-6 16 6 24 0"/>';
    return `<svg class="line-map-svg line-map-svg--${kind}" viewBox="0 0 ${L.w} ${L.h}" aria-hidden="true" focusable="false">${sea}`
      + (main.length > 1 ? `<path class="lm-line" d="${curve(main)}"/>` : "")
      + (spur ? `<path class="lm-spur" d="${curve([spur[0], [(spur[0][0] + spur[1][0]) / 2 + (kind === "v" ? 0 : 6), (spur[0][1] + spur[1][1]) / 2 + (kind === "v" ? -10 : 0)], spur[1]])}"/>` : "")
      + "</svg>";
  }

  function initFinder() {
    const grid = $("#locationsGrid");
    const bar = $(".finder-bar");
    if (!grid || !bar) return;

    const finder = $("#finder");
    const mapHost = $("#finderMap");
    const chips = $$(".chip[data-filter]", bar);
    const reset = $(".finder-reset", bar);
    const state = { type: "all", town: null };
    const cards = () => $$(".location-card", grid);

    // 螢幕閱讀器：篩選結果變動時朗讀
    const live = document.createElement("p");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    bar.after(live);

    // 依卡片資料整理出「鄉鎮 → 類型」
    const townInfo = () => {
      const info = new Map();
      cards().forEach((card) => {
        const town = card.dataset.town;
        if (!info.has(town)) info.set(town, new Set());
        info.get(town).add(card.dataset.type);
      });
      return info;
    };

    let stations = new Map();
    const buildMap = () => {
      if (!mapHost) return;
      const info = townInfo();
      const known = new Set([...info.keys()].filter((t) => TOWNS[t]));
      if (known.size < 2) return;

      const html = [];
      html.push('<div class="line-map" role="group" aria-label="服務據點示意圖：由北到南">');
      html.push('<div class="line-map-head"><strong>宜蘭縱線</strong><span>由北到南 · 點選鄉鎮</span></div>');
      html.push('<div class="line-map-body">');
      html.push(mapSvg("h", known), mapSvg("v", known));
      html.push('<span class="line-map-tag line-map-compass" aria-hidden="true"><i class="ph ph-arrow-up"></i>北</span>');
      html.push('<span class="line-map-tag line-map-sea" aria-hidden="true">太平洋</span>');
      [...known].sort((a, b) => TOWNS[b].lat - TOWNS[a].lat).forEach((town) => {
        const t = TOWNS[town];
        const types = [...info.get(town)];
        const label = `${town}：${types.join("、")}`;
        const pos = (kind) => `--${kind}x:${(LAYOUT[kind].x(t) / LAYOUT[kind].w * 100).toFixed(2)}%;--${kind}y:${(LAYOUT[kind].y(t) / LAYOUT[kind].h * 100).toFixed(2)}%`;
        html.push(
          `<div class="station" data-town="${town}" data-side="${t.side}" data-under="${t.under}" style="${pos("h")};${pos("v")}">`
          + `<button class="station-btn" type="button" aria-pressed="false" aria-label="${label}"><span class="station-dot"></span></button>`
          + `<span class="station-label" aria-hidden="true"><span class="station-name">${town}</span>`
          + `<span class="station-meta">${types.map((x) => `<i class="ph ${TYPE_ICON[x] || "ph-map-pin"}"></i>`).join("")}</span></span></div>`
        );
      });
      html.push("</div>");
      const present = Object.keys(TYPE_ICON).filter((type) => [...info.values()].some((set) => set.has(type)));
      html.push(`<ul class="line-map-legend">${present.map((type) => `<li><i class="ph ${TYPE_ICON[type]}"></i>${type}</li>`).join("")}</ul>`);
      html.push('<p class="line-map-note">位置為鄉鎮概略示意，實際地址請見卡片。</p></div>');
      mapHost.innerHTML = html.join("");
      stations = new Map($$(".station", mapHost).map((el) => [el.dataset.town, el]));

      $$(".station-btn", mapHost).forEach((btn) => {
        const town = btn.closest(".station").dataset.town;
        btn.addEventListener("click", () => setTown(state.town === town ? null : town));
        btn.addEventListener("pointerenter", () => hover(town));
        btn.addEventListener("pointerleave", () => hover(null));
        btn.addEventListener("focus", () => hover(town));
        btn.addEventListener("blur", () => hover(null));
      });
      if (finder) finder.classList.add("is-ready");
    };

    const hover = (town) => {
      stations.forEach((el, name) => el.classList.toggle("is-hover", name === town));
      cards().forEach((card) => card.classList.toggle("is-hover", Boolean(town) && card.dataset.town === town));
    };

    const apply = () => {
      let shown = 0;
      const inType = new Set();
      cards().forEach((card) => {
        const typeOk = state.type === "all" || card.dataset.type === state.type;
        const townOk = !state.town || card.dataset.town === state.town;
        if (typeOk) inType.add(card.dataset.town);
        card.hidden = !(typeOk && townOk);
        card.classList.toggle("is-active", Boolean(state.town) && card.dataset.town === state.town);
        if (!card.hidden) shown += 1;
      });
      stations.forEach((el, town) => {
        el.classList.toggle("is-active", state.town === town);
        el.classList.toggle("is-dim", !inType.has(town));
        $(".station-btn", el).setAttribute("aria-pressed", String(state.town === town));
      });
      chips.forEach((chip) => {
        const on = chip.dataset.filter === state.type;
        chip.classList.toggle("active", on);
        chip.setAttribute("aria-pressed", String(on));
      });
      if (reset) reset.hidden = !state.town;
      live.textContent = `顯示 ${shown} 處據點`;
    };

    const setTown = (town) => {
      state.town = town;
      // 選到的鄉鎮在目前類型下沒有據點時，放寬類型，避免畫面一片空白
      if (town && !cards().some((c) => c.dataset.town === town && (state.type === "all" || c.dataset.type === state.type))) state.type = "all";
      apply();
      if (town && window.matchMedia("(max-width: 1023px)").matches) bar.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    chips.forEach((chip) => chip.addEventListener("click", () => {
      state.type = chip.dataset.filter;
      if (state.town && !cards().some((c) => c.dataset.town === state.town && (state.type === "all" || c.dataset.type === state.type))) state.town = null;
      apply();
    }));
    if (reset) reset.addEventListener("click", () => setTown(null));

    // 卡片 ↔ 站點連動
    grid.addEventListener("pointerover", (e) => { const card = e.target.closest(".location-card"); hover(card ? card.dataset.town : null); });
    grid.addEventListener("pointerleave", () => hover(null));
    grid.addEventListener("focusin", (e) => { const card = e.target.closest(".location-card"); hover(card ? card.dataset.town : null); });
    grid.addEventListener("focusout", () => hover(null));
    // main.js 載入資料後會重畫卡片，重畫完再套一次目前的篩選
    new MutationObserver(() => { buildMap(); apply(); }).observe(grid, { childList: true });

    buildMap();
    apply();
  }

  /* ---------------------------------------------------------------
     4. 最新消息分類篩選、外部表單連結（取代各頁原本的 inline script / onclick）
     --------------------------------------------------------------- */
  function initNewsFilters() {
    const chips = $$(".chip[data-category]");
    chips.forEach((chip) => chip.addEventListener("click", () => {
      chips.forEach((c) => { c.classList.toggle("active", c === chip); c.setAttribute("aria-pressed", String(c === chip)); });
      if (window.SiteApp && window.SiteApp.renderNewsPage) window.SiteApp.renderNewsPage(chip.dataset.category);
    }));
  }

  // config.js 的 forms 有填外部表單網址就改連外部（新分頁），沒填就維持站內的聯絡頁
  function initFormLinks() {
    const forms = (window.CONFIG && window.CONFIG.forms) || {};
    $$("a[data-form]").forEach((a) => {
      const url = forms[a.dataset.form];
      if (!url) return;
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  /* ---------------------------------------------------------------
     5. 小細節
     --------------------------------------------------------------- */
  function initMisc() {
    const header = $("#header");
    if (header) header.classList.toggle("scrolled", window.scrollY > 8);
    // 下拉選單可用 Esc 關閉（WCAG 1.4.13）
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const active = document.activeElement;
      if (active && active.closest(".nav-dropdown, .nav-item")) active.blur();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initEntrance();
    initMisc();
    initHours();
    initFinder();
    initNewsFilters();
    initFormLinks();
    // 靜態內容的捲動揭示（main.js 在資料載入後也會呼叫，兩者共用同一個 observer）
    if (typeof initScrollReveal === "function") initScrollReveal();
  });
})();
