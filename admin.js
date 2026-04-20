import { supabase } from './app.js';

// --- 1. ESCUDO DE SEGURIDAD CORREGIDO ---
function verificarAccesoAdmin() {
    const sesion = localStorage.getItem('usuario_pancito');
    
    // Si no hay nada en el storage, bloqueo inmediato
    if (!sesion) {
        console.warn("Sin sesión detectada. Redirigiendo...");
        window.location.replace('login.html'); // Usamos replace para que no pueda volver atrás
        return;
    }

    const usuarioLogueado = JSON.parse(sesion);
    
    // Si existe sesión pero NO es admin
    if (usuarioLogueado.rol !== 'admin') {
        alert("⚠️ Acceso Denegado: Se requieren permisos de administrador.");
        window.location.replace('index.html');
    }
    
    console.log("Acceso concedido a:", usuarioLogueado.nombre);
}

// Ejecutamos la verificación
verificarAccesoAdmin();

let productosLocales = []; 

// --- 2. GESTIÓN DE PRODUCTOS (Alta, Baja y Modificación) ---

// ALTA: Guardar producto
async function guardarProducto() {
    const nombre = document.getElementById('admin-nombre').value;
    const precio = parseFloat(document.getElementById('admin-precio').value);
    const categoria = document.getElementById('admin-categoria').value;
    const descripcion = document.getElementById('admin-descripcion').value;
    const imagen_url = document.getElementById('admin-url').value;

    if (!nombre || !precio) {
        alert("¡Ojo! El nombre y el precio son obligatorios.");
        return;
    }

    try {
        const { error } = await supabase
            .from('productos')
            .insert([{ nombre, precio, categoria, descripcion, imagen_url }]);

        if (error) throw error;

        alert("¡Pan horneado y listo en la base de datos! 🥐");
        location.reload(); 

    } catch (err) {
        alert("Error al guardar: " + err.message);
    }
}

// CARGAR INVENTARIO
async function cargarInventario() {
    try {
        const { data, error } = await supabase
            .from('productos')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        productosLocales = data;
        renderizarTabla(productosLocales);
    } catch (err) {
        console.error("Error al cargar inventario:", err);
    }
}

function renderizarTabla(lista) {
    const tabla = document.getElementById('cuerpo-tabla');
    if (!tabla) return;
    
    tabla.innerHTML = '';
    lista.forEach(p => {
        const tr = document.createElement('tr');
        // EL ORDEN DEBE SER: 1. Nombre, 2. Precio, 3. Acciones
        tr.innerHTML = `
            <td><strong>${p.nombre}</strong></td>
            <td>$${p.precio.toFixed(2)}</td> 
            <td>
                <button onclick="editarPrecio('${p.id}')" style="background:#3b82f6; color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer;">✏️</button>
                <button class="btn-borrar" data-id="${p.id}" style="background:#ef4444; color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer;">🗑️</button>
            </td>
        `;
        tabla.appendChild(tr);
    });

    // Re-vincular eventos de borrado
    document.querySelectorAll('.btn-borrar').forEach(btn => {
        btn.onclick = async () => {
            const id = btn.getAttribute('data-id');
            if (confirm("¿Seguro que quieres quitar este pan?")) {
                const { error } = await supabase.from('productos').delete().eq('id', id);
                if (!error) cargarInventario();
            }
        };
    });
}

    // BAJA: Borrar producto
    document.querySelectorAll('.btn-borrar').forEach(btn => {
        btn.onclick = async () => {
            const id = btn.getAttribute('data-id');
            if (confirm("¿Seguro que quieres quitar este pan del menú?")) {
                const { error } = await supabase.from('productos').delete().eq('id', id);
                if (!error) cargarInventario();
            }
        };
    });

// MODIFICACIÓN: Editar precio (Punto 8.a)
window.editarPrecio = async (id) => {
    const nuevoPrecio = prompt("Introduce el nuevo precio:");
    if (!nuevoPrecio || isNaN(nuevoPrecio)) return;

    const { error } = await supabase
        .from('productos')
        .update({ precio: parseFloat(nuevoPrecio) })
        .eq('id', id);

    if (!error) cargarInventario();
    else alert("Error al editar: " + error.message);
};

// --- 3. GESTIÓN DE USUARIOS Y BAJA LÓGICA (Punto iii) ---

async function cargarUsuarios() {
    const contenedor = document.getElementById('cuerpo-tabla-usuarios');
    if (!contenedor) return;

    const { data, error } = await supabase.from('usuarios').select('*');
    if (error) return;

    contenedor.innerHTML = '';
    data.forEach(u => {
        const tr = document.createElement('tr');
        // Si el usuario está inactivo (activo === false), le ponemos un estilo gris
        tr.style.opacity = u.activo ? "1" : "0.5";
        
        tr.innerHTML = `
            <td>${u.nombre}</td>
            <td>${u.rol}</td>
            <td>${u.activo ? '<span style="color:green">Activo</span>' : '<span style="color:red">Inactivo</span>'}</td>
            <td>
                ${u.activo ? `<button onclick="bajaLogicaUsuario('${u.id}')" style="background:#f97316; color:white; border:none; padding:5px 10px; border-radius:5px; cursor:pointer;">🚫 Dar de Baja</button>` : '---'}
            </td>
        `;
        contenedor.appendChild(tr);
    });
}

// FUNCIÓN DE BAJA LÓGICA (No borra, solo desactiva)
window.bajaLogicaUsuario = async (id) => {
    if (!confirm("¿Aplicar baja lógica a este usuario? Ya no podrá acceder pero sus datos seguirán en el sistema.")) return;

    const { error } = await supabase
        .from('usuarios')
        .update({ activo: false }) // Aquí cumplimos el punto iii
        .eq('id', id);

    if (!error) {
        alert("Usuario desactivado exitosamente.");
        cargarUsuarios();
    }
};

// --- 4. FILTROS Y BUSCADOR ---
// (Tu código de filtros y buscador se mantiene igual aquí abajo)
document.querySelectorAll('.btn-filtro').forEach(btn => {
    btn.onclick = () => {
        const cat = btn.getAttribute('data-cat');
        const filtrados = (cat === 'todos') ? productosLocales : productosLocales.filter(p => p.categoria === cat);
        renderizarTabla(filtrados);
    };
});

// ASIGNAR EVENTOS E INICIO
const btnGuardar = document.getElementById('btn-guardar-producto');
if (btnGuardar) btnGuardar.onclick = guardarProducto;

cargarInventario();
cargarUsuarios(); // Cargamos también la lista de usuarios