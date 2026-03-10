document.addEventListener("DOMContentLoaded", () => {
  initThemeToggle();
  populateDropdowns();
  bindEvents();
});

function initThemeToggle() {
  const toggle = document.getElementById("theme-toggle");
  const icon = toggle.querySelector(".toggle-icon");
  const saved = localStorage.getItem("theme");

  if (
    saved === "dark" ||
    (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)
  ) {
    document.documentElement.setAttribute("data-theme", "dark");
    icon.textContent = "☀️";
  }

  toggle.addEventListener("click", () => {
    const isDark =
      document.documentElement.getAttribute("data-theme") === "dark";
    if (isDark) {
      document.documentElement.removeAttribute("data-theme");
      icon.textContent = "🌙";
      localStorage.setItem("theme", "light");
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
      icon.textContent = "☀️";
      localStorage.setItem("theme", "dark");
    }
  });
}

async function populateDropdowns() {
  try {
    const [catRes, toneRes] = await Promise.all([
      fetch("/api/categories"),
      fetch("/api/tones"),
    ]);

    const { categories } = await catRes.json();
    const { tones } = await toneRes.json();

    const catSelect = document.getElementById("category");
    catSelect.innerHTML = "";
    categories.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      catSelect.appendChild(opt);
    });

    const toneSelect = document.getElementById("tone");
    toneSelect.innerHTML = "";
    tones.forEach((t) => {
      const opt = document.createElement("option");
      opt.value = t;
      opt.textContent = t;
      toneSelect.appendChild(opt);
    });
  } catch (err) {
    console.error("Failed to load dropdown options:", err);
  }
}

function bindEvents() {
  document
    .getElementById("search-btn")
    .addEventListener("click", performSearch);

  document.getElementById("query").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      performSearch();
    }
  });

  document.getElementById("clear-btn").addEventListener("click", clearAll);

  document.querySelectorAll(".example-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("query").value = btn.dataset.query;
      document.getElementById("category").value = btn.dataset.category;
      document.getElementById("tone").value = btn.dataset.tone;
      performSearch();
    });
  });
}

async function performSearch() {
  const query = document.getElementById("query").value.trim();
  const category = document.getElementById("category").value;
  const tone = document.getElementById("tone").value;
  const output = document.getElementById("recommend-section");
  const searchBtn = document.getElementById("search-btn");

  if (!query) {
    output.innerHTML =
      '<p class="empty-msg">🔍 Enter a description above to get personalised recommendations.</p>';
    return;
  }

  searchBtn.disabled = true;
  output.innerHTML = `
    <div class="loading-spinner">
      <div class="spinner"></div>
      <p class="loading-text">Finding the perfect books for you…</p>
    </div>`;

  scrollToResults();

  try {
    const res = await fetch("/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, category, tone }),
    });

    if (!res.ok) throw new Error(`Server returned ${res.status}`);

    const data = await res.json();

    if (data.message === "empty_query") {
      output.innerHTML =
        '<p class="empty-msg">🔍 Enter a description above to get personalised recommendations.</p>';
    } else if (data.message === "no_results" || data.books.length === 0) {
      output.innerHTML =
        '<p class="empty-msg">😕 No books matched your criteria. Try broadening your filters.</p>';
    } else {
      renderBooks(data.books);
    }
  } catch (err) {
    console.error("Search error:", err);
    output.innerHTML =
      '<p class="empty-msg">❌ An error occurred while searching. Please try again.</p>';
  } finally {
    searchBtn.disabled = false;
  }
}

function renderBooks(books) {
  const output = document.getElementById("recommend-section");
  output.innerHTML =
    '<div class="cards-grid">' +
    books.map((b) => makeBookCard(b)).join("") +
    "</div>";
}

function makeBookCard(book) {
  const words = (book.description || "")
    .split(/\s+/)
    .filter((w) => w.length > 0);
  const short = words.slice(0, 30).join(" ") + (words.length > 30 ? "…" : "");

  const authors = (book.authors || "Unknown").split(";").map((a) => a.trim());
  let authorStr;
  if (authors.length === 2) {
    authorStr = authors[0] + " and " + authors[1];
  } else if (authors.length > 2) {
    authorStr =
      authors.slice(0, -1).join(", ") + ", and " + authors[authors.length - 1];
  } else {
    authorStr = authors[0];
  }

  const emotions = {
    joy: "Happy",
    surprise: "Surprising",
    anger: "Angry",
    fear: "Suspense",
    sadness: "Sad",
  };
  let dominant = "joy";
  let maxVal = -1;
  for (const key of Object.keys(emotions)) {
    const v = book[key] || 0;
    if (v > maxVal) {
      maxVal = v;
      dominant = key;
    }
  }
  const badgeText = emotions[dominant];

  let starsHtml = "";
  if (book.average_rating != null) {
    const full = Math.floor(book.average_rating);
    starsHtml =
      '<div class="stars">' +
      "★".repeat(full) +
      "☆".repeat(5 - full) +
      '  <span class="rating-num">' +
      book.average_rating.toFixed(1) +
      "</span></div>";
  }

  const cat = book.simple_categories;
  const catHtml =
    cat && cat !== "nan" && cat !== ""
      ? '<span class="category-pill">' + esc(cat) + "</span>"
      : "";

  const thumb = book.large_thumbnail || "/static/cover-not-found.jpg";

  return (
    '<div class="book-card">' +
    '  <div class="book-cover-wrapper">' +
    '    <img class="book-cover" src="' +
    esc(thumb) +
    '" alt="' +
    esc(book.title) +
    '" onerror="this.onerror=null;this.src=\'/static/cover-not-found.jpg\';" loading="lazy" />' +
    '    <span class="emotion-badge">' +
    badgeText +
    "</span>" +
    "  </div>" +
    '  <div class="book-info">' +
    '    <h3 class="book-title">' +
    esc(book.title) +
    "</h3>" +
    '    <p class="book-author">by ' +
    esc(authorStr) +
    "</p>" +
    starsHtml +
    catHtml +
    '    <p class="book-desc">' +
    esc(short) +
    "</p>" +
    "  </div>" +
    "</div>"
  );
}

function clearAll() {
  document.getElementById("query").value = "";
  document.getElementById("category").value = "All";
  document.getElementById("tone").value = "All";
  document.getElementById("recommend-section").innerHTML =
    '<p class="empty-msg">🔍 Enter a description above to get personalised recommendations.</p>';
}

function scrollToResults() {
  const el = document.getElementById("recommend-section");
  if (el) {
    const y = el.getBoundingClientRect().top + window.pageYOffset - 80;
    window.scrollTo({ top: y, behavior: "smooth" });
  }
}

function esc(text) {
  const d = document.createElement("div");
  d.textContent = text || "";
  return d.innerHTML;
}
