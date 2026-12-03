
const API_URL = "https://commons.wikimedia.org/w/api.php";
const gallery = document.getElementById("gallery");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const statusMessage = document.getElementById("statusMessage");
const emptyState = document.getElementById("emptyState");
const loadMoreButton = document.getElementById("loadMore");
const galleryTitle = document.getElementById("galleryTitle");
const resultCount = document.getElementById("resultCount");
const categoryButtons = document.querySelectorAll(".category");

let currentQuery = "nature";
let currentOffset = 0;
let isLoading = false;
let hasMore = true;
const RESULTS_PER_PAGE = 24;

function showLoading(message = "Finding something beautiful...") {
  statusMessage.hidden = false;
  statusMessage.innerHTML = `<span class="loader"></span><span>${message}</span>`;
  emptyState.hidden = true;
}

function hideLoading() {
  statusMessage.hidden = true;
}

function showError(message) {
  statusMessage.hidden = false;
  statusMessage.innerHTML = `<span>${message}</span>`;
}

function updateActiveCategory(query) {
  categoryButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.query === query);
  });
}

function makeImageCard(item) {
  const imageUrl = item.imageinfo?.[0]?.thumburl || item.imageinfo?.[0]?.url;
  const originalUrl = item.imageinfo?.[0]?.descriptionurl || "#";
  const title = item.title.replace(/^File:/, "").replace(/_/g, " ");
  const creator = item.imageinfo?.[0]?.extmetadata?.Artist?.value || "Wikimedia contributor";

  const card = document.createElement("article");
  card.className = "image-card";

  const image = document.createElement("img");
  image.src = imageUrl;
  image.alt = title;
  image.loading = "lazy";
  image.decoding = "async";

  image.addEventListener("error", () => card.remove(), { once: true });

  const overlay = document.createElement("div");
  overlay.className = "image-overlay";

  const imageTitle = document.createElement("div");
  imageTitle.className = "image-title";
  imageTitle.textContent = title;

  const imageMeta = document.createElement("div");
  imageMeta.className = "image-meta";
  imageMeta.textContent = `By ${creator.replace(/<[^>]*>/g, "").slice(0, 70)}`;

  const sourceLink = document.createElement("a");
  sourceLink.className = "image-source";
  sourceLink.href = originalUrl;
  sourceLink.target = "_blank";
  sourceLink.rel = "noopener noreferrer";
  sourceLink.textContent = "View original ↗";

  overlay.append(imageTitle, imageMeta, sourceLink);
  card.append(image, overlay);
  return card;
}

async function searchImages(query, reset = true) {
  if (isLoading || !query.trim()) return;

  if (reset) {
    currentQuery = query.trim();
    currentOffset = 0;
    hasMore = true;
    gallery.innerHTML = "";
    galleryTitle.textContent = `Results for "${currentQuery}"`;
    resultCount.textContent = "Discovering images...";
  }

  if (!hasMore) return;

  isLoading = true;
  loadMoreButton.hidden = true;
  showLoading(reset ? "Searching the collection..." : "Loading more images...");

  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `filetype:bitmap ${currentQuery}`,
    gsrnamespace: "6",
    gsrlimit: String(RESULTS_PER_PAGE),
    gsroffset: String(currentOffset),
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "700",
    format: "json",
    origin: "*"
  });

  try {
    const response = await fetch(`${API_URL}?${params.toString()}`);

    if (!response.ok) {
      throw new Error("The image service is temporarily unavailable.");
    }

    const data = await response.json();
    const pages = Object.values(data.query?.pages || {});
    const validPages = pages.filter((page) => page.imageinfo?.[0]);

    if (reset && validPages.length === 0) {
      hideLoading();
      emptyState.hidden = false;
      resultCount.textContent = "No results";
      hasMore = false;
      return;
    }

    validPages.forEach((page) => {
      gallery.appendChild(makeImageCard(page));
    });

    currentOffset += RESULTS_PER_PAGE;
    hasMore = Boolean(data.continue?.gsroffset);
    resultCount.textContent = `${gallery.children.length} images discovered`;
    hideLoading();
    loadMoreButton.hidden = !hasMore || validPages.length === 0;
  } catch (error) {
    showError(`${error.message} Please try again.`);
    if (gallery.children.length > 0) {
      loadMoreButton.hidden = false;
    }
  } finally {
    isLoading = false;
  }
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = searchInput.value.trim();
  if (!query) {
    searchInput.focus();
    return;
  }
  updateActiveCategory("");
  searchImages(query);
});

categoryButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const query = button.dataset.query;
    searchInput.value = "";
    updateActiveCategory(query);
    searchImages(query);
  });
});

document.querySelectorAll(".trend-chip").forEach((button) => {
  button.addEventListener("click", () => {
    const query = button.dataset.query;
    searchInput.value = query;
    updateActiveCategory("");
    searchImages(query);
  });
});

loadMoreButton.addEventListener("click", () => {
  searchImages(currentQuery, false);
});

const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light");
  const isLight = document.body.classList.contains("light");
  themeIcon.textContent = isLight ? "☾" : "☼";
  themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
});

searchImages(currentQuery);
