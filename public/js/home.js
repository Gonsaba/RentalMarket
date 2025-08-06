document.addEventListener('DOMContentLoaded', async () => {

    document.getElementById('user-name').textContent = await getUserName();

    //Obtiene el nombre del usuario
    async function getUserName() {
        const token = localStorage.getItem('token');
        try {
            const response = await fetch('/getUserName', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const userName = await response.json();
            let userNameValue = userName[0].nombre;
            return userNameValue;
        } catch (error) {
            console.error('Error al obtener ubicaciones:', error);
        }
    }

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
            console.error('Error geocoding address:', error.message);
            alert('Dirección no encontrada');
            throw error;
        }
    }

    let nombre = '';
    let poblacion = '';
    let calle = '';
    let num = '';
    let portal = '';
    let piso = '';

    document.getElementById('name-location').addEventListener('input', function () {
        nombre = this.value.trim();
        console.log("Nombre: ", nombre);
    });

    document.getElementById('poblacion-location').addEventListener('input', function () {
        poblacion = this.value.trim();
        console.log("Poblacion: ", poblacion);
    });

    document.getElementById('calle-location').addEventListener('input', function () {
        calle = this.value.trim();
        console.log("Direccion: ", calle);
    });

    document.getElementById('num-location').addEventListener('input', function () {
        num = this.value.trim();
        console.log("Direccion: ", num);
    });

    document.getElementById('portal-location').addEventListener('input', function () {
        portal = this.value.trim();
        console.log("Direccion: ", portal);
    });

    document.getElementById('piso-location').addEventListener('input', function () {
        piso = this.value.trim();
        console.log("Direccion: ", piso);
    });

    //CREAR UBICACIÓN
    document.getElementById('submit-location').addEventListener('click', async function (e) {
        //document.getElementById('location-form').addEventListener('submit', async function (e) {
        e.preventDefault();
        //const nombre = document.getElementById('name-location').value.trim();
        //const direccion = document.getElementById('address').value.trim();

        console.log("Nombre: ", nombre);
        console.log("Poblacion: ", poblacion);
        console.log("Calle: ", calle);
        console.log("Num: ", num);
        console.log("Portal: ", portal);
        console.log("Piso: ", piso);

        if (nombre === '' || calle === '' || poblacion === '' || calle === '' || num === '') {
            alert('Por favor, complete los campos obligatorios.');
            return;
        }

        let direccion = `Calle ${calle} ${num} ${portal} ${piso} ${poblacion}`;
        console.log("Dirección completa: ", direccion);

        const coords = await geocodeAddress(direccion);
        const token = localStorage.getItem('token');

        console.log("Coords en home.js: ", coords);

        try {
            console.log("Nombre: ", nombre);
            console.log("Coords: ", coords);

            const response = await fetch('/createUbi', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ nombre, coords, direccion })
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const data = await response.json();

            //window.location.reload();

            alert('Ubicación creada');

        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    });

    //EDITAR UBICACIÓN
    document.getElementById('edit-location').addEventListener('click', async function (e) {
        e.preventDefault();
        const nombre = document.getElementById('edit-name-location').value.trim();
        /*const calle = document.getElementById('edit-calle-location').value.trim();
        const num = document.getElementById('edit-num-location').value.trim();
        const portal = document.getElementById('edit-portal-location').value.trim();
        const piso = document.getElementById('edit-piso-location').value.trim();
        const poblacion = document.getElementById('edit-poblacion-location').value.trim();*/
        const locationId = document.getElementById('loc-id-edit').value.trim();
        const direccion = document.getElementById('edit-address').value.trim();

        //let direccion = `Calle ${calle} ${num} ${portal} ${piso} ${poblacion}`;

        if (nombre === '' || direccion === '') {
            alert('Por favor, complete todos los campos.');
            return;
        }

        const coords = await geocodeAddress(direccion);
        const token = localStorage.getItem('token');

        try {
            const response = await fetch(`/editUbi/${locationId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ nombre, coords, direccion })
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const data = await response.json();

            // Actualizar la interfaz con los nuevos datos            
            const locIdElement = document.querySelector(`.loc-id[data-id="${locationId}"]`);
            const locationBox = locIdElement ? locIdElement.closest('.location-box') : null;

            if (locationBox) {
                locationBox.querySelector('.loc-name').textContent = nombre;
                locationBox.querySelector('.address').textContent = direccion;
                document.getElementById('modal-location-edit').style.display = 'none';
                alert('Ubicación editada');
            } else {
                console.error('Error: No se encontró locationBox con ID:', locationId);
            }
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    });

    //ELIMINAR UBICACIÓN
    document.getElementById('delete-location').addEventListener('click', async function (e) {
        e.preventDefault();
        const locationId = document.getElementById('loc-id-delete').value.trim();

        console.log('ID: ', locationId);

        const token = localStorage.getItem('token');

        try {
            const response = await fetch(`/deleteUbi/${locationId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const data = await response.json();

            // Actualizar la interfaz con los nuevos datos            
            const locIdElement = document.querySelector(`.loc-id[data-id="${locationId}"]`);
            const locationBox = locIdElement ? locIdElement.closest('.location-box') : null;

            if (locationBox) {
                locationBox.remove();
                alert('Ubicación eliminada');
            } else {
                console.error('Error: No se encontró locationBox con ID:', locationId);
            }
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    });

    let nombreLista = '';
    let totalLista = '';

    document.getElementById('nombreList').addEventListener('input', function () {
        nombreLista = this.value.trim();
    });

    //CREAR LISTA
    document.getElementById('submit-list').addEventListener('click', async function (e) {
        e.preventDefault();
        //const nombre = document.getElementById('nombreList').value.trim();
        //const total = document.getElementById('totalList').textContent.trim();

        if (!nombreLista) {
            alert('Por favor, introduce un nombre para la lista.');
            return;
        }

        /*const productos = Array.from(document.querySelectorAll('#product-table tbody .product-row')).map(row => {
            return {
                name: row.querySelector('input[name="name"]').value.trim(),
                units: row.querySelector('input[name="units"]').value.trim()
            };
        });*/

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
            alert('Añade algún producto antes de guardar la lista.');
            return;
        }

        const token = localStorage.getItem('token');

        try {
            const response = await fetch('/createList', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ nombreLista, totalLista, productos })
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const data = await response.json();
            if (response.ok) {
                alert('Lista creada');
            } else {
                alert(`Error: ${data.message}`);
            }
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    });

    //EDITAR LISTA -> Cuando se acepta la edición
    document.getElementById('edit-list').addEventListener('click', async function (e) {
        e.preventDefault();
        const nombre = document.getElementById('edit-name-list').value.trim();
        const listId = document.getElementById('edit-id-list').value.trim();

        if (nombre === '') {
            alert('Por favor, complete todos los campos.');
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
                alert('Por favor, complete todos los campos');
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

        const token = localStorage.getItem('token');

        try {
            const response = await fetch(`/editList/${listId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ nombre, productos })
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const data = await response.json();
            if (response.ok) {
                alert('Lista editada en la BD');
            } else {
                alert(`Error: ${data.message}`);
            }

            // Actualizar la interfaz con los nuevos datos            
            const listIdElement = document.querySelector(`.list-id[data-id="${listId}"]`);
            const listBox = listIdElement ? listIdElement.closest('.list-box') : null;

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
                console.error('Error: No se encontró listBox con ID:', listId);
            }
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    });

    //ELIMINAR LISTA
    document.getElementById('delete-list').addEventListener('click', async function (e) {
        e.preventDefault();
        const listId = document.getElementById('list-id-delete').value.trim();
        const token = localStorage.getItem('token');

        try {
            const response = await fetch(`/deleteList/${listId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const data = await response.json();

            // Actualizar la interfaz con los nuevos datos            
            const listIdElement = document.querySelector(`.list-id[data-id="${listId}"]`);
            const listBox = listIdElement ? listIdElement.closest('.list-box') : null;

            if (listBox) {
                listBox.remove();
                alert('Lista eliminada');
            } else {
                console.error('Error: No se encontró listBox con ID:', listId);
            }
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    });

    //OBTIENE UBICACIONES DEL USUARIO
    async function fetchUbicaciones() {
        const token = localStorage.getItem('token');
        try {
            const response = await fetch('/ubicaciones', {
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
            console.error('Error al obtener ubicaciones:', error);
        }
    }

    //Oculta popups
    function hidePopups() {
        document.querySelectorAll('.popup').forEach(popup => {
            popup.style.display = 'none';
        });
    }

    //INICIALIZAR BOTONES MORE-HORIZ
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
                        const locationName = parentBox.querySelector('.loc-name').textContent;
                        const locationAddress = parentBox.querySelector('.address').textContent;

                        /*const calle = locationAddress.match('/^([\w\s]+),?/');
                        const numero = locationAddress.match('/\s(\d+)\b/');
                        const  = locationAddress.match('');
                        const  = locationAddress.match('');
                        const  = locationAddress.match('');
                        */

                        const locationID = parentBox.querySelector('.loc-id').getAttribute('data-id');

                        document.getElementById('edit-name-location').value = locationName;
                        document.getElementById('edit-address').value = locationAddress;
                        document.getElementById('loc-id-edit').value = locationID;

                        const modal = document.getElementById('modal-location-edit');
                        modal.style.display = 'flex';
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

    //RENDERIZA UBICACIONES DEL USUARIO
    function renderUbicaciones(ubicaciones) {
        const locationsDiv = document.querySelector('.locations');

        // Eliminar todas las ubicaciones existentes antes de agregar las nuevas
        Array.from(locationsDiv.children).forEach(child => {
            if (!child.classList.contains('popup') && !child.classList.contains('modal')) {
                child.remove();
            }
        });

        ubicaciones.forEach(ubicacion => {
            const locationBox = document.createElement('div');
            locationBox.classList.add('location-box');
            locationBox.classList.add('light-mode');

            const locationHeader = document.createElement('div');
            locationHeader.classList.add('location-header');
            locationHeader.innerHTML = `
                <h3 class="loc-name">${ubicacion.nombre}</h3>
                <span class="material-symbols-outlined more-horiz"> more_horiz </span>
                <p class="loc-id" data-id="${ubicacion.id}"></p>
            `;

            const locationAddress = document.createElement('p');
            locationAddress.classList.add('address');
            locationAddress.textContent = ubicacion.direccion;

            locationBox.appendChild(locationHeader);
            locationBox.appendChild(locationAddress);
            locationsDiv.appendChild(locationBox);
        });
    }

    //OBTIENE LISTAS DEL USUARIO
    async function fetchListas() {
        const token = localStorage.getItem('token');
        try {
            const response = await fetch('/listas', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const listas = await response.json();

            renderListas(listas);
            initializeMoreButtonsListas();
            inicializaTriggers();
        } catch (error) {
            console.error('Error al obtener listas:', error);
        }
    }

    //RECUPERAR PRODUCTOS DE UNA LISTA
    async function fetchProductos(listaId) {
        const token = localStorage.getItem('token');
        try {
            const response = await fetch(`/listas/${listaId}/productos`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const productos = await response.json();
            return productos;
        } catch (error) {
            console.error('Error al obtener productos:', error);
        }
    }

    //RECUPERAR PRODUCTOS DE UNA LISTA JUNTO CON LOS SUPERMERCADOS DONDE ESTAN DISPONIBLES
    async function fetchDisponibilidad(listaId) {
        const token = localStorage.getItem('token');
        try {
            const response = await fetch(`/disponibilidad/listas/${listaId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const productosDisponibilidad = await response.json();
            return productosDisponibilidad;
        } catch (error) {
            console.error('Error al obtener productos:', error);
        }
    }

    //RENDERIZA LISTAS DEL USUARIO -> Crea los list.box
    async function renderListas(listas) {
        const listsDiv = document.querySelector('.lists');

        // Eliminar todas las listas existentes antes de agregar las nuevas
        Array.from(listsDiv.children).forEach(child => {
            if (!child.classList.contains('popup') && !child.classList.contains('modal')) {
                child.remove();
            }
        });

        listas.forEach(async lista => {
            const listBox = document.createElement('div');
            listBox.classList.add('list-box');
            listBox.classList.add('light-mode');

            const listHeader = document.createElement('div');
            listHeader.classList.add('list-header');
            listHeader.innerHTML = `
                <div class="list-header-left">
                    <h3 class="list-name">${lista.nombre}</h3>
                    <span class="item-count light-mode">${lista.total} artículos</span>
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
                                <th class="light-mode" style="display: none;">ID</th>
                                <th class="light-mode" >Nombre</th>
                                <th class="light-mode" style="display: none;">Marca</th>
                                <th class="light-mode" style="display: none;">Detalles</th>
                                <th class="light-mode" >Unidades</th>
                            </tr>
                        </thead>
                        <tbody>
                            <!-- Añadir una fila por cada producto -->
                        </tbody>
            `;

            const productos = await fetchProductos(lista.id);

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

            const button = document.createElement('md-filled-button');
            button.setAttribute('type', 'submit');
            button.classList.add('calcule-rute');
            button.textContent = 'Calcular ruta';

            listBox.appendChild(listHeader);
            listBox.appendChild(table);
            listBox.appendChild(button);
            listsDiv.appendChild(listBox);

            initializeMoreButtonsListas();
        });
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
                                <td style="display: none;"><input class="edit-id-producto light-mode" name="id" value="${id}"></input></td>
                                <td class="nombre">
                                    <input type="text" class="autocomplete edit-name-producto light-mode" name="name" value="${nombre}" list="product-suggestions"></input>
                                    <datalist id="product-suggestions"></datalist>
                                </td>
                                <td style="display: none;"><input class="edit-marca-producto light-mode" name="marca" value="${marca}"></input></td>
                                <td style="display: none;"><input class="edit-detalles-producto light-mode" name="detalles" value="${detalles}"></input></td>
                                <td class="unidades"><input type="number" class="edit-unidades-producto light-mode" name="unidades" value="${unidades}" min="1"></input></td>
                                <td class="close"><span class="material-symbols-outlined">close</span></td>
                            `;
                            tableBody.appendChild(editRow);
                        });

                        const modal = document.getElementById('modal-list-edit');
                        modal.style.display = 'flex';

                        document.querySelectorAll('#edit-product-table .autocomplete').forEach(input => {
                            addAutocomplete(input);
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

    function inicializaTriggers() {
        const modals = {
            'trigger-location': document.getElementById('modal-location'),
            'trigger-list': document.getElementById('modal-list'),
            'trigger-location-edit': document.getElementById('modal-location-edit'),
            'trigger-location-delete': document.getElementById('modal-location-delete'),
            'trigger-list-share': document.getElementById('modal-list-share'),
            'trigger-list-edit': document.getElementById('modal-list-edit'),
            'trigger-list-delete': document.getElementById('modal-list-delete')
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

                if (modal) {
                    modal.style.display = 'flex';
                }
            });
        });
    }

    // Llamar a la función para obtener y renderizar las ubicaciones al cargar la página
    fetchUbicaciones();
    fetchListas();
    initializeChevronDown();

    // Añadir event listeners a los botones de tipo "popup-trigger" para las ventanas "modal"
    document.querySelectorAll('.popup-trigger').forEach(trigger => {
        trigger.addEventListener('click', function () {
            const targetId = this.getAttribute('data-popup');
            const targetModal = document.getElementById(`modal-${targetId}`);
            if (targetModal) {
                // Ocultar ventanas emergentes "popup"
                document.querySelectorAll('.popup').forEach(popup => {
                    popup.style.display = 'none';
                });

                // Mostrar la ventana "modal"
                targetModal.style.display = 'block';
            }
        });
    });

    // Función para mostrar el modal
    function mostrarModal(modalRute) {
        modalRute.style.display = "block";
    }

    // Función para ocultar el modal
    function ocultarModal(modalRute) {
        modalRute.style.display = "none";
    }

    // Función para observar el botón de cancelar cálculo de ruta
    function observarBotonCancelar(modalRute, cancelRute, abortController) {
        cancelRute.addEventListener('click', () => {
            // Cancelar la solicitud fetch
            abortController.abort();

            // Ocultar el modal
            ocultarModal(modalRute);
        });
    }

    //INICIALIZAR BOTON CHEVRON_DOWN
    function initializeChevronDown() {
        const chevronDownButton = document.getElementById('chevron-down');

        chevronDownButton.addEventListener('click', function (event) {
            event.stopPropagation();

            const popup = document.getElementById('configuration-popup');

            if (popup) {
                // Posicionar el popup cerca del botón
                const rect = chevronDownButton.getBoundingClientRect();
                popup.style.top = `${rect.bottom + window.scrollY + 25}px`;
                popup.style.left = `${rect.left + window.scrollX - 120}px`;
                popup.style.display = 'block';

                // Añadir evento para el botón de preferencia
                const preferenciaButton = document.getElementById('trigger-preferencia');
                preferenciaButton.onclick = () => {
                    const modal = document.getElementById('modal-preferencia');
                    modal.style.display = 'flex';
                };

                // Añadir evento para el botón de politicas
                const politicaButton = document.getElementById('trigger-politica');
                politicaButton.onclick = () => {
                    window.location.href = '/politica'; // Redirigir a politica.html
                };
            }
        });
    }

    //RECUPERA PREFERENCIA DEL USUARIO
    document.getElementById('user-pref').addEventListener('click', function () {
        // Selecciona el radio button que está marcado (checked)
        const selectedOption = document.querySelector('md-radio[tabindex="0"]');
        const modalPref = document.getElementById('modal-preferencia');
        modalPref.style.display = 'none';

        // Verifica si hay una opción seleccionada
        if (selectedOption) {
            // Captura el valor o el id de la opción seleccionada
            const selectedPref = selectedOption.id;
            let valuePref;
            switch (selectedPref) {
                case 'precio-radio': valuePref = 0; break;
                case 'distancia-radio': valuePref = 10; break;
                case 'ambos-radio': valuePref = 5; break;
            }
            console.log('Opción seleccionada:', selectedPref);
            console.log('Valor preferencia: :', valuePref);
            updatePref(valuePref);
        } else {
            console.log('No hay ninguna opción seleccionada.');
        }
    });

    //CONTROLA VENTANA DE AVISO DE COOKIES
    const modalCookies = document.getElementById('modal-cookies');
    const acceptCookiesButton = document.getElementById('accept-cookies');
    const denyCookiesButton = document.getElementById('deny-cookies');

    // Verificar si el usuario ya aceptó las cookies
    const cookiesAccepted = localStorage.getItem('cookiesAccepted');

    // Si las cookies fueron aceptadas antes, ocultar el modal
    if (cookiesAccepted === 'true') {
        modalCookies.style.display = 'none';
    }

    if (cookiesAccepted === 'false') {
        modalCookies.style.display = 'block';
    }

    // Controlar cuando el usuario pulsa el botón "Aceptar"
    acceptCookiesButton.addEventListener('click', function () {
        // Ocultar el modal
        modalCookies.style.display = 'none';

        // Guardar en Local Storage que el usuario aceptó las cookies
        localStorage.setItem('cookiesAccepted', 'true');
    });

    // Controlar cuando el usuario pulsa el botón "Aceptar"
    denyCookiesButton.addEventListener('click', function () {
        // Ocultar el modal
        modalCookies.style.display = 'none';

        // Guardar en Local Storage que el usuario aceptó las cookies
        localStorage.setItem('cookiesAccepted', 'false');
    });

    //OBTIENE UBICACIONES DEL USUARIO
    async function getUserPref() {
        const token = localStorage.getItem('token');
        try {
            const response = await fetch('/getUserPref', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const user_pref = await response.json();
            return user_pref;
        } catch (error) {
            console.error('Error al obtener preferencia de usuario:', error);
        }
    }

    //ACTIVA CALCULO DE RUTA
    async function addCalculateRouteListener() {
        // Seleccionamos todos los botones "Calcular ruta"
        const calculateRouteButtons = document.querySelectorAll('.calcule-rute');

        // Iteramos sobre cada botón y añadimos un listener de eventos
        calculateRouteButtons.forEach(button => {
            button.addEventListener('click', async (event) => {
                event.preventDefault();

                const modalRute = document.getElementById("modal-rute");
                const cancelRute = document.getElementById("btn-cancel-rute");
                const locationBox = document.getElementById('loc-selected');

                if (locationBox != undefined) {
                    mostrarModal(modalRute);
                    const user_pref = await getUserPref();

                    // Crear un AbortController para poder cancelar el fetch si es necesario
                    const abortController = new AbortController();
                    observarBotonCancelar(modalRute, cancelRute, abortController);

                    try {
                        const direccion = locationBox.querySelector('.address').textContent;
                        const user_coords = await geocodeAddress(direccion);

                        //Guardar punto de partida en almacenamiento de sesión
                        sessionStorage.setItem('user_coords', JSON.stringify(user_coords));

                        const listBox = button.closest('.list-box');
                        const listIdElement = listBox.querySelector('.list-id');
                        const listId = listIdElement.getAttribute('data-id');

                        //SACAR DISPONIBILIDAD EN SUPERMERCADOS DE PRODUCTOS DE LA LISTA
                        const productosDisponibilidad = await fetchDisponibilidad(listId);

                        // Validar que el JSON de productos sea válido
                        let productDispList = productosDisponibilidad;

                        console.log('Direccion (home.js)', direccion);
                        console.log('Coordenadas usuario (home.js)', user_coords);
                        console.log('Lista Disponibilidad (home.js)', productDispList);
                        console.log('Preferencia usuario (home.js)', user_pref);

                        // Crear el payload a enviar
                        const payload = {
                            user_coords,
                            lista: productDispList,
                            user_pref
                        };

                        const token = localStorage.getItem('token');

                        // Enviar los datos a la API (app.js)
                        const response = await fetch('/calculeRute', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify(payload),
                            signal: abortController.signal // Asociar el AbortController con la solicitud fetch
                        });

                        // Verificar que la respuesta sea exitosa
                        if (!response.ok) {
                            throw new Error(`Error: ${response.statusText}`);
                        }

                        // Obtener los datos de la respuesta
                        const data = await response.json();

                        // Guardar los datos en el sessionStorage
                        sessionStorage.setItem('routeData', encodeURIComponent(JSON.stringify(data)));
                        var JSONdata = JSON.stringify(data)

                        console.log("Productos (home.js): ", JSONdata.result);

                        // Redirigir a ruta.html
                        window.location.href = 'ruta';
                    } catch (error) {
                        if (error.name === 'AbortError') {
                            console.log('La solicitud fue cancelada.');
                        } else {
                            console.error('Error al enviar los datos a la API:', error);
                            alert('Hubo un error al enviar los datos a la API.');
                        }
                    }
                } else {
                    alert("Primero debes elegir una ubicación de partida.")

                }
            });
        });
    }

    // Función para gestionar la selección de una ubicación
    function selectLocationBox(event) {
        const selectedBox = event.currentTarget;

        // Check if the page is in dark mode
        const isDarkMode = document.body.classList.contains('dark-mode');

        // Buscar cualquier ubicación previamente seleccionada
        const previousSelectedBox = document.getElementById('loc-selected');

        // Si hay una ubicación previamente seleccionada, restablecer su color de fondo
        if (previousSelectedBox) {
            if (isDarkMode) {
                previousSelectedBox.style.backgroundColor = '#232327'; // Dark mode background
                previousSelectedBox.style.color = '#F2F2F2';        // Dark mode text color
                /*previousSelectedBox.classList.toggle('dark-mode');*/
            } else {
                previousSelectedBox.style.backgroundColor = '#FFFFFF'; // Light mode background
                previousSelectedBox.style.color = '#000000';            // Light mode text color
                /*previousSelectedBox.classList.toggle('dark-mode');*/
            }
            previousSelectedBox.removeAttribute('id'); // Remove the 'loc-selected' ID
        }

        // Establecer el color de fondo de la nueva ubicación seleccionada a verde
        selectedBox.style.backgroundColor = '#01A447';
        selectedBox.style.color = '#ffffff';
        // Añadir el ID 'loc-selected' a la nueva ubicación seleccionada
        selectedBox.setAttribute('id', 'loc-selected');
    }

    function addSelectLocationListener(box) {
        box.addEventListener('click', selectLocationBox);
    }

    // Configuración del MutationObserver
    const observer1 = new MutationObserver((mutationsList) => {
        for (let mutation of mutationsList) {
            if (mutation.type === 'childList') {
                addCalculateRouteListener();
                //addSubmitLocationListener();
            }
        }
    });

    // Configuración del MutationObserver
    const observer2 = new MutationObserver((mutationsList) => {
        for (let mutation of mutationsList) {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                mutation.addedNodes.forEach(node => {
                    if (node.classList && node.classList.contains('location-box')) {
                        addSelectLocationListener(node);
                    }
                    // También necesitamos verificar si se han añadido varios location-box dentro de un nuevo contenedor
                    if (node.querySelectorAll) {
                        const boxes = node.querySelectorAll('.location-box');
                        boxes.forEach(box => {
                            addSelectLocationListener(box);
                        });
                    }
                });
            }
        }
    });

    // Configurar el observer para observar el cuerpo del documento
    observer1.observe(document.body, { childList: true, subtree: true });
    observer2.observe(document.body, { childList: true, subtree: true });

    document.addEventListener('DOMContentLoaded', addCalculateRouteListener);

    async function updatePref(user_pref) {
        const token = localStorage.getItem('token');
        try {
            const response = await fetch('/updateUserPref', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ user_pref })
            });
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const data = await response.json();
        } catch (error) {
            console.error('Error al obtener productos:', error);
        }
    }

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

    const toggleButton = document.getElementById('toggleButton');

    //Cambia los estilos dark/light
    toggleButton.addEventListener('click', function () {
        const body = document.body;
        const header = document.getElementById('header');
        const locationBoxes = document.querySelectorAll('.location-box');
        const listBoxes = document.querySelectorAll('.list-box');
        const listHeaders = document.querySelectorAll('.list-header-left span');
        const listTableThs = document.querySelectorAll('.list-table th');
        const mdButtons = document.querySelectorAll('md-filled-button, md-outlined-button');
        const modalsContent = document.querySelectorAll('.modal-content');
        const inputs = document.querySelectorAll('input');

        // Toggle between light-mode and dark-mode classes
        body.classList.toggle('dark-mode');
        header.classList.toggle('dark-mode');

        listBoxes.forEach(function (box) {
            box.classList.toggle('dark-mode');
        });

        locationBoxes.forEach(function (box) {
            box.classList.toggle('dark-mode');
        });

        listHeaders.forEach(function (listHeader) {
            listHeader.classList.toggle('dark-mode');
        });

        listTableThs.forEach(function (listTableTh) {
            listTableTh.classList.toggle('dark-mode');
        });

        mdButtons.forEach(function (mdButton) {
            mdButton.classList.toggle('dark-mode');
        });

        modalsContent.forEach(function (modal) {
            modal.classList.toggle('dark-mode');
        });

        inputs.forEach(function (input) {
            input.classList.toggle('dark-mode');
        });

    });

});


