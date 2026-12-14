const cards = [...document.querySelectorAll(".app-card")];
const filters = [...document.querySelectorAll(".filter")];
const searchInput = document.querySelector("#app-search");
const emptyState = document.querySelector("#empty-state");

let activePlatform = "all";

function updateResults() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  let visibleCount = 0;

  for (const card of cards) {
    const matchesPlatform = activePlatform === "all" || card.dataset.platform.split(" ").includes(activePlatform);
    const matchesSearch = card.dataset.name.toLocaleLowerCase().includes(query);
    const visible = matchesPlatform && matchesSearch;
    card.hidden = !visible;
    if (visible) visibleCount += 1;
  }

  emptyState.hidden = visibleCount > 0;
}

for (const filter of filters) {
  filter.addEventListener("click", () => {
    activePlatform = filter.dataset.filter;
    for (const button of filters) {
      const selected = button === filter;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    updateResults();
  });
}

searchInput.addEventListener("input", updateResults);

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    searchInput.focus();
  }
});
