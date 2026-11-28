const API_URL = "";

function getToken() {
  return localStorage.getItem("token");
}

function setToken(token) {
  localStorage.setItem("token", token);
  actualizarBotonLogout();
}

function clearToken() {
  localStorage.removeItem("token");
  actualizarBotonLogout();
}

function actualizarBotonLogout() {
  const btnLogout = document.getElementById("btn-logout");
  if (!btnLogout) return;
  if (getToken()) {
    btnLogout.classList.remove("d-none");
  } else {
    btnLogout.classList.add("d-none");
  }
}

async function apiFetch(endpoint, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  const token = getToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}

function formatearFechaInput(fechaStr) {
  if (!fechaStr) return "";
  const fecha = new Date(fechaStr);
  if (Number.isNaN(fecha.getTime())) return "";
  const offset = fecha.getTimezoneOffset() * 60000;
  return new Date(fecha.getTime() - offset).toISOString().slice(0, 16);
}

function formatearFechaTexto(fechaStr) {
  if (!fechaStr) return "-";
  const fecha = new Date(fechaStr);
  if (Number.isNaN(fecha.getTime())) return fechaStr;
  return fecha.toLocaleString("es-BO");
}

async function cargarLibros() {
  const tbody = document.getElementById("tabla-libros");
  if (!tbody) return;
  const { ok, data } = await apiFetch("/api/libros");
  if (!ok) return;
  tbody.innerHTML = "";
  data.forEach((libro) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${libro.id}</td>
      <td>${libro.titulo}</td>
      <td>${libro.autor}</td>
      <td>${libro.stock}</td>
      <td>
        <button class="btn btn-sm btn-warning me-1" onclick="cargarLibroEnFormulario(${libro.id})">Editar</button>
        <button class="btn btn-sm btn-danger" onclick="eliminarLibroPorId(${libro.id})">Eliminar</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

async function cargarLibroEnFormulario(id) {
  const { ok, data } = await apiFetch(`/api/libros/${id}`);
  if (!ok) {
    alert(data.Error || data.error || "No se encontró el libro");
    return;
  }
  document.getElementById("buscar-libro-id").value = data.id;
  document.getElementById("edit-titulo").value = data.titulo;
  document.getElementById("edit-autor").value = data.autor;
  document.getElementById("edit-stock").value = data.stock;
  document.getElementById("form-editar-libro").classList.remove("d-none");
}

async function eliminarLibroPorId(id) {
  const { ok, data } = await apiFetch(`/api/libros/${id}`, { method: "DELETE" });
  if (!ok) {
    alert(data.error || data.msg || "No se pudo eliminar el libro");
    return;
  }
  if (document.getElementById("buscar-libro-id").value == id) {
    document.getElementById("form-editar-libro").classList.add("d-none");
  }
  cargarLibros();
}

function initLibros() {
  const formAdd = document.getElementById("form-agregar-libro");
  if (!formAdd) return;

  cargarLibros();

  document.getElementById("btn-refrescar-libros").addEventListener("click", cargarLibros);

  formAdd.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      titulo: document.getElementById("add-titulo").value.trim(),
      autor: document.getElementById("add-autor").value.trim(),
      stock: parseInt(document.getElementById("add-stock").value, 10)
    };
    const { ok, data } = await apiFetch("/api/libros", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    if (!ok) {
      alert(data.error || data.msg || "Error al guardar libro");
      return;
    }
    formAdd.reset();
    cargarLibros();
  });

  document.getElementById("btn-buscar-libro").addEventListener("click", () => {
    const id = document.getElementById("buscar-libro-id").value;
    if (id) cargarLibroEnFormulario(id);
  });

  document.getElementById("form-editar-libro").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("buscar-libro-id").value;
    const payload = {
      titulo: document.getElementById("edit-titulo").value.trim(),
      autor: document.getElementById("edit-autor").value.trim(),
      stock: parseInt(document.getElementById("edit-stock").value, 10)
    };
    const { ok, data } = await apiFetch(`/api/libros/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
    if (!ok) {
      alert(data.error || data.msg || "Error al modificar libro");
      return;
    }
    cargarLibros();
  });

  document.getElementById("btn-eliminar-libro").addEventListener("click", () => {
    const id = document.getElementById("buscar-libro-id").value;
    if (id) eliminarLibroPorId(id);
  });
}

async function cargarPrestamos() {
  const tbody = document.getElementById("tabla-prestamos");
  if (!tbody) return;
  const { ok, data } = await apiFetch("/api/prestamos");
  if (!ok) return;
  tbody.innerHTML = "";
  data.forEach((p) => {
    const tr = document.createElement("tr");
    const badgeClass = p.estado === "devuelto" ? "bg-success" : "bg-warning text-dark";
    const btnDevolver = p.estado === "pendiente"
      ? `<button class="btn btn-sm btn-primary me-1" onclick="devolverPrestamoPorId(${p.id})">Devolver</button>`
      : "";
    tr.innerHTML = `
      <td>${p.id}</td>
      <td>${p.libro_id}</td>
      <td>${p.estudiante}</td>
      <td>${formatearFechaTexto(p.fecha_prestamo)}</td>
      <td><span class="badge ${badgeClass}">${p.estado}</span></td>
      <td>${formatearFechaTexto(p.fecha_devolucion)}</td>
      <td>
        ${btnDevolver}
        <button class="btn btn-sm btn-warning me-1" onclick="cargarPrestamoEnFormulario(${p.id})">Editar</button>
        <button class="btn btn-sm btn-danger" onclick="eliminarPrestamoPorId(${p.id})">Eliminar</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

async function cargarPrestamoEnFormulario(id) {
  const { ok, data } = await apiFetch(`/api/prestamos/${id}`);
  if (!ok) {
    alert(data.Error || data.error || "No se encontró el préstamo");
    return;
  }
  document.getElementById("buscar-prestamo-id").value = data.id;
  document.getElementById("edit-libro-id").value = data.libro_id;
  document.getElementById("edit-estudiante").value = data.estudiante;
  document.getElementById("edit-estado").value = data.estado;
  document.getElementById("edit-fecha-prestamo").value = formatearFechaInput(data.fecha_prestamo);
  document.getElementById("edit-fecha-devolucion").value = formatearFechaInput(data.fecha_devolucion);
  document.getElementById("form-editar-prestamo").classList.remove("d-none");
}

async function devolverPrestamoPorId(id) {
  const { ok, data } = await apiFetch(`/api/prestamos/${id}/devolver`, { method: "PUT" });
  if (!ok) {
    alert(data.error || data.msg || "No se pudo devolver el préstamo");
    return;
  }
  cargarPrestamos();
}

async function eliminarPrestamoPorId(id) {
  const { ok, data } = await apiFetch(`/api/prestamos/${id}`, { method: "DELETE" });
  if (!ok) {
    alert(data.error || data.msg || "No se pudo eliminar el préstamo");
    return;
  }
  if (document.getElementById("buscar-prestamo-id").value == id) {
    document.getElementById("form-editar-prestamo").classList.add("d-none");
  }
  cargarPrestamos();
}

function initPrestamos() {
  const formAdd = document.getElementById("form-agregar-prestamo");
  if (!formAdd) return;

  cargarPrestamos();

  document.getElementById("btn-refrescar-prestamos").addEventListener("click", cargarPrestamos);

  formAdd.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      libro_id: parseInt(document.getElementById("add-libro-id").value, 10),
      estudiante: document.getElementById("add-estudiante").value.trim()
    };
    const { ok, data } = await apiFetch("/api/prestamos", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    if (!ok) {
      alert(data.error || data.msg || "Error al registrar préstamo");
      return;
    }
    formAdd.reset();
    cargarPrestamos();
  });

  document.getElementById("btn-buscar-prestamo").addEventListener("click", () => {
    const id = document.getElementById("buscar-prestamo-id").value;
    if (id) cargarPrestamoEnFormulario(id);
  });

  document.getElementById("form-editar-prestamo").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("buscar-prestamo-id").value;
    const fechaDev = document.getElementById("edit-fecha-devolucion").value;
    const payload = {
      libro_id: parseInt(document.getElementById("edit-libro-id").value, 10),
      estudiante: document.getElementById("edit-estudiante").value.trim(),
      estado: document.getElementById("edit-estado").value,
      fecha_prestamo: document.getElementById("edit-fecha-prestamo").value.replace("T", " "),
      fecha_devolucion: fechaDev ? fechaDev.replace("T", " ") : null
    };
    const { ok, data } = await apiFetch(`/api/prestamos/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
    if (!ok) {
      alert(data.error || data.msg || "Error al modificar préstamo");
      return;
    }
    cargarPrestamos();
  });

  document.getElementById("btn-eliminar-prestamo").addEventListener("click", () => {
    const id = document.getElementById("buscar-prestamo-id").value;
    if (id) eliminarPrestamoPorId(id);
  });
}

function initUsuarios() {
  const formLogin = document.getElementById("form-login");
  const formReg = document.getElementById("form-registro-usuario");
  const estado = document.getElementById("estado-sesion");
  if (!formLogin || !formReg) return;

  if (getToken() && estado) {
    estado.textContent = "Sesión activa con token JWT.";
  }

  formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      username: document.getElementById("login-username").value.trim(),
      password: document.getElementById("login-password").value
    };
    const { ok, data } = await apiFetch("/api/login", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    if (!ok) {
      alert(data.error || "Error al iniciar sesión");
      return;
    }
    setToken(data.access_token);
    if (estado) {
      estado.textContent = `Sesión iniciada como ${data.username} (${data.rol}).`;
    }
    formLogin.reset();
  });

  formReg.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      username: document.getElementById("reg-username").value.trim(),
      password: document.getElementById("reg-password").value,
      rol: document.getElementById("reg-rol").value
    };
    const { ok, data } = await apiFetch("/api/usuarios", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    if (!ok) {
      alert(data.error || "Error al registrar usuario");
      return;
    }
    alert("Usuario registrado");
    formReg.reset();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  actualizarBotonLogout();
  const btnLogout = document.getElementById("btn-logout");
  if (btnLogout) {
    btnLogout.addEventListener("click", () => {
      clearToken();
      const estado = document.getElementById("estado-sesion");
      if (estado) estado.textContent = "No has iniciado sesión.";
    });
  }
  initLibros();
  initPrestamos();
  initUsuarios();
});