const API_URL = "/api/productos";
const HOLA_URL = "/hola";

const colores = [
    "#e74c3c", "#27ae60", "#2980b9", "#8e44ad",
    "#f39c12", "#16a085", "#d35400", "#c0392b", "#2c3e50"
];

const parrafo        = document.getElementById("parrafo");
const subtitulo      = document.getElementById("subtitulo");
const tbody          = document.getElementById("tbodyProductos");
const mensajeEstado  = document.getElementById("mensajeEstado");

const btnAgregar     = document.getElementById("btnAgregar");
const modal          = document.getElementById("modal");
const btnCerrarModal = document.getElementById("btnCerrarModal");
const btnCancelar    = document.getElementById("btnCancelar");

const formProducto   = document.getElementById("formProducto");
const inputId        = document.getElementById("productoId");
const inputNombre    = document.getElementById("nombre");
const inputPrecio    = document.getElementById("precio");
const tituloModal    = document.getElementById("tituloModal");
const errorForm      = document.getElementById("errorForm");

// ------------------------------------------------------------------
// Inicialización
// ------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
    cargarMensajeHola();
    cargarProductos();

    btnAgregar.addEventListener("click", () => {
        cambiarColores();
        abrirModal();
    });

    btnCerrarModal.addEventListener("click", cerrarModal);
    btnCancelar.addEventListener("click", cerrarModal);

    modal.addEventListener("click", (e) => {
        if (e.target === modal) cerrarModal();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !modal.classList.contains("oculto")) {
            cerrarModal();
        }
    });

    formProducto.addEventListener("submit", guardarProducto);
});

// ------------------------------------------------------------------
// Mensaje del controlador /hola
// ------------------------------------------------------------------
async function cargarMensajeHola() {
    try {
        const r = await fetch(HOLA_URL);
        if (!r.ok) throw new Error("HTTP " + r.status);
        subtitulo.textContent = await r.text();
    } catch (e) {
        subtitulo.textContent = "(no se pudo cargar /hola)";
    }
}

// ------------------------------------------------------------------
// Cambia el color del párrafo (TP1) y del propio botón en cada click.
// Garantiza que el color del botón sea distinto al actual para que
// el cambio siempre se vea.
// ------------------------------------------------------------------
function cambiarColores() {
    const iParrafo = Math.floor(Math.random() * colores.length);
    parrafo.style.color = colores[iParrafo];

    let iBoton;
    do {
        iBoton = Math.floor(Math.random() * colores.length);
    } while (colores[iBoton] === btnAgregar.style.backgroundColor && colores.length > 1);

    btnAgregar.style.backgroundColor = colores[iBoton];
    btnAgregar.style.color = "#ffffff";
}

// ------------------------------------------------------------------
// Listar productos
// ------------------------------------------------------------------
async function cargarProductos() {
    try {
        const r = await fetch(API_URL);
        if (!r.ok) throw new Error("HTTP " + r.status);
        const productos = await r.json();
        renderizarTabla(productos);
    } catch (e) {
        tbody.innerHTML =
            `<tr><td colspan="4" class="vacio">Error al cargar productos: ${escapar(e.message)}</td></tr>`;
    }
}

function renderizarTabla(productos) {
    if (!productos || productos.length === 0) {
        tbody.innerHTML =
            `<tr><td colspan="4" class="vacio">No hay productos cargados.</td></tr>`;
        return;
    }

    tbody.innerHTML = productos.map(p => `
        <tr>
            <td>${p.id}</td>
            <td>${escapar(p.nombre ?? "")}</td>
            <td class="col-precio">${formatearPrecio(p.precio)}</td>
            <td class="col-acciones">
                <button type="button"
                        class="boton boton-pequeno boton-editar"
                        data-id="${p.id}">Editar</button>
                <button type="button"
                        class="boton boton-pequeno boton-eliminar"
                        data-id="${p.id}">Eliminar</button>
            </td>
        </tr>
    `).join("");

    tbody.querySelectorAll(".boton-editar").forEach(btn => {
        btn.addEventListener("click", () => editarProducto(Number(btn.dataset.id)));
    });
    tbody.querySelectorAll(".boton-eliminar").forEach(btn => {
        btn.addEventListener("click", () => eliminarProducto(Number(btn.dataset.id)));
    });
}

// ------------------------------------------------------------------
// Modal: abrir / cerrar
// ------------------------------------------------------------------
function abrirModal(producto) {
    errorForm.textContent = "";
    if (producto) {
        tituloModal.textContent = "Editar producto";
        inputId.value     = producto.id;
        inputNombre.value = producto.nombre ?? "";
        inputPrecio.value = producto.precio ?? "";
    } else {
        tituloModal.textContent = "Nuevo producto";
        formProducto.reset();
        inputId.value = "";
    }
    modal.classList.remove("oculto");
    setTimeout(() => inputNombre.focus(), 50);
}

function cerrarModal() {
    modal.classList.add("oculto");
    formProducto.reset();
    inputId.value = "";
    errorForm.textContent = "";
}

// ------------------------------------------------------------------
// Editar / Eliminar
// ------------------------------------------------------------------
async function editarProducto(id) {
    try {
        const r = await fetch(`${API_URL}/${id}`);
        if (!r.ok) throw new Error("HTTP " + r.status);
        const producto = await r.json();
        abrirModal(producto);
    } catch (e) {
        mostrarMensaje("No se pudo obtener el producto: " + e.message, true);
    }
}

async function eliminarProducto(id) {
    if (!confirm(`¿Eliminar el producto con id ${id}?`)) return;
    try {
        const r = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
        if (!r.ok && r.status !== 204) throw new Error("HTTP " + r.status);
        mostrarMensaje(`Producto ${id} eliminado.`);
        cargarProductos();
    } catch (e) {
        mostrarMensaje("Error al eliminar: " + e.message, true);
    }
}

// ------------------------------------------------------------------
// Guardar (alta o edición) desde el formulario
// ------------------------------------------------------------------
async function guardarProducto(ev) {
    ev.preventDefault();
    errorForm.textContent = "";

    const nombre = inputNombre.value.trim();
    const precio = parseFloat(inputPrecio.value);

    if (!nombre) {
        errorForm.textContent = "El nombre es obligatorio.";
        return;
    }
    if (isNaN(precio) || precio < 0) {
        errorForm.textContent = "El precio debe ser un número mayor o igual a 0.";
        return;
    }

    const id      = inputId.value;
    const esEdicion = Boolean(id);
    const url     = esEdicion ? `${API_URL}/${id}` : API_URL;
    const metodo  = esEdicion ? "PUT" : "POST";

    try {
        const r = await fetch(url, {
            method: metodo,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nombre, precio })
        });
        if (!r.ok) throw new Error("HTTP " + r.status);

        cerrarModal();
        mostrarMensaje(esEdicion
            ? `Producto ${id} actualizado.`
            : "Producto creado correctamente.");
        cargarProductos();
    } catch (e) {
        errorForm.textContent = "Error al guardar: " + e.message;
    }
}

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------
function mostrarMensaje(texto, esError = false) {
    mensajeEstado.textContent = texto;
    mensajeEstado.classList.toggle("error", esError);
    clearTimeout(mostrarMensaje._t);
    mostrarMensaje._t = setTimeout(() => {
        mensajeEstado.textContent = "";
        mensajeEstado.classList.remove("error");
    }, 4000);
}

function formatearPrecio(valor) {
    if (valor == null || isNaN(valor)) return "-";
    return new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 2
    }).format(valor);
}

function escapar(str) {
    return String(str)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}
