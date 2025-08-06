

//GEOCODIFICAR DIRECCION MEDIANTE API DE NOMINATIM
async function geocodeAddress(address) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`;
    try {
        const response = await axios.get(url);
        if (response.data && response.data.length > 0) {
            const { lat, lon } = response.data[0];
            const coordinates = { lat, lon };
            return coordinates;
        } else {
            throw new Error('No results found');
        }
    } catch (error) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Dirección no encontrada`;
        myToast.show();
        throw error;
    }
}

// Función para añadir la nueva lista al DOM
function addListToDOM(data) {
    const listBox = document.createElement('div');
    listBox.classList.add('list-box');
    listBox.setAttribute('data-bs-theme', 'light');
    listBox.innerHTML = `
        <div class="list-header">
            <div class="list-header-left">
                <h4 class="list-name">${data.nombreLista}</h4>
                <span class="item-count">${data.totalLista} artículos</span>
                <p class="list-id" data-id="${data.id}" style="visibility: hidden"></p>
            </div>
            <div class="list-header-right">
                <span class="material-symbols-outlined more-horiz"> more_horiz </span>
            </div>
        </div>
        <table class="list-table">
            <thead>
                <tr>
                    <th style="display: none;">ID</th>
                    <th>Nombre</th>
                    <th style="display: none;">Marca</th>
                    <th>Unidades</th>
                </tr>
            </thead>
            <tbody>
                ${data.insertedProducts.map(producto => `
                    <tr>
                        <td style="display: none;">${producto.id}</td>
                        <td>${producto.name}</td>
                        <td style="display: none;">${producto.brand || ''}</td>
                        <td>${producto.units}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;

    // Añadir la nueva lista al contenedor de listas
    document.querySelector('.lists').appendChild(listBox);

    //Aplicar tema e inicializar botones
    initializeMoreButtonsListas();
    inicializaTriggers();
}

function getCookie(nombre) {
    const nombreCookie = nombre + "=";
    const cookies = document.cookie.split(';');
    for (let i = 0; i < cookies.length; i++) {
        let cookie = cookies[i];
        while (cookie.charAt(0) == ' ') {
            cookie = cookie.substring(1);
        }
        if (cookie.indexOf(nombreCookie) == 0) {
            return cookie.substring(nombreCookie.length, cookie.length);
        }
    }
    return "";
}

async function getUserInfo(userID) {
    const token = getCookie('token');

    try {
        const response = await fetch(`/users/${userID}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        return data;
    } catch (error) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
        myToast.show();
    }
}

async function showUserInfo(userID) {
    // Obtener datos del usuario
    const user = await getUserInfo(userID);
    const formFields = document.getElementById('edit-user-form-fields');

    if (user) {
        // Extraer los datos del usuario
        document.getElementById('title-admin').textContent = `Editar ${user.nombre}`;
        const nombre = user.nombre;
        const correo = user.correo;
        const preferencia = user.preferencia;
        const rol = user.rol;
        const activo = user.activo;

        // Generar los campos del formulario dinámicamente
        formFields.innerHTML = `
            <input type="hidden" name="id" id="user-id-input" value="${userID}">
            <label>Nombre: <input type="text" name="nombre" value="${nombre}"></label><br>
            <label>Correo: <input type="text" name="correo" value="${correo}"></label><br>
            <label>Preferencia (0-10, donde 0 minimiza el costo total y 10 la distancia total): <input type="number" min="0" max="10" step="1" name="preferencia" value="${preferencia}"></label><br>
            <label>Rol: <select name="rol" value="${rol}">
                          <option value="regular" ${rol === 'regular' ? 'selected' : ''}>Usuario estándar</option>
                          <option value="admin" ${rol === 'admin' ? 'selected' : ''}>Administrador</option>
                        </select>
            </label><br>
            <label class="form-check form-switch">
                Activo:
                <div>
                    <input class="form-check-input" type="checkbox" name="activo" ${activo ? 'checked' : ''}>
                </div>
            </label><br>
        `;
    } else {
        formFields.innerHTML = "<p>User not found.</p>";
    }
    inicializaTriggers();
}

//OBTIENE UBICACIONES DEL USUARIO
async function fetchUbicaciones(userID) {
    const token = getCookie('token');
    try {
        const response = await fetch(`/ubicaciones/${userID}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const ubicaciones = await response.json();

        renderUbicaciones(ubicaciones);
        initializeMoreButtonsUbicaciones();
        inicializaTriggers();
    } catch (error) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
        myToast.show();
    }
}

//RENDERIZA UBICACIONES DEL USUARIO
function renderUbicaciones(ubicaciones) {
    const locationsDiv = document.querySelector('.locations');

    // Eliminar todas las ubicaciones existentes antes de agregar las nuevas
    Array.from(locationsDiv.children).forEach(child => {
        if (!child.classList.contains('popup') && !child.classList.contains('modal')) {
            child.remove();
        }
    });

    if (ubicaciones.length > 0) {
        document.querySelector('.emptylocs').style.display = 'none';
        ubicaciones.forEach(ubicacion => {
            const locationBox = document.createElement('div');
            locationBox.classList.add('location-box');

            const locationHeader = document.createElement('div');
            locationHeader.classList.add('location-header');
            const coordinatesString = `${ubicacion.coordenadas.coordinates[0]},${ubicacion.coordenadas.coordinates[1]}`;
            locationHeader.innerHTML = `
                <h4 class="loc-name">${ubicacion.nombre}</h4>
                <span class="material-symbols-outlined more-horiz"> more_horiz </span>
                <p class="loc-id" data-id="${ubicacion.id}"></p>
                <p class="loc-coords" style="display: none;">${coordinatesString}</p>
            `;

            const locationAddress = document.createElement('p');
            locationAddress.classList.add('address');
            locationAddress.textContent = ubicacion.direccion;

            locationBox.appendChild(locationHeader);
            locationBox.appendChild(locationAddress);
            locationsDiv.appendChild(locationBox);
        });
    } else {
        document.querySelector('.emptylocs').style.display = 'block';
    }

}

//INICIALIZAR BOTONES MORE-HORIZ
var editedLocation = null;
function initializeMoreButtonsUbicaciones() {
    const moreButtons = document.querySelectorAll('.more-horiz');
    const popupLoc = document.getElementById('opt-loc');

    //MOSTRAR POPUPS -> MORE-HORIZ
    moreButtons.forEach(button => {
        button.addEventListener('click', function (event) {
            event.stopPropagation();

            // Ocultar ambos popups antes de mostrar el correcto
            popupLoc.style.display = 'none';

            // Determinar cuál popup mostrar basado en el contenedor padre del botón
            const parentBox = button.closest('.location-box');

            console.log("parentBox: ", parentBox);

            if (!parentBox) {
                console.error('No se encontró el contenedor padre con la clase .location-box');
                return;
            }

            let popup;
            if (parentBox.classList.contains('location-box')) {
                popup = popupLoc;
            }

            if (popup) {
                // Posicionar el popup cerca del botón
                const rect = button.getBoundingClientRect();
                popup.style.top = `${rect.bottom + window.scrollY}px`;
                popup.style.left = `${rect.left + window.scrollX}px`;
                popup.style.display = 'block';

                // Añadir evento para el botón de editar ubicacion
                const editButtonLoc = document.getElementById('trigger-location-edit');
                editButtonLoc.onclick = () => {
                    // Obtener los datos de la ubicación
                    const locationName = parentBox.querySelector('.loc-name').textContent;
                    const locationAddress = parentBox.querySelector('.address').textContent;
                    const locationCoords = parentBox.querySelector('.loc-coords').textContent;
                    const coordsArray = locationCoords.split(',').map(coord => coord.trim());
                    const coords = {
                        lat: parseFloat(coordsArray[0]),
                        lon: parseFloat(coordsArray[1])
                    };
                    const locationId = parentBox.querySelector('.loc-id').getAttribute('data-id');

                    console.log("locationAddress: ", locationAddress);

                    // Rellenar los campos del modal de edición
                    document.getElementById('address-line1').value = locationAddress;
                    document.getElementById('address-name').value = locationName;
                    editedLocation = locationId; // Guardar el ID de la ubicación editada
                    setTimeout(() => {
                        if (minimap) {
                            minimap.feature = {
                                type: 'Feature',
                                properties: {
                                    name: locationName,
                                    address: locationAddress
                                },
                                geometry: {
                                    type: 'Point',
                                    coordinates: [coords.lon, coords.lat]
                                }
                            };
                            showMap();
                        }
                    }, 100);
                };

                // Añadir evento para el botón de eliminar ubicacion
                const deleteButtonLoc = document.getElementById('trigger-location-delete');
                deleteButtonLoc.onclick = () => {
                    const locationID = parentBox.querySelector('.loc-id').getAttribute('data-id');

                    document.getElementById('loc-id-delete').value = locationID;

                    const modal = document.getElementById('modal-location-delete');
                    modal.style.display = 'flex';
                };
            }
        });
    });
}

//OBTIENE LISTAS DEL USUARIO
async function fetchListas(userID) {
    const token = getCookie('token');
    try {
        const response = await fetch(`/listas/${userID}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const listas = await response.json();

        renderListas(listas, userID);
        initializeMoreButtonsListas();
        inicializaTriggers();
    } catch (error) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
        myToast.show();
    }
}

//RENDERIZA LISTAS DEL USUARIO -> Crea los list.box
async function renderListas(listas, userID) {
    const listsDiv = document.querySelector('.lists');

    // Eliminar todas las listas existentes antes de agregar las nuevas
    Array.from(listsDiv.children).forEach(child => {
        if (!child.classList.contains('popup') && !child.classList.contains('modal')) {
            child.remove();
        }
    });

    if (listas.length > 0) {
        document.querySelector('.emptylists').style.display = 'none';

        listas.forEach(async lista => {
            const listBox = document.createElement('div');
            listBox.classList.add('list-box');
            listBox.setAttribute("data-bs-theme", "light");

            const listHeader = document.createElement('div');
            listHeader.classList.add('list-header');
            listHeader.innerHTML = `
                        <div class="list-header-left">
                            <h4 class="list-name">${lista.nombre}</h4>
                            <span class="item-count">${lista.total} artículos</span>
                            <p class="list-id" data-id="${lista.id}" style="visibility: hidden"></p>
                        </div>
                        <div class="list-header-right">
                            <span class="material-symbols-outlined more-horiz"> more_horiz </span>
                        </div>
                    `;

            const table = document.createElement('table');
            table.classList.add("list-table");

            table.innerHTML = `
                                <thead>
                                    <tr>
                                        <th style="display: none;">ID</th>
                                        <th>Nombre</th>
                                        <th style="display: none;">Marca</th>
                                        <th style="display: none;">Detalles</th>
                                        <th>Unidades</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <!-- Añadir una fila por cada producto -->
                                </tbody>
                    `;

            const productos = await fetchProductos(lista.id, userID);

            // Obtener referencia al tbody para agregar filas
            const tbody = table.querySelector('tbody');
            const count = 0;

            // Obtener valores de productos
            productos.forEach(async producto => {
                // Crear una nueva fila
                const row = document.createElement('tr');

                // Crear y agregar celdas a la fila
                const cellID = document.createElement('td');
                cellID.textContent = producto.id;
                cellID.style.display = 'none';
                row.appendChild(cellID);

                const cellNombre = document.createElement('td');
                cellNombre.textContent = producto.nombre;
                row.appendChild(cellNombre);

                const cellMarca = document.createElement('td');
                cellMarca.textContent = producto.marca;
                cellMarca.style.display = 'none';
                row.appendChild(cellMarca);

                const cellDetalles = document.createElement('td');
                cellDetalles.textContent = producto.detalles;
                cellDetalles.style.display = 'none';
                row.appendChild(cellDetalles);

                const cellUnidades = document.createElement('td');
                cellUnidades.textContent = producto.unidades;
                row.appendChild(cellUnidades);

                // Agregar la fila al tbody
                tbody.appendChild(row);
            });

            listBox.appendChild(listHeader);
            listBox.appendChild(table);
            listsDiv.appendChild(listBox);

            initializeMoreButtonsListas();
        });
    } else {
        document.querySelector('.emptylists').style.display = 'block';
    }
}

// Función para inicializar los botones more-horiz y las ventanas modales
function initializeMoreButtonsListas() {
    const moreButtons = document.querySelectorAll('.more-horiz');
    const popupList = document.getElementById('opt-list');

    //MOSTRAR POPUPS -> MORE-HORIZ
    moreButtons.forEach(button => {
        button.addEventListener('click', function (event) {
            event.stopPropagation();

            // Ocultar ambos popups antes de mostrar el correcto
            popupList.style.display = 'none';

            // Determinar cuál popup mostrar basado en el contenedor padre del botón
            const parentBox = button.closest('.list-box');
            if (!parentBox) {
                console.log('No se encontró el contenedor padre con la clase .list-box');
                return;
            }

            let popup;
            if (parentBox.classList.contains('list-box')) {
                popup = popupList;
            } else {
                return;
            }

            if (popup) {
                // Posicionar el popup cerca del botón
                const rect = button.getBoundingClientRect();
                popup.style.top = `${rect.bottom + window.scrollY}px`;
                popup.style.left = `${rect.left + window.scrollX}px`;
                popup.style.display = 'block';

                // Añadir evento para el botón de editar lista
                const editButtonList = document.getElementById('trigger-list-edit');
                editButtonList.onclick = () => {
                    const listName = parentBox.querySelector('.list-name').textContent;
                    const listID = parentBox.querySelector('.list-id').getAttribute('data-id');

                    document.getElementById('edit-name-list').value = listName;
                    document.getElementById('edit-id-list').value = listID;

                    // Limpiar la tabla de edición de productos
                    const tableBody = document.querySelector('#edit-product-table tbody');
                    tableBody.innerHTML = '';

                    // Obtener los productos de la lista y rellenar los campos
                    const rows = parentBox.querySelectorAll('.list-table tbody tr');
                    rows.forEach(row => {
                        const id = row.cells[0].textContent;
                        const nombre = row.cells[1].textContent;
                        const marca = row.cells[2].textContent;
                        const detalles = row.cells[3].textContent;
                        const unidades = row.cells[4].textContent;

                        const editRow = document.createElement('tr');
                        editRow.classList.add("product-row");
                        editRow.innerHTML = `
                                <td style="display: none;"><input class="edit-id-producto" name="id" value="${id}"></input></td>
                                <td class="nombre">
                                    <input type="text" class="autocomplete edit-name-producto" name="name" value="${nombre}" list="product-suggestions"></input>
                                    <datalist id="product-suggestions"></datalist>
                                </td>
                                <td style="display: none;"><input class="edit-marca-producto" name="marca" value="${marca}"></input></td>
                                <td style="display: none;"><input class="edit-detalles-producto" name="detalles" value="${detalles}"></input></td>
                                <td class="unidades"><input type="number" class="edit-unidades-producto" name="unidades" value="${unidades}" min="1"></input></td>
                                <td class="close"><span class="material-symbols-outlined">close</span></td>
                            `;
                        tableBody.appendChild(editRow);
                    });

                    const modal = document.getElementById('modal-list-edit');
                    modal.style.display = 'flex';

                    //Seleccionar los input de donde se obtendrán los terminos
                    document.querySelectorAll('#edit-product-table .autocomplete').forEach(input => {
                        addAutocomplete_prod(input);
                    });

                    //Llama a función que activa botones de eliminar productos del modal
                    cargaModal();
                };

                // Añadir evento para el botón de eliminar lista
                const deleteButtonList = document.getElementById('trigger-list-delete');
                deleteButtonList.onclick = () => {
                    const listID = parentBox.querySelector('.list-id').getAttribute('data-id');

                    document.getElementById('list-id-delete').value = listID;

                    const modal = document.getElementById('modal-list-delete');
                    modal.style.display = 'flex';
                };
            }
        });
    });
}

//RECUPERAR PRODUCTOS DE UNA LISTA
async function fetchProductos(listID, userID) {
    const token = getCookie('token');
    try {
        const response = await fetch(`/${userID}/listas/${listID}/productos`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const productos = await response.json();
        return productos;
    } catch (error) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
        myToast.show();
    }
}

let nombreLista = '';
let totalLista = '';

document.getElementById('nombreList').addEventListener('input', function () {
    nombreLista = this.value.trim();
});

//CREAR LISTA
document.getElementById('submit-list').addEventListener('click', async function (e) {
    e.preventDefault();

    if (!nombreLista) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Por favor, introduce un nombre para la lista.`;
        myToast.show();
        return;
    }

    const productos = Array.from(document.querySelectorAll('#product-table tbody .product-row')).map(row => {
        const name = row.querySelector('input[name="name"]').value.trim();
        const units = row.querySelector('input[name="units"]').value.trim();

        // Solo agregar el producto si tanto 'name' como 'units' tienen valores
        if (name && units) {
            return { name, units };
        }
    }).filter(Boolean);  // Filtrar cualquier valor que sea undefined (producto omitido)


    const totalLista = productos.length;

    if (totalLista == null || totalLista == 0) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Añade algún producto antes de guardar la lista.`;
        myToast.show();
        return;
    }

    const token = getCookie('token');
    const userID = getCookie("userID");

    try {
        const response = await fetch(`/createList/${userID}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ nombreLista, totalLista, productos })
        });

        const data = await response.json();

        if (response.ok) {
            const { id, nombreLista, totalLista, insertedProducts } = data;
            var myToastEl = document.getElementById('successToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Lista creada correctamente.`;
            myToast.show();

            // Aquí es donde se añade la nueva lista al DOM
            addListToDOM({ id, nombreLista, totalLista, insertedProducts });
            //window.location.reload(); // Recargar la página para mostrar la nueva lista
        } else {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
    } catch (error) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
        myToast.show();
    }
});

//EDITAR LISTA -> Cuando se acepta la edición
document.getElementById('edit-list').addEventListener('click', async function (e) {
    e.preventDefault();
    const nombre = document.getElementById('edit-name-list').value.trim();
    const listID = document.getElementById('edit-id-list').value.trim();
    const userID = getCookie("userID");

    if (nombre === '') {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Por favor, complete todos los campos.`;
        myToast.show();
        return;
    }

    //Recoge y almacena valores de los productos de la ventana modal de edición
    const productos = [];

    document.querySelectorAll('#edit-product-table tbody tr').forEach(row => {

        const idProducto = row.querySelector('.edit-id-producto').value.trim();
        const nombreProducto = row.querySelector('.edit-name-producto').value.trim();
        const marcaProducto = row.querySelector('.edit-marca-producto').value.trim();
        const detallesProducto = row.querySelector('.edit-detalles-producto').value.trim();
        const unidadesProducto = row.querySelector('.edit-unidades-producto').value.trim();

        if (nombreProducto === '' || unidadesProducto === '') {
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Por favor, complete todos los campos.`;
            myToast.show();
            return;
        }

        productos.push({
            id: idProducto,
            nombre: nombreProducto,
            marca: marcaProducto,
            detalles: detallesProducto,
            unidades: unidadesProducto
        });
    });

    const token = getCookie('token');

    try {
        const response = await fetch(`/editList/${userID}/${listID}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ nombre, productos })
        });

        const data = await response.json();
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        else {
            var myToastEl = document.getElementById('successToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Lista editada correctamente.`;
            myToast.show();
        }

        // Actualizar la interfaz con los nuevos datos            
        const listIDElement = document.querySelector(`.list-id[data-id="${listID}"]`);
        const listBox = listIDElement ? listIDElement.closest('.list-box') : null;

        if (listBox) {
            listBox.querySelector('.list-name').textContent = nombre;
            listBox.querySelector('.item-count').textContent = productos.length + " artículos";

            // Actualizar la tabla de productos en la lista
            const tbody = listBox.querySelector('.list-table tbody');
            tbody.innerHTML = ''; // Limpiar el contenido existente
            productos.forEach(producto => {
                const row = document.createElement('tr');
                row.innerHTML = `
                        <td style="display: none;">${producto.id}</td>
                        <td>${producto.nombre}</td>
                        <td style="display: none;">${producto.marca}</td>
                        <td style="display: none;">${producto.detalles}</td>
                        <td>${producto.unidades}</td>
                    `;
                tbody.appendChild(row);
            });

            document.getElementById('modal-list-edit').style.display = 'none';
        } else {
            console.error('Error: No se encontró listBox con ID:', listID);
        }
    } catch (error) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
        myToast.show();
    }
});

//ELIMINAR LISTA
document.getElementById('delete-list').addEventListener('click', async function (e) {
    e.preventDefault();
    const listID = document.getElementById('list-id-delete').value.trim();
    const userID = getCookie("userID");
    const token = getCookie('token');

    try {
        const response = await fetch(`/${userID}/deleteList/${listID}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        else {
            var myToastEl = document.getElementById('successToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Lista eliminada correctamente.`;
            myToast.show();
        }

        const data = await response.json();

        // Actualizar la interfaz con los nuevos datos            
        const listIDElement = document.querySelector(`.list-id[data-id="${listID}"]`);
        const listBox = listIDElement ? listIDElement.closest('.list-box') : null;

        if (listBox) {
            listBox.remove();
        } else {
            console.error('Error: No se encontró listBox con ID:', listID);
        }
    } catch (error) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
        myToast.show();
    }
});

//CREAR UBICACIÓN
async function createLocation(nombre, direccion, coords) {
    const userID = getCookie("userID");
    const token = getCookie('token');
    try {
        const response = await fetch(`/createUbi/${userID}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ nombre, coords, direccion })
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        else {
            var myToastEl = document.getElementById('successToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Ubicación creada correctamente.`;
            myToast.show();
        }

        const data = await response.json();

        const locationsDiv = document.querySelector('.locations');
        const locationBox = document.createElement('div');
        locationBox.classList.add('location-box');
        locationBox.innerHTML = `
                <div class="location-header">
                    <h4 class="loc-name">${nombre}</h4>
                    <span class="material-symbols-outlined more-horiz"> more_horiz </span>
                    <p class="loc-id" data-id="${data.id}"></p>
                    <p class="loc-coords" style="display: none;">${coords.lat},${coords.lon}</p>
                </div>
                <p class="address">${direccion}</p>
            `;
        locationsDiv.appendChild(locationBox);
        initializeMoreButtonsUbicaciones();
        inicializaTriggers();
    } catch (error) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
        myToast.show();
        return null;
    }
}

//EDITAR UBICACIÓN
async function editLocation(locationId, nombre, direccion, coords) {
    const token = getCookie('token');
    const userID = getCookie("userID");
    try {
        const response = await fetch(`/editUbi/${userID}/${locationId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ nombre, coords, direccion })
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        else {
            var myToastEl = document.getElementById('successToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Ubicación editada correctamente.`;
            myToast.show();
        }

        const data = await response.json();

        // Actualizar la interfaz con los nuevos datos            
        const locIdElement = document.querySelector(`.loc-id[data-id="${locationId}"]`);
        const locationBox = locIdElement ? locIdElement.closest('.location-box') : null;

        if (locationBox) {
            locationBox.querySelector('.loc-name').textContent = nombre;
            locationBox.querySelector('.address').textContent = direccion;
            document.getElementById('modal-location').style.display = 'none';
        } else {
            console.error('Error: No se encontró locationBox con ID:', locationId);
        }
        return data;
    } catch (error) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
        myToast.show();
        return null;
    }
}

//ELIMINAR UBICACIÓN
document.getElementById('delete-location').addEventListener('click', async function (e) {
    e.preventDefault();
    const locationID = document.getElementById('loc-id-delete').value.trim();
    const userID = getCookie("userID");

    console.log('LocationID: ', locationID);
    console.log('UserID: ', userID);

    const token = getCookie('token');

    try {
        const response = await fetch(`/${userID}/deleteUbi/${locationID}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        else {
            var myToastEl = document.getElementById('successToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Ubicación eliminada correctamente.`;
            myToast.show();
        }

        const data = await response.json();

        // Actualizar la interfaz con los nuevos datos            
        const locIdElement = document.querySelector(`.loc-id[data-id="${locationID}"]`);
        const locationBox = locIdElement ? locIdElement.closest('.location-box') : null;

        if (locationBox) {
            locationBox.remove();
        } else {
            console.error('Error: No se encontró locationBox con ID:', locationID);
        }
    } catch (error) {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
        myToast.show();
    }
});

let formUbicacionInitialized = false;
let autofillCollection;
let minimap;

// show the minimap
function showMap() {
    const el = document.getElementById("minimap-container");
    el.classList.remove("none");
}

function hideMap() {
    const el = document.getElementById("minimap-container");
    el.classList.add("none");
}

function inicializarFormUbicacion() {
    console.log("inicializarFormUbicacion");
    if (formUbicacionInitialized) return; // Evita la re-inicialización
    formUbicacionInitialized = true;

    const MAPBOX_ACCESS_TOKEN = "pk.eyJ1IjoiZ29uc2FiYTI3IiwiYSI6ImNtYzNuNXh2ejA3aGQycXF6dHF5YzEwOWEifQ.waiWVzPtWYSnFj0XAy62sQ";//.env.MAPBOX_ACCESS_TOKEN;

    // Autofill initialization
    mapboxsearch.config.accessToken = MAPBOX_ACCESS_TOKEN;

    // autofill() automatically binds address search to the address-line1 input
    autofillCollection = mapboxsearch.autofill({
        options: {
            streets: false, // disable street search
        },
        theme: {
            cssText: 'z-index: 9999'
        },
    });

    // initialize a minimap
    minimap = new MapboxAddressMinimap();
    minimap.satelliteToggle = true;

    // append the minimap to the page
    const minimapContainer = document.getElementById("minimap-container");
    minimapContainer.appendChild(minimap);

    console.log("minimap");

    // when the user selects a suggested address, show the minimap
    autofillCollection.addEventListener("retrieve", async (e) => {
        // set the feature on the minimap
        if (minimap) {
            minimap.feature = e.detail.features[0];
            showMap();
        }
    });

    console.log("showMap");

    // when the form is submitted, use confirmAddress() to confirm the address
    const form = document.getElementById("address-form");

    console.log("Form: ", form);
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        console.log("addEventListener");
        const formData = new FormData(e.target);
        console.log("FORMDATA: ", formData);
        const address = {
            direccion: formData.get("address-line1 address-search"),
            direccion2: formData.get("address-name")
        };

        if (!minimap || !minimap.feature) return
        const coords = {
            lon: minimap.feature.geometry.coordinates[0],
            lat: minimap.feature.geometry.coordinates[1]
        }

        if (editedLocation) {
            editLocation(editedLocation, address.direccion2, address.direccion, coords);
        } else {
            console.log("Llamando a createLocation()");
            createLocation(address.direccion2, address.direccion, coords);
        }
    });
}

function inicializaTriggers() {
    const modals = {
        'trigger-location': document.getElementById('modal-location'),
        'trigger-list': document.getElementById('modal-list'),
        'trigger-location-edit': document.getElementById('modal-location'),
        'trigger-location-delete': document.getElementById('modal-location-delete'),
        'trigger-list-share': document.getElementById('modal-list-share'),
        'trigger-list-edit': document.getElementById('modal-list-edit'),
        'trigger-list-delete': document.getElementById('modal-list-delete'),
        'trigger-password': document.getElementById('modal-password')
    };

    const triggers = document.querySelectorAll('.popup-trigger');
    const modalLoc = document.getElementById('modal-location');
    const modalList = document.getElementById('modal-list');


    //MOSTRAR MODALES -> + AÑADIR UBI/LIST
    triggers.forEach(trigger => {
        trigger.addEventListener('click', function () {
            // Ocultar ambos popups antes de mostrar el correcto
            modalLoc.style.display = 'none';
            modalList.style.display = 'none';

            hidePopups(); // Ocultar todos los popups antes de mostrar el modal

            const triggerId = trigger.id;
            const modal = modals[triggerId];
            console.log('Modal a mostrar: ', modal);

            if (modal) {
                modal.style.display = 'flex';
            }

            if (triggerId == 'trigger-location' || triggerId == 'trigger-location-edit') {
                const locationMode = triggerId === 'trigger-location' ? 'create' : 'edit';
                if (locationMode === 'create') {
                    editedLocation = null; // Resetear el ID de ubicación editada
                    document.getElementById('address-form').reset();
                    document.getElementById('modal-location-title').textContent = 'Añadir ubicación';
                    document.getElementById('submit-location').textContent = 'Añadir';
                    hideMap(); // Ocultar el mapa al crear una nueva ubicación
                } else {
                    document.getElementById('modal-location-title').textContent = 'Editar ubicación';
                    document.getElementById('submit-location').textContent = 'Editar';
                }
                inicializarFormUbicacion();
            }
        });
    });
}

//Oculta popups
function hidePopups() {
    document.querySelectorAll('.popup').forEach(popup => {
        popup.style.display = 'none';
    });
}

document.getElementById('nav-ubicaciones-tab').addEventListener('click', async function (e) {
    e.preventDefault();
    var userID = getCookie("userID");
    console.log("Ubicaciones tab llamado, ID de usuario: ", userID);
    fetchUbicaciones(userID);
});

document.getElementById('nav-listas-tab').addEventListener('click', async function (e) {
    e.preventDefault();
    console.log("Listas tab llamado, ID de usuario: ", userID);
    var userID = getCookie("userID");
    fetchListas(userID);
});

//Devuelve el nº total de filas de la tabla de productos de una lista
function totalFilas() {
    const productTableBody = document.getElementById('product-table').querySelector('thead');
    const totalListElement = document.getElementById('totalList');
    const rowCount = productTableBody.getElementsByClassName('product-row').length;
    totalListElement.textContent = rowCount;
}

//Función para resetear las filas del formulario a una sola fila
function resetFilas() {
    const productTableBody = document.getElementById('product-table').querySelector('thead');
    productTableBody.innerHTML = `
            
        `;
    totalFilas();
    // Añadir autocompletado al campo reiniciado
    //addAutocomplete(productTableBody.querySelector('input[name="name"]'));
}

//Obtiene el nombre del usuario
async function getUserDetails() {
    const token = getCookie('token');
    console.log("TOKEN EN GETUSERDETAILS: ", token);
    try {
        const response = await fetch('/getUserDetails', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const userDetails = await response.json();
        let userId = userDetails.id;
        let userName = userDetails.name[0].nombre;
        return { userId: userId, userName: userName };
    } catch (error) {
        console.error('Error al obtener ubicaciones:', error);
    }
}

document.addEventListener('DOMContentLoaded', async () => {

    var userID = getCookie("userID");
    const cancelButtons = document.querySelectorAll('.btn-cancel');

    showUserInfo(userID);

    //Obtiene nombre del user y lo establece
    const userDetails = await getUserDetails();
    if (userDetails) {
        document.getElementById('user-name').textContent = userDetails.userName;
        document.getElementById('user-id').textContent = userDetails.userId;
    } else {
        var myToastEl = document.getElementById('warningToast')
        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
        var toastBody = myToastEl.querySelector('.toast-body');
        toastBody.textContent = `No se ha podido recuperar el usuario actual`;
        myToast.show();
    }

    //Botón logo lleva a home
    document.getElementById('logo').addEventListener('click', function () {
        window.location.href = 'home';
    });

    //Evento para ocultar ventanas modales y resetear valores al pulsar Cancelar
    cancelButtons.forEach(button => {
        button.addEventListener('click', function () {
            const targetId = this.getAttribute('data-target');
            document.getElementById(targetId).style.display = 'none';
            const form = document.getElementById(targetId).querySelector('form');
            if (form) {
                form.reset();
                resetFilas();
            }
        });
    });

    // Al cargar la página, recupera el tab activo del localStorage y lo activa
    const activeTabId = sessionStorage.getItem('activeTab');
    if (activeTabId) {
        const activeTab = document.getElementById(activeTabId);
        if (activeTab) {
            activeTab.click(); // This will trigger the Bootstrap tab functionality
        }
    }

    //Recuerda la ultima tab activa
    const navTabs = document.querySelectorAll('.nav-link');
    navTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            sessionStorage.setItem('activeTab', tab.getAttribute('id'));
        });
    });

    //Oculta popups cuando se hace click fuera de ellos
    document.addEventListener("click", function (event) {
        // Selecciona todas las ventanas modales que estén abiertas (con un estilo display distinto de "none")
        const popups = document.querySelectorAll('.popup');

        popups.forEach(popup => {
            const popupContent = popup.querySelector('.popup-content');

            // Si el clic no está dentro del contenido de la ventana modal, oculta la ventana modal
            if (popup.style.display !== 'none' && !popupContent.contains(event.target)) {
                popup.style.display = 'none';
            }
        });
    });

    // Evento para enviar el formulario de edición
    document.getElementById('edit-user-form').addEventListener('submit', async function (event) {
        event.preventDefault();

        const formData = new FormData(this);
        const userData = {};

        for (const [key, value] of formData.entries()) {
            userData[key] = value;
        }

        const userId = userData.id;
        const token = getCookie('token');

        try {
            const response = await fetch(`/editUser/${userId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ userData })
            })
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    } else {
                        var myToastEl = document.getElementById('successToast')
                        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                        var toastBody = myToastEl.querySelector('.toast-body');
                        toastBody.textContent = `Usuario actualizado correctamente.`;
                        myToast.show();
                    }
                    return response.json();
                })
                .then(data => {
                    console.log('Success:', data);
                    const successModal = document.getElementById('success-modal');
                    const overlay = document.getElementById('modal-overlay');
                    const closeButton = document.getElementById('close-modal');

                    successModal.classList.add('show');
                    overlay.classList.add('show');

                    closeButton.addEventListener('click', () => {
                        successModal.classList.remove('show');
                        overlay.classList.remove('show');
                    });
                    setTimeout(() => successMessage.style.display = 'none', 3000);
                })
                .catch(error => {
                    console.error('Error:', error);
                    // Handle errors appropriately, e.g., display an error message
                });;
        } catch (error) {
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
            myToast.show();
        }
    });

    document.getElementById('password-form').addEventListener('submit', async function (event) {
        event.preventDefault();

        const newPassword = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const messageDiv = document.getElementById('message');

        if (!this.checkValidity()) {
            const firstInvalidInput = this.querySelector(':invalid');
            if (firstInvalidInput) {
                firstInvalidInput.focus();
            }
            return;
        }

        if (newPassword !== confirmPassword) {
            messageDiv.textContent = "Las contraseñas no coinciden.";
            document.getElementById('password').focus();
            return;
        }

        const userId = document.getElementById('user-id-input')?.value;
        if (!userId) {
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Ha ocurrido un error, inténtalo más tarde`;
            myToast.show();
            return;
        }
        const token = getCookie('token');

        try {
            const response = await fetch(`/editUserPassword/${userId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ newPassword })
            })
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                    document.getElementById("modal-password").style.display = 'none';
                    messageDiv.style.display = "none";
                    const form = document.getElementById("modal-password").querySelector('form');
                    if (form) {
                        form.reset();
                    }
                    return response.json();
                })
                .then(data => {
                    var myToastEl = document.getElementById('successToast')
                    var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                    var toastBody = myToastEl.querySelector('.toast-body');
                    toastBody.textContent = `Contraseña actualizada correctamente.`;
                    myToast.show();
                })
                .catch(error => {
                    console.error('Error:', error);
                    // Handle errors appropriately, e.g., display an error message
                });;
        } catch (error) {
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
            myToast.show();
        }
    });
});