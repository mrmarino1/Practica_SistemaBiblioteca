function mostrarAviso(mensaje, tipo = "success") {
  const container = document.getElementById("toast-container");
  if (!container) {
    alert(mensaje);
    return;
  }

  const bgMap = {
    success: "text-bg-success",
    danger: "text-bg-danger",
    warning: "text-bg-warning",
    info: "text-bg-info"
  };

  const toastEl = document.createElement("div");
  toastEl.className = `toast align-items-center border-0 toast-animado ${bgMap[tipo] || "text-bg-primary"}`;
  toastEl.setAttribute("role", "alert");
  toastEl.setAttribute("aria-live", "assertive");
  toastEl.setAttribute("aria-atomic", "true");
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body fw-medium">${mensaje}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
    </div>
  `;

  container.appendChild(toastEl);
  const toast = new bootstrap.Toast(toastEl, { delay: 3000 });
  toast.show();

  toastEl.addEventListener("hidden.bs.toast", () => {
    toastEl.remove();
  });
}

function animarTarjetas() {
  const cards = document.querySelectorAll(".card");
  cards.forEach((card, index) => {
    card.style.animationDelay = `${index * 60}ms`;
    card.classList.add("card-entrada");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  animarTarjetas();
});