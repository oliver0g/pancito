import { supabase } from './app.js';

let productosLocales = []; 
let carrito = [];

// 1. CARGAR PRODUCTOS DESDE SUPABASE
async function obtenerProductos() {
    console.log("Conectando a la base de datos de PanCito...");
    const contenedor = document.getElementById('contenedor-productos');
    if (!contenedor) return;

    try {
        const { data, error } = await supabase
            .from('productos') 
            .select('*')
            .order('nombre', { ascending: true });

        if (error) throw error;

        productosLocales = data;
        renderizar(productosLocales); // Dibujamos todos los panes
        configurarFiltros();          // ACTIVAMOS LOS FILTROS AQUÍ
        
    } catch (err) {
        console.error("Error crítico:", err);
        contenedor.innerHTML = `<p>Error al conectar con el horno: ${err.message}</p>`;
    }
}

//Eliminar productos
async function eliminarProducto(id) {
    if (!confirm("¿Seguro que quieres quitar este pan del catálogo?")) return;
    
    const { error } = await supabase
        .from('productos')
        .delete()
        .eq('id', id);

    if (error) alert("Error al borrar: " + error.message);
    else {
        alert("Producto eliminado.");
        obtenerProductos(); // Recarga la lista
    }
}

// 2. DIBUJAR CATÁLOGO
function renderizar(lista) {
    const contenedor = document.getElementById('contenedor-productos');
    if (!contenedor) return;
    contenedor.innerHTML = ''; 

    if (lista.length === 0) {
        contenedor.innerHTML = '<p style="text-align:center; grid-column: 1/-1;">No hay panes en esta categoría aún.</p>';
        return;
    }

    lista.forEach(prod => {
        const div = document.createElement('div');
        div.className = 'producto';
        const fotoUrl = prod.imagen_url || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=300';

        div.innerHTML = `
            <div class="card-body" style="border: 1px solid #eee; border-radius: 12px; overflow: hidden; margin-bottom: 20px; background: white;">
                <div style="width:100%; height:150px; background:#f9f9f9;">
                    <img src="${fotoUrl}" alt="${prod.nombre}" style="width:100%; height:100%; object-fit:cover;">
                </div>
                <div style="padding: 15px;">
                    <h3 style="margin:0;">${prod.nombre}</h3>
                    <p style="color:#666; font-size:0.9rem; margin:10px 0;">${prod.descripcion || 'Pan artesanal recién hecho'}</p>
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span style="font-weight:bold; color:#d97706; font-size:1.2rem;">$${prod.precio.toFixed(2)}</span>
                        <button class="btn-agregar" data-id="${prod.id}" style="background:#d97706; color:white; border:none; padding:8px 12px; border-radius:6px; cursor:pointer;">
                            Agregar
                        </button>
                    </div>
                </div>
            </div>
        `;
        contenedor.appendChild(div);
    });

    // Eventos para botones "Agregar"
    document.querySelectorAll('.btn-agregar').forEach(btn => {
        btn.onclick = () => {
            const id = btn.getAttribute('data-id');
            const item = productosLocales.find(p => p.id == id);
            agregarAlCarrito(item);
        };
    });
}

// 3. LÓGICA DE FILTROS (Categorías)
function configurarFiltros() {
    const botones = document.querySelectorAll('.btn-filtro');
    
    botones.forEach(boton => {
        boton.onclick = () => {
            const categoria = boton.getAttribute('data-cat');
            
            // Estilo visual
            botones.forEach(b => b.classList.remove('active'));
            boton.classList.add('active');

            // Filtrado lógico
            const filtrados = (categoria === 'todos') 
                ? productosLocales 
                : productosLocales.filter(p => {
                    const catProd = (p.categoria || "").toLowerCase().trim();
                    return catProd === categoria.toLowerCase().trim();
                });

            renderizar(filtrados);
        };
    });
}

// 4. LÓGICA DEL CARRITO
function agregarAlCarrito(item) {
    carrito.push(item);
    actualizarCarritoUI();
}

function actualizarCarritoUI() {
    const listaUI = document.getElementById('lista-carrito');
    const totalUI = document.getElementById('total');
    if (!listaUI) return;

    listaUI.innerHTML = '';
    let total = 0;

    if (carrito.length === 0) {
        listaUI.innerHTML = '<p class="empty-msg">Tu cesta está vacía.</p>';
    } else {
        carrito.forEach((item, index) => {
            const li = document.createElement('li');
            li.style = "display:flex; justify-content:space-between; margin-bottom:10px; border-bottom:1px solid #eee; padding-bottom:5px;";
            li.innerHTML = `
                <span>${item.nombre} - $${item.precio.toFixed(2)}</span>
                <button class="btn-quitar" data-index="${index}" style="background:none; border:none; cursor:pointer;">❌</button>
            `;
            listaUI.appendChild(li);
            total += item.precio;
        });
    }
    if (totalUI) totalUI.textContent = total.toFixed(2);

    document.querySelectorAll('.btn-quitar').forEach(btn => {
        btn.onclick = () => {
            const index = btn.getAttribute('data-index');
            carrito.splice(index, 1);
            actualizarCarritoUI();
        };
    });
}

// 5. FINALIZAR COMPRA
async function finalizarCompra() {
    if (carrito.length === 0) {
        alert("Primero agrega unos panes a tu cesta.");
        return;
    }

    const totalCalculado = carrito.reduce((acc, item) => acc + item.precio, 0);
    const selectPago = document.getElementById('metodo-pago');
    const metodoElegido = selectPago ? selectPago.value : 'efectivo';

    try {
        const { error } = await supabase
            .from('pedidos')
            .insert([{ 
                items: carrito, 
                total: totalCalculado, 
                estado: 'pendiente',
                metodo_pago: metodoElegido,
                usuario_email: 'cliente_pancito@gmail.com'
            }]);

        if (error) throw error;

        alert("¡Pedido enviado! En breve estará listo tu pan.");
        carrito = [];
        actualizarCarritoUI();
        consultarHistorico(); 

    } catch (err) {
        alert("Error al procesar el pedido: " + err.message);
    }
}

// 6. HISTORIAL
async function consultarHistorico() {
    const contenedor = document.getElementById('lista-historico');
    if (!contenedor) return;

    try {
        const { data, error } = await supabase
            .from('pedidos')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        contenedor.innerHTML = '';
        if (data.length === 0) {
            contenedor.innerHTML = '<p>No hay pedidos todavía en PanCito.</p>';
            return;
        }

        data.forEach(pedido => {
            const fecha = new Date(pedido.created_at).toLocaleString();
            const div = document.createElement('div');
            div.className = 'pedido-card-historial';
            div.style = "border: 1px solid #ddd; padding: 15px; margin-bottom: 15px; border-radius: 10px; background: white; box-shadow: 0 2px 5px rgba(0,0,0,0.1);";
            
            const estadoActual = (pedido.estado || 'pendiente').toLowerCase().trim();

            div.innerHTML = `
                <p><strong>ID:</strong> ${pedido.id.substring(0,8)}... | <strong>Fecha:</strong> ${fecha}</p>
                <p><strong>Total:</strong> $${pedido.total.toFixed(2)} | <strong>Estado:</strong> 
                    <span style="font-weight:bold; text-transform:uppercase; color: ${estadoActual === 'enviado' ? '#0369a1' : (estadoActual === 'cancelado' ? '#b91c1c' : '#d97706')}">
                        ${estadoActual}
                    </span>
                </p>
                <div style="margin-top: 10px; display: flex; gap: 10px;">
                    ${estadoActual === 'pendiente' ? `
                        <button onclick="cambiarEstado('${pedido.id}', 'cancelado')" style="background:#fee2e2; color:#b91c1c; border:1px solid #f87171; padding:5px 10px; border-radius:5px; cursor:pointer;">❌ Cancelar</button>
                        <button onclick="cambiarEstado('${pedido.id}', 'enviado')" style="background:#e0f2fe; color:#0369a1; border:1px solid #7dd3fc; padding:5px 10px; border-radius:5px; cursor:pointer;">🚚 Enviado</button>
                    ` : `
                        <p style="color:#666; font-style:italic;">${estadoActual === 'enviado' ? '✨ Pedido en camino a Ecatepec' : 'Pedido finalizado.'}</p>
                    `}
                </div>
            `;
            contenedor.appendChild(div);
        });
    } catch (err) {
        console.error("Error al cargar historial:", err);
    }
}

// --- 6. FUNCIONES GLOBALES (Window) ---
// Usamos window para que los botones en el HTML (onclick) puedan ver la función
window.cambiarEstado = async (id, nuevoEstado) => {
    const textoAccion = nuevoEstado === 'cancelado' ? "¿Seguro que quieres cancelar el pedido?" : "¿Marcar como enviado?";
    if (!confirm(textoAccion)) return;

    try {
        // En Supabase, el error se captura en la respuesta, no siempre en el catch
        const { error } = await supabase
            .from('pedidos')
            .update({ estado: nuevoEstado })
            .eq('id', id);

        if (error) throw error;

        // Si todo sale bien, refrescamos el historial de PanCito
        console.log(`Pedido ${id} actualizado a ${nuevoEstado}`);
        await consultarHistorico(); 
        
    } catch (err) {
        console.error("Error al cambiar estado:", err);
        alert("No se pudo actualizar: " + err.message);
    }
};

//EDITAR PRECIO
window.editarPrecio = async (id) => {
    const nuevoPrecio = prompt("Introduce el nuevo precio para este pan:");
    if (!nuevoPrecio || isNaN(nuevoPrecio)) return;

    const { error } = await supabase
        .from('productos')
        .update({ precio: parseFloat(nuevoPrecio) })
        .eq('id', id);

    if (error) alert("Error: " + error.message);
    else obtenerProductos();
};

// --- EVENTOS AL CARGAR ---

// Botón Finalizar Compra
const btnFinalizar = document.getElementById('btn-finalizar-compra');
if (btnFinalizar) {
    btnFinalizar.onclick = finalizarCompra;
}

// Buscador en tiempo real
const busquedaInput = document.getElementById('busqueda');
if (busquedaInput) {
    busquedaInput.oninput = (e) => {
        const term = e.target.value.toLowerCase().trim();
        
        // Filtramos sobre la lista global que ya tenemos cargada
        const filtrados = productosLocales.filter(p => 
            p.nombre.toLowerCase().includes(term) || 
            (p.descripcion && p.descripcion.toLowerCase().includes(term))
        );
        
        renderizar(filtrados);
    };
}

// --- ARRANQUE INICIAL ---
// Cargamos los productos y el historial en cuanto abre la página
obtenerProductos();
consultarHistorico();