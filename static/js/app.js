const API_URL = "";
let librosCache = [];

function getToken() {
    return localStorage.getItem("token");
}

function getRol() {
    return localStorage.getItem("rol");
}

function getUsuario() {
    return localStorage.getItem("username");
}

function setSesion(token, username, rol) {
    localStorage.setItem("token", token);
    localStorage.setItem("username", username);
    localStorage.setItem("rol", rol);
    aplicarPermisosUI();
}

function clearSesion() {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("rol");
    aplicarPermisosUI();
}

function aplicarPermisosUI() {
    const token = getToken();
    const rol = getRol();
    const btnLogout = document.getElementById("btn-logout");
    const badgeRol = document.getElementById("badge-rol");
    const navUsuarios = document.getElementById("nav-item-usuarios");
    const cardUsuarios = document.getElementById("card-acceso-usuarios");

    if (btnLogout) {
        btnLogout.classList.toggle("d-none", !token);
    }
    if (badgeRol) {
        if (token && rol) {
            badgeRol.textContent = rol;
            badgeRol.classList.remove("d-none");
        } else {
            badgeRol.classList.add("d-none");
        }
    }

    const esAdmin = rol === "admin";
    if (navUsuarios) navUsuarios.classList.toggle("d-none", !esAdmin);
    if (cardUsuarios) cardUsuarios.classList.toggle("d-none", !esAdmin);

    const divAgregarLibro = document.getElementById("div-agregar-libro");
    const divLibroId = document.getElementById("div-libro-id");
    const btnEliminarLibro = document.getElementById("btn-eliminar-libro");
    const formEditarLibro = document.getElementById("form-editar-libro");

    if (divAgregarLibro) {
        divAgregarLibro.classList.toggle("d-none", !(rol === "admin" || rol === "operador"));
    }
    if (divLibroId) {
        divLibroId.classList.toggle("d-none", !esAdmin);
    }
    if (btnEliminarLibro) {
        btnEliminarLibro.classList.toggle("d-none", !esAdmin);
    }
    if (formEditarLibro && !esAdmin) {
        formEditarLibro.classList.add("d-none");
    }

    const divAgregarPrestamo = document.getElementById("div-agregar-prestamo");
    const divTodosPrestamos = document.getElementById("div-todos-prestamos");
    const divPrestamoId = document.getElementById("div-prestamo-id");
    const btnEliminarPrestamo = document.getElementById("btn-eliminar-prestamo");
    const formEditarPrestamo = document.getElementById("form-editar-prestamo");

    if (divAgregarPrestamo) {
        divAgregarPrestamo.classList.remove("d-none");
    }
    if (divTodosPrestamos) {
        divTodosPrestamos.classList.toggle("d-none", !token);
    }
    if (divPrestamoId) {
        divPrestamoId.classList.toggle("d-none", !(rol === "admin" || rol === "operador"));
    }
    if (btnEliminarPrestamo) {
        btnEliminarPrestamo.classList.toggle("d-none", !esAdmin);
    }
    if (formEditarPrestamo && rol !== "admin" && rol !== "operador") {
        formEditarPrestamo.classList.add("d-none");
    }

    const avisoNoAdmin = document.getElementById("aviso-no-admin");
    const divGestionUsuarios = document.getElementById("div-gestion-usuarios");
    if (avisoNoAdmin && divGestionUsuarios) {
        avisoNoAdmin.classList.toggle("d-none", esAdmin);
        divGestionUsuarios.classList.toggle("d-none", !esAdmin);
    }

    const estado = document.getElementById("estado-sesion");
    if (estado) {
        if (token && rol) {
            estado.textContent = `Sesión iniciada como ${getUsuario()} (${rol}).`;
        } else {
            estado.textContent = "No has iniciado sesión.";
        }
    }
    const puedeVerPrestamos = rol === "admin" || rol === "operador";
    if (divAgregarPrestamo) {
        divAgregarPrestamo.classList.remove("d-none");
    }
    if (divTodosPrestamos) {
        divTodosPrestamos.classList.toggle("d-none", !puedeVerPrestamos);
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
    const rol = getRol();
    const { ok, data } = await apiFetch("/api/libros");
    if (!ok) return;
    tbody.innerHTML = "";
    data.forEach((libro) => {
        const tr = document.createElement("tr");
        let acciones = `<span class="text-muted small">Solo lectura</span>`;
        if (rol === "admin") {
            acciones = `
        <button class="btn btn-sm btn-warning me-1" onclick="cargarLibroEnFormulario(${libro.id})">Editar</button>
        <button class="btn btn-sm btn-danger" onclick="eliminarLibroPorId(${libro.id})">Eliminar</button>
      `;
        }
        tr.innerHTML = `
      <td>${libro.id}</td>
      <td>${libro.titulo}</td>
      <td>${libro.autor}</td>
      <td>${libro.stock}</td>
      <td>${acciones}</td>
    `;
        tbody.appendChild(tr);
    });
}

async function cargarLibroEnFormulario(id) {
    const { ok, data } = await apiFetch(`/api/libros/${id}`);
    if (!ok) {
        mostrarAviso(data.error || data.Error || data.msg || "No se encontro el libro", "danger");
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
        mostrarAviso(data.error || data.Error || data.msg || "No se pudo eliminar el libro", "danger");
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
            mostrarAviso(data.error || data.Error || data.msg || "Error al guardar libro", "danger");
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
            mostrarAviso(data.error || data.Error || data.msg || "Error al modificar libro", "danger");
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
    const rol = getRol();
    if (!getToken() || (rol !== "admin" && rol !== "operador")) {
        tbody.innerHTML = "";
        return;
    }
    const { ok, data } = await apiFetch("/api/prestamos");
    if (!ok) {
        tbody.innerHTML = "";
        return;
    }
    tbody.innerHTML = "";
    data.forEach((p) => {
        const tr = document.createElement("tr");
        const badgeClass = p.estado === "devuelto" ? "bg-success" : "bg-warning text-dark";
        let acciones = `<span class="text-muted small">-</span>`;
        if (rol === "admin" || rol === "operador") {
            const btnDevolver = p.estado === "pendiente"
                ? `<button class="btn btn-sm btn-primary me-1" onclick="devolverPrestamoPorId(${p.id})">Devolver</button>`
                : "";
            const btnEditar = `<button class="btn btn-sm btn-warning me-1" onclick="cargarPrestamoEnFormulario(${p.id})">Editar</button>`;
            const btnEliminar = rol === "admin"
                ? `<button class="btn btn-sm btn-danger" onclick="eliminarPrestamoPorId(${p.id})">Eliminar</button>`
                : "";
            acciones = `${btnDevolver}${btnEditar}${btnEliminar}`;
        }
        tr.innerHTML = `
      <td>${p.id}</td>
      <td>${p.libro_titulo}</td>
      <td>${p.estudiante}</td>
      <td>${formatearFechaTexto(p.fecha_prestamo)}</td>
      <td><span class="badge ${badgeClass}">${p.estado}</span></td>
      <td>${formatearFechaTexto(p.fecha_devolucion)}</td>
      <td>${acciones}</td>
    `;
        tbody.appendChild(tr);
    });
}

async function cargarPrestamoEnFormulario(id) {
    const { ok, data } = await apiFetch(`/api/prestamos/${id}`);
    if (!ok) {
        mostrarAviso(data.error || data.Error || data.msg || "No se encontro el prestamo", "danger");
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
        mostrarAviso(data.error || data.Error || data.msg || "No se pudo devolver el prestamo", "danger");
        return;
    }
    await cargarSelectorLibros();
    cargarPrestamos();
}

async function eliminarPrestamoPorId(id) {
    const { ok, data } = await apiFetch(`/api/prestamos/${id}`, { method: "DELETE" });
    if (!ok) {
        mostrarAviso(data.error || data.Error || data.msg || "No se pudo eliminar el prestamo", "danger");
        return;
    }
    if (document.getElementById("buscar-prestamo-id").value == id) {
        document.getElementById("form-editar-prestamo").classList.add("d-none");
    }
    await cargarSelectorLibros();
    cargarPrestamos();
}

async function cargarSelectorLibros() {
    const select = document.getElementById("add-libro-id");
    if (!select) return;
    const { ok, data } = await apiFetch("/api/libros");
    if (!ok) return;
    librosCache = Array.isArray(data) ? data : [];
    select.innerHTML = `<option value="">Elige un libro</option>`;
    librosCache.forEach((libro) => {
        const option = document.createElement("option");
        option.value = libro.id;
        option.textContent = `${libro.titulo} (Stock: ${libro.stock})`;
        option.disabled = Number(libro.stock) <= 0;
        select.appendChild(option);
    });
    actualizarInfoStock();
}

function actualizarInfoStock() {
    const select = document.getElementById("add-libro-id");
    const info = document.getElementById("info-stock-libro");
    const btn = document.getElementById("btn-registrar-prestamo");
    if (!select || !info || !btn) return;

    const libro = librosCache.find((l) => String(l.id) === String(select.value));
    if (!libro) {
        info.textContent = "Selecciona un libro para ver su stock.";
        btn.disabled = false;
        return;
    }

    if (Number(libro.stock) > 0) {
        info.textContent = `Stock disponible: ${libro.stock}`;
        btn.disabled = false;
    } else {
        info.textContent = "Sin stock disponible (0)";
        btn.disabled = true;
    }
}

function initPrestamos() {
    const formAdd = document.getElementById("form-agregar-prestamo");
    if (!formAdd) return;

    cargarSelectorLibros();
    cargarPrestamos();

    document.getElementById("add-libro-id").addEventListener("change", actualizarInfoStock);

    document.getElementById("btn-refrescar-prestamos").addEventListener("click", () => {
        cargarSelectorLibros();
        cargarPrestamos();
    });

    formAdd.addEventListener("submit", async (e) => {
        e.preventDefault();
        const libroId = parseInt(document.getElementById("add-libro-id").value, 10);
        const libro = librosCache.find((l) => l.id === libroId);
        if (!libro || Number(libro.stock) <= 0) {
            mostrarAviso("El libro no tiene stock disponible", "info");
            return;
        }
        const payload = {
            libro_id: libroId,
            estudiante: document.getElementById("add-estudiante").value.trim()
        };
        const { ok, data } = await apiFetch("/api/prestamos", {
            method: "POST",
            body: JSON.stringify(payload)
        });
        if (!ok) {
            mostrarAviso(data.error || data.Error || data.msg || "Error al registrar préstamo", "danger");
            return;
        }
        formAdd.reset();
        await cargarSelectorLibros();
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
            mostrarAviso(data.error || data.Error || data.msg || "Error al modificar préstamo", "danger");
            return;
        }
        await cargarSelectorLibros();
        cargarPrestamos();
    });

    document.getElementById("btn-eliminar-prestamo").addEventListener("click", () => {
        const id = document.getElementById("buscar-prestamo-id").value;
        if (id) eliminarPrestamoPorId(id);
    });
}

async function verificarApi() {
    const badge = document.getElementById("estado-api");
    if (!badge) return;
    try {
        const response = await fetch(`${API_URL}/api/libros`);
        if (!response.ok) {
            badge.className = "badge bg-danger";
            badge.textContent = `Error API (${response.status})`;
            return;
        }
        badge.className = "badge bg-success";
        badge.textContent = "API conectada";
    } catch (err) {
        badge.className = "badge bg-danger";
        badge.textContent = `Sin conexión: ${err.message}`;
    }
}

function initInicio() {
    verificarApi();

    const formLogin = document.getElementById("form-login");
    if (!formLogin) return;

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
            mostrarAviso(data.error || data.Error || data.msg || "Error al iniciar sesión", "danger");
            return;
        }
        setSesion(data.access_token, data.username, data.rol);
        formLogin.reset();
    });
}

function initUsuarios() {
    const formReg = document.getElementById("form-registro-usuario");
    if (!formReg) return;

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
            mostrarAviso(data.error || data.Error || data.msg || "Error al registrar usuario", "danger");
            return;
        }
        mostrarAviso("Usuario registrado", "success");
        formReg.reset();
    });
}

document.addEventListener("DOMContentLoaded", () => {
    aplicarPermisosUI();
    const btnLogout = document.getElementById("btn-logout");
    if (btnLogout) {
        btnLogout.addEventListener("click", () => {
            clearSesion();
            cargarLibros();
            cargarPrestamos();
        });
    }
    initInicio();
    initLibros();
    initPrestamos();
    initUsuarios();
});