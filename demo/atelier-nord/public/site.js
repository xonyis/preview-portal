// Filtres de la page projets + faux envoi du formulaire de contact.
const filters = document.querySelectorAll("[data-filter]");
filters.forEach((button) => {
  button.addEventListener("click", () => {
    filters.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    const value = button.dataset.filter;
    document.querySelectorAll("article.card[data-type]").forEach((card) => {
      card.hidden = value !== "tous" && card.dataset.type !== value;
    });
  });
});

const form = document.getElementById("contact-form");
form?.addEventListener("submit", (event) => {
  event.preventDefault();
  document.getElementById("sent")?.classList.add("show");
  form.reset();
});
