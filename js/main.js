/**
 * 宜蘭縣長期照護及社會福祉推廣協會 官方網站
 * 主要 JavaScript 檔案
 */

// ============================================
// 全域變數與設定
// ============================================
let siteData = null;
const DATA_URL = "data/site-data.json";

// ============================================
// 初始化
// ============================================
document.addEventListener("DOMContentLoaded", async () => {
  // 初始化功能
  initHeader();
  initA11yWidget();
  initBackToTop();
  initMobileNav();

  // 載入資料並渲染（loadSiteData 內部會呼叫 renderAll 渲染所有區塊，
  // 各 render 結尾自帶 initScrollReveal，故此處不再重複呼叫）
  await loadSiteData();

  // 初始化靜態頁面功能
  initContactForm();

  // 若網址帶消息 hash（如 news.html#news-001），直接開啟該則詳情
  if (location.hash.length > 1) openNewsDetail(location.hash.slice(1));
});

// ============================================
// 資料載入
// ============================================
async function loadSiteData() {
  try {
    // 1. Fetch site data first (base)
    const response = await fetch("data/site-data.json");
    const data = await response.json();
    siteData = data;            // Update local module variable
    window.siteData = data;     // Also expose globally

    // 2. Try to fetch dynamic data from Google Sheets (if configured)
    if (window.API && window.CONFIG && window.CONFIG.useRemoteData) {
      const dynamicNews = await window.API.fetchData('news');
      if (dynamicNews && dynamicNews.length > 0) siteData.news = dynamicNews;

      const dynamicJobs = await window.API.fetchData('jobs');
      if (dynamicJobs && dynamicJobs.length > 0) siteData.jobs = dynamicJobs;
      
      const dynamicCourses = await window.API.fetchData('courses');
      if (dynamicCourses && dynamicCourses.length > 0) siteData.courses = dynamicCourses;
    }

    renderAll();
    document.dispatchEvent(new CustomEvent("sitedata"));
  } catch (error) {
    console.error("Error loading site data:", error);
    // Keep the published HTML when data is unavailable; never replace it with sample facts.
    siteData = null;
    window.siteData = null;
  }
}

// ============================================
// Header 滾動效果
// ============================================
function initHeader() {
  const header = document.getElementById("header");
  if (!header) return;

  let lastScrollY = window.scrollY;

  window.addEventListener("scroll", () => {
    const currentScrollY = window.scrollY;

    // 添加滾動樣式
    if (currentScrollY > 50) {
      header.classList.add("scrolled");
    } else {
      header.classList.remove("scrolled");
    }

    lastScrollY = currentScrollY;
  });
}

// ============================================
// 手機導覽選單
// ============================================
function initMobileNav() {
  const menuToggle = document.getElementById("menuToggle");
  const navMobile = document.getElementById("navMobile");

  if (!menuToggle || !navMobile) return;

  const setOpen = (open) => {
    navMobile.classList.toggle("active", open);
    menuToggle.classList.toggle("active", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "關閉選單" : "開啟選單");
    document.body.classList.toggle("nav-open", open);
  };

  menuToggle.addEventListener("click", () => setOpen(!navMobile.classList.contains("active")));
  // 點擊連結後關閉選單；Esc 也可關閉
  navMobile.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && navMobile.classList.contains("active")) {
      setOpen(false);
      menuToggle.focus();
    }
  });
}

// ============================================
// 滾動揭示動畫
// ============================================
// ponytail: 單一共用 observer，避免每次 render 都 new 一個造成疊加洩漏
let revealObserver = null;
function initScrollReveal() {
  if (!revealObserver) {
    if (!("IntersectionObserver" in window)) return; // 舊瀏覽器：內容維持可見
    document.documentElement.classList.add("reveal-ready");
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("active");
            revealObserver.unobserve(entry.target); // 揭示後即停止觀察
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -50px 0px",
      },
    );
  }
  // 只觀察尚未揭示的元素
  document
    .querySelectorAll(".reveal:not(.active)")
    .forEach((el) => revealObserver.observe(el));
}

// ============================================
// 無障礙工具列 (A11y Widget)
// ============================================
function initA11yWidget() {
  if (document.querySelector(".a11y-widget")) return;

  const root = document.documentElement;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 無痕模式等情況：不記住設定即可 */ } },
  };

  // 同一組選項放兩個地方：桌機是浮動按鈕，手機放進選單（浮動按鈕在小螢幕會蓋住內容）
  const options = `
    <button class="a11y-opt" type="button" data-a11y="large" aria-pressed="false"><i class="ph ph-text-aa" aria-hidden="true"></i><span>放大字體</span></button>
    <button class="a11y-opt" type="button" data-a11y="contrast" aria-pressed="false"><i class="ph ph-circle-half" aria-hidden="true"></i><span>高對比模式</span></button>`;

  const widget = document.createElement("div");
  widget.className = "a11y-widget";
  widget.innerHTML = `
    <div class="a11y-panel" id="a11yPanel" role="group" aria-label="閱讀輔助" hidden>${options}</div>
    <button class="a11y-btn" id="a11yToggle" type="button" aria-expanded="false" aria-controls="a11yPanel" aria-label="閱讀輔助" title="閱讀輔助"><i class="ph ph-person-arms-spread" aria-hidden="true"></i></button>`;
  document.body.appendChild(widget);

  const mobileNav = document.getElementById("navMobile");
  if (mobileNav) {
    const inline = document.createElement("div");
    inline.className = "a11y-inline";
    inline.setAttribute("role", "group");
    inline.setAttribute("aria-label", "閱讀輔助");
    inline.innerHTML = options;
    mobileNav.insertBefore(inline, mobileNav.querySelector(".btn"));
  }

  const panel = document.getElementById("a11yPanel");
  const toggle = document.getElementById("a11yToggle");
  let large = store.get("a11y-large") === "1";
  let high = store.get("a11y-contrast") === "1";

  const apply = () => {
    root.classList.toggle("text-large", large);
    document.body.classList.toggle("high-contrast", high);
    document.querySelectorAll('[data-a11y="large"]').forEach((b) => b.setAttribute("aria-pressed", String(large)));
    document.querySelectorAll('[data-a11y="contrast"]').forEach((b) => b.setAttribute("aria-pressed", String(high)));
  };
  const setOpen = (open) => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  };
  apply();

  toggle.addEventListener("click", () => setOpen(panel.hidden));
  document.addEventListener("click", (e) => {
    const option = e.target.closest("[data-a11y]");
    if (option) {
      if (option.dataset.a11y === "large") { large = !large; store.set("a11y-large", large ? "1" : "0"); }
      else { high = !high; store.set("a11y-contrast", high ? "1" : "0"); }
      apply();
    } else if (!panel.hidden && !widget.contains(e.target)) {
      setOpen(false); // 點面板外面收起
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { setOpen(false); toggle.focus(); } });
}

// ============================================
// 回到頂部按鈕 (Back to Top)
// ============================================
function initBackToTop() {
    if (document.querySelector('.back-to-top')) return;

    const btn = document.createElement('button');
    btn.className = 'back-to-top';
    btn.type = 'button';
    btn.innerHTML = '<i class="ph ph-arrow-up" aria-hidden="true"></i>';
    btn.setAttribute('aria-label', '回到頂部');
    document.body.appendChild(btn);

    // 顯示控制
    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            btn.classList.add('visible');
        } else {
            btn.classList.remove('visible');
        }
    });

    // 點擊滾動
    btn.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// ============================================
// 共用小工具
// ============================================
const LOCATION_TYPE_ICON = { "長照機構": "ph-house", "樂智據點": "ph-brain", "輔具中心": "ph-wheelchair" };

// 電話 → tel: 連結（+886 3 958 1020 → tel:+88639581020）
function phoneHref(phone) {
  return "tel:" + String(phone || "").replace(/[^\d+]/g, "");
}

// 地址 → Google 地圖搜尋連結
function mapsHref(address) {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address || "");
}

// 據點縮圖：locations/x.webp → locations/x-sm.webp（其他圖片原樣使用）
function thumbSrc(src) {
  return /\/locations\/[^/]+\.webp$/.test(src) ? src.replace(/\.webp$/, "-sm.webp") : src;
}

// CMS 的 coverImage 可能填 emoji 而不是圖片路徑；沒有路徑就不當圖片處理
function isImagePath(value) {
  return typeof value === "string" && /[\/.]/.test(value);
}

// 單一據點卡片（首頁、聯絡頁、核心業務頁共用同一個模板）
function locationCardHTML(location) {
  const icon = LOCATION_TYPE_ICON[location.locationType] || "ph-map-pin";
  const image = location.images && location.images.length > 0 ? location.images[0] : "";
  const thumb = image
    ? `<img class="location-thumb" src="${thumbSrc(image)}" alt="${location.name}" width="480" height="480" loading="lazy">`
    : `<div class="location-thumb location-thumb--empty"><i class="ph ${icon}" aria-hidden="true"></i></div>`;
  const site = location.externalLink
    ? `<a class="loc-action" href="${location.externalLink}" target="_blank" rel="noopener"><i class="ph ph-arrow-up-right" aria-hidden="true"></i>官方網站</a>`
    : "";
  return `
    <article class="location-card reveal" data-id="${location.id}" data-type="${location.locationType}" data-town="${location.township}">
      ${thumb}
      <div class="location-body">
        <p class="location-type"><i class="ph ${icon}" aria-hidden="true"></i>${location.locationType}</p>
        <h3 class="location-title">${location.name}</h3>${location.cardNote ? `\n        <p class="location-note">${location.cardNote}</p>` : ""}
        <p class="location-address"><span class="loc-town">${location.township}</span>${location.address ? `<span class="loc-addr">${location.address}</span>` : ""}</p>
        ${location.serviceHours ? `<p class="location-hours"><i class="ph ph-clock" aria-hidden="true"></i>${location.serviceHours}</p>` : ""}
        <div class="location-actions">
          <a class="loc-action" href="${phoneHref(location.phone)}"><i class="ph ph-phone" aria-hidden="true"></i>${location.phone}</a>
          ${location.address ? `<a class="loc-action" href="${mapsHref(location.address)}" target="_blank" rel="noopener"><i class="ph ph-map-trifold" aria-hidden="true"></i>地圖</a>` : ""}
          ${site}
        </div>
      </div>
    </article>`;
}

// ============================================
// 渲染服務項目
// ============================================
function renderServices() {
  const grid = document.getElementById("servicesGrid");
  if (!grid || !siteData) return;

  const services = siteData.serviceTypes || [];

  grid.innerHTML = services
    .map((service, index) => {
      const anchor = ({ "dementia-center": "dementia", "assistive-devices": "assistive" })[service.id] || service.id;
      const media = service.image ? `<img src="${service.image}" alt="" width="960" height="960" loading="lazy">` : "";
      return `
    <article class="service-card reveal">
      <div class="service-media">
        ${media}
        <span class="service-icon"><i class="ph ${service.icon}" aria-hidden="true"></i></span>
      </div>
      <div class="service-body">
        <p class="service-no">${String(index + 1).padStart(2, "0")}</p>
        <h3 class="service-title">${service.name}</h3>
        <p class="service-description">${service.shortDescription}</p>
        <ul class="service-features">
          ${(service.serviceItems || []).slice(0, 4).map((item) => `<li>${item}</li>`).join("")}
        </ul>
        <a href="services.html#${anchor}" class="card-link" aria-label="瞭解更多關於${service.name}">瞭解更多<i class="ph ph-arrow-right" aria-hidden="true"></i></a>
      </div>
    </article>`;
    })
    .join("");

  // 重新初始化滾動揭示
  initScrollReveal();
}

// ============================================
// 渲染服務據點
// ============================================
function renderLocations() {
  const grid = document.getElementById("locationsGrid");
  if (!grid || !siteData) return;

  // 全部據點一次渲染；依類型／鄉鎮的篩選由 ui.js 以 hidden 屬性處理，靜態 HTML 因此永遠完整
  const locations = (siteData.serviceLocations || []).slice(0, 8);
  grid.innerHTML = locations.map(locationCardHTML).join("");

  // 重新初始化滾動揭示
  initScrollReveal();
}




// ============================================
// 渲染最新消息
// ============================================
// 消息類別 → 圖示
function newsCategoryIcon(category) {
  return { "公告": "ph-megaphone", "活動": "ph-calendar-star", "課程": "ph-chalkboard-teacher", "徵才": "ph-briefcase" }[category] || "ph-newspaper";
}

// 點擊「閱讀更多」或封面：開啟詳情視窗（改用 data 屬性，不再用 inline onclick）
function bindNewsLinks(root) {
  root.querySelectorAll("[data-news-id]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      openNewsDetail(el.dataset.newsId);
    });
  });
}


function renderNews() {
  const grid = document.getElementById("newsGrid");
  if (!grid || !siteData) return;

  const news = (siteData.news || []).slice(0, 3);

  if (news.length === 0) {
    grid.innerHTML = `<p class="empty-note">目前沒有最新消息</p>`;
    return;
  }

  grid.innerHTML = news
    .map((item) => {
      const cover = isImagePath(item.coverImage)
        ? `<a class="news-cover" href="news.html#${item.id}" data-news-id="${item.id}" tabindex="-1" aria-hidden="true"><img src="${item.coverImage}" alt="" width="960" height="960" loading="lazy"></a>`
        : "";
      return `
    <article class="news-card reveal${cover ? "" : " news-card--text"}">
      ${cover}
      <div class="news-body">
        <div class="news-meta">
          <span class="news-category"><i class="ph ${newsCategoryIcon(item.category)}" aria-hidden="true"></i>${item.category}</span>
          <time datetime="${item.publishDate}">${formatDate(item.publishDate)}</time>
        </div>
        <h3 class="news-title">${item.title}</h3>
        <p class="news-summary">${item.summary}</p>
        <a href="news.html#${item.id}" class="card-link" data-news-id="${item.id}" aria-label="閱讀更多關於${item.title}">閱讀更多<i class="ph ph-arrow-right" aria-hidden="true"></i></a>
      </div>
    </article>`;
    })
    .join("");

  bindNewsLinks(grid);
  // 重新初始化滾動揭示
  initScrollReveal();
}

// ============================================
// 工具函數
// ============================================

// 格式化日期
function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}/${month}/${day}`;
}

// ============================================
// 表單處理
// ============================================
function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;

  const successBox = document.getElementById("formSuccess");
  const errorBox = document.getElementById("formError");
  const submitBtn = document.getElementById("submitBtn");
  const submitText = document.getElementById("submitText");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // 表單有 novalidate，手動觸發必填驗證
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    if (successBox) successBox.style.display = "none";
    if (errorBox) errorBox.style.display = "none";

    // 載入狀態
    const originalText = submitText ? submitText.textContent : "";
    if (submitText) submitText.textContent = "送出中…";
    if (submitBtn) submitBtn.disabled = true;

    try {
      // 送至 Web3Forms（access_key 已在表單 hidden 欄位中）
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: new FormData(form),
      });
      const result = await response.json();

      if (result.success) {
        if (successBox) {
          successBox.style.display = "block";
          successBox.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        form.reset();
      } else {
        throw new Error(result.message || "Web3Forms 回傳失敗");
      }
    } catch (error) {
      console.error("Form submission error:", error);
      if (errorBox) {
        errorBox.style.display = "block";
        errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    } finally {
      if (submitText) submitText.textContent = originalText;
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

// ============================================
// 平滑滾動
// ============================================
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    const href = this.getAttribute("href");
    if (href === "#") return;

    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      const headerHeight =
        document.getElementById("header")?.offsetHeight || 80;
      const targetPosition =
        target.getBoundingClientRect().top + window.pageYOffset - headerHeight;

      window.scrollTo({
        top: targetPosition,
        behavior: "smooth",
      });
    }
  });
});

// ============================================
// 渲染服務頁面據點 (Services.html)
// ============================================
function renderServicesPage() {
  if (!siteData) return;

  try {
    const empty = (text) => `<p class="empty-note">${text}</p>`;

    // Elder Care Locations
    const elderCareGrid = document.getElementById('elderCareLocations');
    if (elderCareGrid) {
      if (!siteData.serviceLocations) {
        elderCareGrid.innerHTML = empty('資料載入中…');
      } else {
        const locations = siteData.serviceLocations.filter(loc => loc.locationType === '長照機構' || loc.serviceTypeId === 'elder-care');
        elderCareGrid.innerHTML = locations.length > 0 ? locations.map(loc => createLocationCard(loc)).join('') : empty('查無長照機構資料');
      }
    }

    // Dementia Locations
    const dementiaGrid = document.getElementById('dementiaLocations');
    if (dementiaGrid) {
      const locations = (siteData.serviceLocations || []).filter(loc => loc.locationType === '樂智據點' || loc.serviceTypeId === 'dementia-center');
      dementiaGrid.innerHTML = locations.length > 0 ? locations.map(loc => createLocationCard(loc)).join('') : empty('查無樂智據點資料');
    }

    // Re-init scroll reveal for new cards
    if (elderCareGrid || dementiaGrid) {
      initScrollReveal();
    }
  } catch (error) {
    console.error("Error in renderServicesPage:", error);
  }
}

function createLocationCard(location) {
  return locationCardHTML(location);
}

// ============================================
// 渲染招募徵才 (Jobs.html)
// ============================================
function renderJobs() {
  const grid = document.getElementById('jobsGrid');
  if (!grid || !siteData) return;

  const jobs = siteData.jobs || [];

  if (jobs.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <i class="ph ph-briefcase" aria-hidden="true"></i>
        <p class="empty-title">目前暫無招募職缺</p>
        <p>歡迎投遞履歷加入人才庫</p>
      </div>
    `;
    return;
  }

  // 應徵表單：有設定外部連結就開新分頁，否則回到站內聯絡頁
  const forms = (window.CONFIG && window.CONFIG.forms) || {};
  const list = (value) => Array.isArray(value) ? value : (value || '').split('\n').filter(i => i.trim());

  grid.innerHTML = jobs.map(job => {
    const requirements = list(job.requirements); // JSON 是陣列，CSV 是以換行分隔的字串
    const duties = list(job.duties);
    const benefits = list(job.benefits);
    const applyHref = forms.jobApply || `contact.html?subject=job&job=${job.id}`;
    const applyTarget = forms.jobApply ? ' target="_blank" rel="noopener"' : '';

    return `
    <article class="job-card reveal">
      <header class="job-head">
        <div>
          <h3 class="job-title">${job.title}</h3>
          <ul class="job-meta">
            <li><i class="ph ph-map-pin" aria-hidden="true"></i>${job.location}</li>
            <li><i class="ph ph-briefcase" aria-hidden="true"></i>${job.type}</li>
            <li><i class="ph ph-calendar-blank" aria-hidden="true"></i>${formatDate(job.postedDate)} 刊登</li>
          </ul>
        </div>
        <span class="status-pill" data-status="${job.status}">${job.statusText || '招募中'}</span>
      </header>
      <div class="job-body">
        <section class="job-section">
          <h4 class="job-section-title"><i class="ph ph-currency-dollar" aria-hidden="true"></i>薪資待遇</h4>
          <div class="job-section-content">${job.salary}</div>
        </section>
        <section class="job-section">
          <h4 class="job-section-title"><i class="ph ph-clipboard-text" aria-hidden="true"></i>工作職責</h4>
          <ul class="job-section-content">${duties.map(duty => `<li>${duty}</li>`).join('')}</ul>
        </section>
        <section class="job-section">
          <h4 class="job-section-title"><i class="ph ph-check-circle" aria-hidden="true"></i>應徵條件</h4>
          <ul class="job-section-content">${requirements.map(req => `<li>${req}</li>`).join('')}</ul>
        </section>
        <ul class="tag-list">${benefits.map(b => `<li>${b}</li>`).join('')}</ul>
      </div>
      <footer class="job-foot">
        <a href="${applyHref}"${applyTarget} class="btn btn-primary">立即應徵</a>
        <a href="contact.html?subject=job&job=${job.id}" class="btn btn-secondary">詢問詳情</a>
      </footer>
    </article>
  `}).join('');

  initScrollReveal();
}

// ============================================
// 渲染課程訓練 (Courses.html)
// ============================================
function renderCourses() {
  const grid = document.getElementById('coursesGrid');
  if (!grid || !siteData) return;

  const courses = siteData.courses || [];

  if (courses.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <i class="ph ph-chalkboard-teacher" aria-hidden="true"></i>
        <p class="empty-title">目前尚無招生中課程</p>
        <p>請稍後再來查看，或直接來電詢問</p>
      </div>
    `;
    return;
  }

  const forms = (window.CONFIG && window.CONFIG.forms) || {};

  grid.innerHTML = courses.map(course => {
    const registerHref = forms.courseRegister || `contact.html?subject=course&course=${course.id}`;
    const registerTarget = forms.courseRegister ? ' target="_blank" rel="noopener"' : '';
    return `
    <article class="course-card reveal">
      <header class="course-head">
        <span class="status-pill" data-status="${course.status}">${course.statusText || '報名中'}</span>
        <p class="course-category">${course.category}</p>
        <h3 class="course-title">${course.title}</h3>
      </header>
      <dl class="course-info">
        <div><dt>課程期間</dt><dd>${formatDate(course.startDate)} ~ ${formatDate(course.endDate)}</dd></div>
        <div><dt>課程時數</dt><dd>${course.hours} 小時</dd></div>
        <div><dt>上課地點</dt><dd>${course.location}</dd></div>
        <div><dt>課程費用</dt><dd>${course.fee}</dd></div>
        <div><dt>招生名額</dt><dd>${course.quota} 名</dd></div>
      </dl>
      <p class="course-description">${course.description}</p>
      <footer class="course-foot">
        ${course.status === 'open'
          ? `<a href="${registerHref}"${registerTarget} class="btn btn-primary">立即報名</a>`
          : `<button class="btn btn-primary" type="button" disabled>尚未開放報名</button>`}
        <a href="contact.html?subject=course&course=${course.id}" class="btn btn-secondary">詢問詳情</a>
      </footer>
    </article>
  `}).join('');

  initScrollReveal();
}

// ============================================
// 渲染最新消息頁面 (News.html)
// ============================================
function renderNewsPage(filter = 'all') {
  const newsList = document.getElementById('newsList');
  if (!newsList || !siteData) return;

  const newsData = siteData.news || [];

  const filteredNews = filter === 'all'
    ? newsData
    : newsData.filter(n => n.category === filter);

  if (filteredNews.length === 0) {
    newsList.innerHTML = `
      <div class="empty-state">
        <i class="ph ph-newspaper" aria-hidden="true"></i>
        <p class="empty-title">目前此分類尚無消息</p>
      </div>
    `;
    return;
  }

  newsList.innerHTML = filteredNews.map(news => {
    const cover = isImagePath(news.coverImage)
      ? `<a class="news-item-cover" href="news.html#${news.id}" data-news-id="${news.id}" tabindex="-1" aria-hidden="true"><img src="${news.coverImage}" alt="" width="960" height="960" loading="lazy"></a>`
      : `<span class="news-item-cover news-item-cover--empty" aria-hidden="true"><i class="ph ${newsCategoryIcon(news.category)}"></i></span>`;

    return `
    <article class="news-item reveal">
      ${cover}
      <div class="news-item-body">
        <div class="news-meta">
          <span class="news-category"><i class="ph ${newsCategoryIcon(news.category)}" aria-hidden="true"></i>${news.category}</span>
          <time datetime="${news.publishDate || news.date}">${formatDate(news.publishDate || news.date)}</time>
        </div>
        <h3 class="news-title">${news.title}</h3>
        <p class="news-summary">${news.summary || news.excerpt || ''}</p>
        <a href="news.html#${news.id}" class="card-link" data-news-id="${news.id}" aria-label="閱讀更多關於${news.title}">閱讀更多<i class="ph ph-arrow-right" aria-hidden="true"></i></a>
      </div>
    </article>
  `}).join('');

  bindNewsLinks(newsList);
  initScrollReveal();
}

// ============================================
// 消息詳情 Modal
// ============================================
function ensureNewsModal() {
  let modal = document.getElementById("newsModal");
  if (modal) return modal;

  modal = document.createElement("div");
  modal.id = "newsModal";
  modal.className = "news-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "newsModalTitle");
  modal.setAttribute("aria-hidden", "true");
  modal.innerHTML = `
    <div class="news-modal-overlay" data-close></div>
    <div class="news-modal-dialog" role="document">
      <button class="news-modal-close" type="button" aria-label="關閉視窗" data-close><i class="ph ph-x" aria-hidden="true"></i></button>
      <div class="news-modal-body"></div>
    </div>`;
  document.body.appendChild(modal);

  // 點遮罩或關閉鈕都關閉
  modal.addEventListener("click", (e) => {
    if (e.target.hasAttribute("data-close")) closeNewsDetail();
  });
  // ESC 關閉
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) closeNewsDetail();
  });
  return modal;
}

let newsModalLastFocus = null;
function openNewsDetail(id) {
  const news = (window.siteData && window.siteData.news) || [];
  const item = news.find((n) => n.id === id);
  if (!item) return; // 找不到就不開（例如 hash 不是消息 id）

  const modal = ensureNewsModal();
  const cover = isImagePath(item.coverImage)
    ? `<img class="news-modal-cover" src="${item.coverImage}" alt="${item.title}">`
    : "";
  modal.querySelector(".news-modal-body").innerHTML = `
    ${cover}
    <div class="news-modal-meta">
      <span class="news-modal-category">${item.category || ""}</span>
      <span class="news-modal-date">${formatDate(item.publishDate || item.date)}</span>
    </div>
    <h2 class="news-modal-title" id="newsModalTitle">${item.title}</h2>
    <div class="news-modal-content">${item.content || `<p>${item.summary || ""}</p>`}</div>`;

  newsModalLastFocus = document.activeElement;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  modal.querySelector(".news-modal-close").focus();
}

function closeNewsDetail() {
  const modal = document.getElementById("newsModal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  if (newsModalLastFocus && typeof newsModalLastFocus.focus === "function") {
    newsModalLastFocus.focus();
  }
}

// ============================================
// Render All Function
// ============================================
function renderAll() {
  // Common renderers
  if (typeof renderServices === 'function') renderServices();
  if (typeof renderLocations === 'function') renderLocations();
  if (typeof renderNews === 'function') renderNews();
  if (typeof renderJobs === 'function') renderJobs();
  if (typeof renderCourses === 'function') renderCourses();
  
  // Specific page renderers
  if (typeof renderServicesPage === 'function') renderServicesPage();
  if (typeof renderNewsPage === 'function') {
      // Check if we are on the news page
      if (document.getElementById('newsList')) {
          renderNewsPage();
      }
  }

  // Re-init scroll reveal after rendering
  if (window.SiteApp && window.SiteApp.initScrollReveal) {
    window.SiteApp.initScrollReveal();
  } else if (typeof initScrollReveal === 'function') {
    initScrollReveal();
  }
}

// ============================================
// 匯出函數（供其他頁面使用）
// ============================================
window.SiteApp = {
  loadSiteData,
  renderServices,
  renderLocations,
  renderNews,
  renderNewsPage,
  renderJobs,
  renderCourses,
  formatDate,
  initContactForm,
  initA11yWidget,
  initBackToTop,
  initMobileNav,
  openNewsDetail,
  closeNewsDetail,
  renderAll
};
