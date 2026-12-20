const API_BASE = "https://kitsu.io/api/edge";
const trendingShelf = document.getElementById("trendingShelf");
const mangaGrid = document.getElementById("mangaGrid");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const formMessage = document.getElementById("formMessage");
const resultsTitle = document.getElementById("resultsTitle");
const resultsCount = document.getElementById("resultsCount");
const loadMoreButton = document.getElementById("loadMore");
const libraryBody = document.getElementById("libraryBody");
const savedCount = document.getElementById("savedCount");
const libraryTotal = document.getElementById("libraryTotal");
const detailsDialog = document.getElementById("detailsDialog");
const toast = document.getElementById("toast");

let currentPage = 0;
let currentQuery = "";
let currentManga = [];
let selectedManga = null;
let activeLibraryFilter = "All";
let toastTimer = null;
let savedManga = loadSavedManga();

function loadSavedManga() {
  try {
    const stored = JSON.parse(localStorage.getItem("mangaverse-library") || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch (error) {
    return [];
  }
}

function saveLibrary() {
  localStorage.setItem("mangaverse-library", JSON.stringify(savedManga));
  renderLibrary();
  updateSavedCount();
}

function updateSavedCount() {
  savedCount.textContent = String(savedManga.length);
  libraryTotal.textContent = `${savedManga.length} TITLES SAVED`;
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}

function getCover(manga) {
  const image = manga.attributes?.posterImage;
  return image?.large || image?.medium || image?.small || "https://placehold.co/300x450/202024/ffffff?text=Manga";
}

function getTitle(manga) {
  const titles = manga.attributes?.titles || {};
  return manga.attributes?.canonicalTitle || titles.en || titles.en_jp || "Untitled Manga";
}

function getRating(manga) {
  const rating = Number(manga.attributes?.averageRating);
  return Number.isFinite(rating) && rating > 0 ? (rating / 10).toFixed(1) : "—";
}

function getYear(manga) {
  return manga.attributes?.startDate ? manga.attributes.startDate.slice(0, 4) : "Year unknown";
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function renderCard(manga) {
  const card = document.createElement("article");
  card.className = "manga-card";
  card.innerHTML = `
    <div class="cover-wrap">
      <img src="${escapeHTML(getCover(manga))}" alt="Cover of ${escapeHTML(getTitle(manga))}" loading="lazy">
      <div class="card-overlay"><button class="quick-view" type="button">Quick view ↗</button></div>
    </div>
    <h3 class="card-title">${escapeHTML(getTitle(manga))}</h3>
    <div class="card-sub"><span>${escapeHTML(getYear(manga))}</span><span class="card-rating">★ ${getRating(manga)}</span></div>`;
  card.addEventListener("click", () => openDetails(manga));
  return card;
}

function showGridLoading() {
  mangaGrid.replaceChildren();
  const loading = document.createElement("div");
  loading.className = "grid-loading";
  loading.innerHTML = '<span class="spinner"></span><p>Finding great stories...</p>';
  mangaGrid.append(loading);
}

async function fetchManga({ query = "", page = 0, sort = "-userCount" } = {}) {
  const url = new URL(`${API_BASE}/manga`);
  url.searchParams.set("page[limit]", "18");
  url.searchParams.set("page[offset]", String(page * 18));
  url.searchParams.set("sort", sort);
  if (query) url.searchParams.set("filter[text]", query);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: { "Accept": "application/vnd.api+json" }
  });
  if (!response.ok) throw new Error(`The manga service responded with ${response.status}.`);
  const payload = await response.json();
  return Array.isArray(payload.data) ? payload.data : [];
}

async function loadTrending() {
  try {
    const titles = await fetchManga({ sort: "-userCount", page: 0 });
    trendingShelf.replaceChildren();
    if (titles.length === 0) {
      trendingShelf.textContent = "No popular titles were found right now.";
      return;
    }
    titles.slice(0, 10).forEach(manga => trendingShelf.append(renderCard(manga)));
  } catch (error) {
    trendingShelf.textContent = "Popular manga could not load. Check your connection and refresh the page.";
  }
}

async function loadResults({ query = "", append = false, sort = "-userCount" } = {}) {
  if (!append) {
    currentPage = 0;
    currentQuery = query;
    currentManga = [];
    showGridLoading();
  } else {
    loadMoreButton.disabled = true;
    loadMoreButton.textContent = "Loading...";
  }

  resultsTitle.textContent = query ? `Results for “${query}”` : "Popular manga";
  formMessage.textContent = "";

  try {
    const titles = await fetchManga({ query, page: currentPage, sort });
    if (!append) mangaGrid.replaceChildren();

    if (titles.length === 0 && !append) {
      const empty = document.createElement("p");
      empty.className = "empty-library";
      empty.textContent = "No manga found. Try another title or keyword.";
      mangaGrid.append(empty);
      resultsCount.textContent = "0 results";
      loadMoreButton.hidden = true;
      return;
    }

    currentManga = append ? currentManga.concat(titles) : titles;
    titles.forEach(manga => mangaGrid.append(renderCard(manga)));
    resultsCount.textContent = `${currentManga.length} titles`;
    currentPage += 1;
    loadMoreButton.hidden = titles.length < 18;
  } catch (error) {
    if (!append) {
      mangaGrid.replaceChildren();
      const errorMessage = document.createElement("p");
      errorMessage.className = "empty-library";
      errorMessage.textContent = "We couldn't connect to the manga database. Please check your internet connection and try again.";
      mangaGrid.append(errorMessage);
    } else {
      showToast("Couldn't load more manga. Try again.");
    }
    loadMoreButton.hidden = true;
  } finally {
    loadMoreButton.disabled = false;
    loadMoreButton.innerHTML = 'Load more manga <span>＋</span>';
  }
}

function openDetails(manga) {
  selectedManga = manga;
  const attributes = manga.attributes || {};
  document.getElementById("dialogImage").src = getCover(manga);
  document.getElementById("dialogImage").alt = `Cover of ${getTitle(manga)}`;
  document.getElementById("dialogTitle").textContent = getTitle(manga);
  const status = attributes.status ? attributes.status.replace("-", " ") : "Status unknown";
  const subtype = attributes.subtype || "Manga";
  document.getElementById("dialogMeta").textContent = `${getYear(manga)}  ·  ${subtype}  ·  ${status}  ·  ★ ${getRating(manga)}`;
  document.getElementById("dialogSynopsis").textContent = attributes.synopsis || "No synopsis is available for this title.";
  const existing = savedManga.find(item => item.id === manga.id);
  document.getElementById("dialogStatus").value = existing?.status || "Want to Read";
  document.getElementById("dialogSave").textContent = existing ? "✓ Update My List" : "＋ Add to My List";
  detailsDialog.showModal();
}

function addOrUpdateManga(manga, status) {
  const record = {
    id: manga.id,
    title: getTitle(manga),
    cover: getCover(manga),
    year: getYear(manga),
    rating: getRating(manga),
    status,
    savedAt: new Date().toLocaleDateString()
  };
  const existingIndex = savedManga.findIndex(item => item.id === manga.id);
  if (existingIndex >= 0) savedManga[existingIndex] = record;
  else savedManga.unshift(record);
  saveLibrary();
  showToast(existingIndex >= 0 ? "Your reading status was updated." : "Added to your library!");
}

function renderLibrary() {
  const counts = {
    All: savedManga.length,
    "Want to Read": savedManga.filter(item => item.status === "Want to Read").length,
    Reading: savedManga.filter(item => item.status === "Reading").length,
    Completed: savedManga.filter(item => item.status === "Completed").length
  };
  document.getElementById("allCount").textContent = counts.All;
  document.getElementById("wantCount").textContent = counts["Want to Read"];
  document.getElementById("readingCount").textContent = counts.Reading;
  document.getElementById("completedCount").textContent = counts.Completed;
  libraryBody.replaceChildren();

  const visible = activeLibraryFilter === "All"
    ? savedManga
    : savedManga.filter(item => item.status === activeLibraryFilter);

  if (visible.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.className = "empty-library";
    cell.textContent = savedManga.length === 0
      ? "Your library is waiting for its first story. Add a manga to get started!"
      : "No titles in this category yet.";
    row.append(cell);
    libraryBody.append(row);
    return;
  }

  visible.forEach(item => {
    const row = document.createElement("tr");
    const titleCell = document.createElement("td");
    const titleWrap = document.createElement("div");
    titleWrap.className = "library-row-title";
    const image = document.createElement("img");
    image.src = item.cover;
    image.alt = `Cover of ${item.title}`;
    const title = document.createElement("span");
    title.textContent = item.title;
    titleWrap.append(image, title);
    titleCell.append(titleWrap);

    const statusCell = document.createElement("td");
    const select = document.createElement("select");
    select.className = "status-select";
    select.setAttribute("aria-label", `Reading status for ${item.title}`);
    ["Want to Read", "Reading", "Completed"].forEach(status => {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      option.selected = item.status === status;
      select.append(option);
    });
    select.addEventListener("change", () => {
      const savedItem = savedManga.find(entry => entry.id === item.id);
      if (savedItem) savedItem.status = select.value;
      saveLibrary();
    });
    statusCell.append(select);

    const dateCell = document.createElement("td");
    dateCell.textContent = item.savedAt || "—";
    const actionCell = document.createElement("td");
    const remove = document.createElement("button");
    remove.className = "remove-button";
    remove.type = "button";
    remove.textContent = "Remove ×";
    remove.addEventListener("click", () => {
      savedManga = savedManga.filter(entry => entry.id !== item.id);
      saveLibrary();
      showToast("Removed from your library.");
    });
    actionCell.append(remove);
    row.append(titleCell, statusCell, dateCell, actionCell);
    libraryBody.append(row);
  });
}

searchForm.addEventListener("submit", event => {
  event.preventDefault();
  const query = searchInput.value.trim();
  if (query.length < 2) {
    formMessage.textContent = "Please enter at least 2 characters to search.";
    searchInput.focus();
    return;
  }
  document.querySelectorAll(".chip").forEach(chip => chip.classList.remove("active"));
  loadResults({ query });
});

document.getElementById("quickFilters").addEventListener("click", event => {
  const chip = event.target.closest(".chip");
  if (!chip) return;
  document.querySelectorAll(".chip").forEach(item => item.classList.toggle("active", item === chip));
  const query = chip.dataset.query === "popular" ? "" : chip.dataset.query;
  searchInput.value = "";
  loadResults({ query });
});

loadMoreButton.addEventListener("click", () => loadResults({ query: currentQuery, append: true }));

document.getElementById("dialogSave").addEventListener("click", () => {
  if (!selectedManga) return;
  addOrUpdateManga(selectedManga, document.getElementById("dialogStatus").value);
  detailsDialog.close();
});

document.getElementById("dialogClose").addEventListener("click", () => detailsDialog.close());
detailsDialog.addEventListener("click", event => {
  if (event.target === detailsDialog) detailsDialog.close();
});

document.getElementById("heroSave").addEventListener("click", async () => {
  try {
    const results = await fetchManga({ query: "Death Note", page: 0 });
    const deathNote = results.find(item => getTitle(item).toLowerCase().includes("death note")) || results[0];
    if (deathNote) addOrUpdateManga(deathNote, "Want to Read");
    else showToast("Death Note could not be found right now.");
  } catch (error) {
    showToast("Connect to the internet to add Death Note.");
  }
});

document.querySelectorAll(".library-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    activeLibraryFilter = tab.dataset.status;
    document.querySelectorAll(".library-tab").forEach(item => item.classList.toggle("active", item === tab));
    renderLibrary();
  });
});

document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("light");
});

document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach(item => item.classList.toggle("active", item === link));
  });
});

renderLibrary();
updateSavedCount();
loadTrending();
loadResults();
