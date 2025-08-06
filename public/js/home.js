// ESTABLECE EL VALOR DE UNA COOKIE
function setCookie(nombre, valor, dias) {
    const fecha = new Date();
    fecha.setTime(fecha.getTime() + (dias * 24 * 60 * 60 * 1000));
    const expires = "expires=" + fecha.toUTCString();
    document.cookie = nombre + "=" + valor + ";" + expires + ";path=/";
}

// RECUPERA EL VALOR DE UNA COOKIE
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
    console.log("NO SE ENCONTRÓ LA COOKIE");
    return "";
}

// ESTABLECE EL TEMA OSCURO
function putDark() {
    const listBoxes = document.querySelectorAll(".list-box");
    const locationBoxes = document.querySelectorAll(".location-box");
    document.getElementById('htmlPage').setAttribute('data-bs-theme', 'dark');

    // Recorrer cada elemento y establecer el atributo "data-bs-theme" a "dark"
    listBoxes.forEach(listBox => {
        listBox.setAttribute('data-bs-theme', 'dark');
    });
    locationBoxes.forEach(locationBox => {
        locationBox.setAttribute('data-bs-theme', 'dark');
    });

    //Establecer cookie para las demás páginas
    setCookie("tema", "dark", 10);
}

// ESTABLECE EL TEMA CLARO
function putLight() {
    const listBoxes = document.querySelectorAll(".list-box");
    const locationBoxes = document.querySelectorAll(".location-box");
    document.getElementById('htmlPage').setAttribute('data-bs-theme', 'light');

    // Recorrer cada elemento y establecer el atributo "data-bs-theme" a "dark"
    listBoxes.forEach(listBox => {
        listBox.setAttribute('data-bs-theme', 'light');
    });
    locationBoxes.forEach(locationBox => {
        locationBox.setAttribute('data-bs-theme', 'light');
    });

    //Establecer cookie para las demás páginas
    setCookie("tema", "light", 10);
}

function applyTheme() {
    const tema = getCookie("tema");

    if (tema === "dark") {
        putDark();
    } else {
        putLight();
    }
}

// CIERRA SESIÓN
function logout() {
    // Elimina el token del local storage
    localStorage.removeItem('token');

    document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";

    // Redirije a login
    window.location.href = '/logout';
}

// OBTIENE TOKEN JWT DE LA URL
function getJwtFromQuery() {
    const params = new URLSearchParams(window.location.search);
    console.log("PARAMS: ", params);
    return params.get('token');
}

document.addEventListener('DOMContentLoaded', async () => {
    //Obtener token de seguridad
    const jwtToken = getCookie('token');

    // Si existe token, lo guardamos en localStorage y limpiamos el query params de la URL por seguridad
    if (jwtToken) {
        localStorage.setItem('token', jwtToken);
    }else{
        console.log("No existe token");
    }

    setPreferencias();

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

    applyTheme();

    //Obtiene el nombre del usuario
    async function getUserDetails() {
        const token = localStorage.getItem('token');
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

    //CREAR UBICACIÓN
    async function createLocation(nombre, direccion, coords) {
        const token = localStorage.getItem('token');
        try {
            const response = await fetch('/createUbi', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ nombre, coords, direccion })
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            else if (response.ok) {
                var myToastEl = document.getElementById('successToast')
                var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                var toastBody = myToastEl.querySelector('.toast-body');
                toastBody.textContent = `Ubicación añadida correctamente.`;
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
            applyTheme();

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

    //EDITAR UBICACIÓN
    async function editLocation(locationId, nombre, direccion, coords) {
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
            else if (response.ok) {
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
        const locationId = document.getElementById('loc-id-delete').value.trim();
        const token = localStorage.getItem('token');

        try {
            const response = await fetch(`/deleteUbi/${locationId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            else if (response.ok) {
                var myToastEl = document.getElementById('successToast')
                var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                var toastBody = myToastEl.querySelector('.toast-body');
                toastBody.textContent = `Ubicación eliminada correctamente.`;
                myToast.show();
            }

            const data = await response.json();

            // Actualizar la interfaz con los nuevos datos            
            const locIdElement = document.querySelector(`.loc-id[data-id="${locationId}"]`);
            const locationBox = locIdElement ? locIdElement.closest('.location-box') : null;

            if (locationBox) {
                locationBox.remove();
            } else {
                console.error('Error: No se encontró locationBox con ID:', locationId);
            }
        } catch (error) {
            //alert(`Error: ${error.message}`);
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;

            myToast.show();
            return null;
        }
    });

    let nombreLista = '';
    let totalLista = '';

    document.getElementById('nombreList').addEventListener('input', function () {
        nombreLista = this.value.trim();
    });

    // CREAR LISTA
    document.getElementById('submit-list').addEventListener('click', async function (e) {
        e.preventDefault();

        const nombreLista = document.getElementById('nombreList').value.trim(); // Asegúrate de obtener el nombre de la lista
        if (!nombreLista) {
            var myToastEl = document.getElementById('warningToast');
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl);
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
            var myToastEl = document.getElementById('warningToast');
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl);
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Añade algún producto antes de guardar la lista.`;
            myToast.show();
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
            const data = await response.json();

            if (response.ok) {
                const { id, nombreLista, totalLista, insertedProducts } = data;
                var myToastEl = document.getElementById('successToast');
                var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl);
                var toastBody = myToastEl.querySelector('.toast-body');
                toastBody.textContent = `Lista añadida correctamente.`;
                myToast.show();

                // Aquí es donde se añade la nueva lista al DOM
                addListToDOM({ id, nombreLista, totalLista, insertedProducts });
            }
        } catch (error) {
            var myToastEl = document.getElementById('warningToast');
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl);
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
            myToast.show();
        }
    });

    // Función para añadir la nueva lista al DOM
    function addListToDOM(data) {
        const listBox = document.createElement('div');
        listBox.classList.add('list-box');
        listBox.setAttribute('data-bs-theme', 'dark');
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
                        <td style="display: none;">${producto.id}</td> <!-- Use the inserted ID -->
                        <td>${producto.name}</td>
                        <td style="display: none;">${producto.brand || ''}</td>
                        <td>${producto.units}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <md-filled-button type="submit" class="calcule-rute" value="">Calcular ruta</md-filled-button>
    `;

        // Añadir la nueva lista al contenedor de listas
        document.querySelector('.lists').appendChild(listBox);

        //Aplicar tema e inicializar botones
        applyTheme();
        initializeMoreButtonsListas();
        inicializaTriggers();

        // Añadir el evento para calcular la ruta
        const button = listBox.querySelector('.calcule-rute');
        button.addEventListener('click', async (e) => calculateRute(e, button));
    }

    //EDITAR LISTA -> Cuando se acepta la edición
    document.getElementById('edit-list').addEventListener('click', async function (e) {
        e.preventDefault();
        const nombre = document.getElementById('edit-name-list').value.trim();
        const listID = document.getElementById('edit-id-list').value.trim();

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
            const unidadesProducto = row.querySelector('.edit-unidades-producto').value.trim();

            if (nombreProducto === '' || unidadesProducto === '') {
                alert('Por favor, complete todos los campos');
                return;
            }

            productos.push({
                id: idProducto,
                nombre: nombreProducto,
                marca: marcaProducto,
                unidades: unidadesProducto
            });
        });

        const token = localStorage.getItem('token');

        const response = await fetch(`/editList/${listID}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ nombre, productos })
        });

        const data = await response.json();

        if (response.ok) {
            var myToastEl = document.getElementById('successToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Lista editada correctamente.`;
            myToast.show();
        } else {
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${data.message}`;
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
                    <td>${producto.unidades}</td>
                `;
                tbody.appendChild(row);
            });

            document.getElementById('modal-list-edit').style.display = 'none';
        } else {
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Error: No se encontró listBox con ID: ${listID}`;
            myToast.show();
        }
    });

    //ELIMINAR LISTA
    document.getElementById('delete-list').addEventListener('click', async function (e) {
        e.preventDefault();
        const listID = document.getElementById('list-id-delete').value.trim();
        const token = localStorage.getItem('token');

        try {
            const response = await fetch(`/deleteList/${listID}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (response.ok) {
                var myToastEl = document.getElementById('successToast')
                var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                var toastBody = myToastEl.querySelector('.toast-body');
                toastBody.textContent = `Lista eliminada correctamente`;
                myToast.show();
            } else {
                var myToastEl = document.getElementById('warningToast')
                var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                var toastBody = myToastEl.querySelector('.toast-body');
                toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${data.message}`;
                myToast.show();
            }

            // Actualizar la interfaz con los nuevos datos            
            const listIDElement = document.querySelector(`.list-id[data-id="${listID}"]`);
            const listBox = listIDElement ? listIDElement.closest('.list-box') : null;

            if (listBox) {
                listBox.remove();
            } else {
                var myToastEl = document.getElementById('warningToast')
                var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                var toastBody = myToastEl.querySelector('.toast-body');
                toastBody.textContent = `Error: No se encontró listBox con ID: ${listID}`;
                myToast.show();
            }
        } catch (error) {
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Error: No se encontró listBox con ID: ${error.message}`;
            myToast.show();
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
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Error al obtener ubicaciones:: ${error}`;
            myToast.show();
        }
    }

    //Oculta popups
    function hidePopups() {
        document.querySelectorAll('.popup').forEach(popup => {
            popup.style.display = 'none';
        });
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
                if (!parentBox) {
                    //console.error('No se encontró el contenedor padre con la clase .location-box');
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
        applyTheme();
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
            //console.error('Error al obtener listas:', error);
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
            //console.error('Error al obtener productos:', error);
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
            //console.error('Error al obtener productos:', error);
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
                                    <th>Unidades</th>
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

            button.addEventListener('click', async (e) => calculateRute(e, button));

            initializeMoreButtonsListas();
        });
        applyTheme();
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
                    //console.log('No se encontró el contenedor padre con la clase .list-box');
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
                            const unidades = row.cells[3].textContent;

                            const editRow = document.createElement('tr');
                            editRow.classList.add("product-row");
                            editRow.innerHTML = `
                                <td style="display: none;"><input class="edit-id-producto" name="id" value="${id}"></input></td>
                                <td class="nombre">
                                    <input type="text" class="autocomplete edit-name-producto" name="name" value="${nombre}" list="product-suggestions"></input>
                                    <datalist id="product-suggestions"></datalist>
                                </td>
                                <td style="display: none;"><input class="edit-marca-producto" name="marca" value="${marca}"></input></td>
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
        applyTheme();
    }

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
        if (formUbicacionInitialized) return; // Evita la re-inicialización
        formUbicacionInitialized = true;

        const ACCESS_TOKEN = "pk.eyJ1IjoiZ29uc2FiYTI3IiwiYSI6ImNtYzNuNXh2ejA3aGQycXF6dHF5YzEwOWEifQ.waiWVzPtWYSnFj0XAy62sQ";

        // Autofill initialization
        mapboxsearch.config.accessToken = ACCESS_TOKEN;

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

        // when the user selects a suggested address, show the minimap
        autofillCollection.addEventListener("retrieve", async (e) => {
            // set the feature on the minimap
            if (minimap) {
                minimap.feature = e.detail.features[0];
                showMap();
            }
        });

        // when the form is submitted, use confirmAddress() to confirm the address
        const form = document.getElementById("address-form");
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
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

    async function setPreferencias() {
        const user_pref = await getUserPref();
        if (user_pref !== undefined) {
            // 1. Marcar opción seleccionada para radio preferencia
            if (user_pref[0].preferencia == 0) {
                const precioRadio = document.getElementById('precio-radio');
                precioRadio.checked = true;
            } else if (user_pref[0].preferencia === 5) {
                const ambosRadio = document.getElementById('ambos-radio');
                ambosRadio.checked = true;
            } else if (user_pref[0].preferencia === 10) {
                const distanciaRadio = document.getElementById('distancia-radio');
                distanciaRadio.checked = true;
            }

            // 2. Marcar el valor del radio en el slider
            const slider = document.getElementById("maxRateSlider");
            const output = document.getElementById("sliderValue");

            // Asignar el valor de preferencia al input y al span
            slider.value = user_pref[0].radio; // Asignar el valor al input
            output.innerHTML = user_pref[0].radio; // Asignar el valor al span

            // Actualizar el valor del span cuando se cambie el slider
            slider.oninput = function () {
                output.innerHTML = this.value;
            };
        }
    }

    //INICIALIZAR BOTON CHEVRON_DOWN
    async function initializeChevronDown() {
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
                preferenciaButton.onclick = async () => {
                    setPreferencias();
                    const modal = document.getElementById('modal-preferencia');
                    modal.style.display = 'flex';
                };

                // Añadir evento para el botón de perfil
                const perfilButton = document.getElementById('trigger-profile');
                perfilButton.onclick = () => {
                    const userID = document.getElementById('user-id').textContent;
                    setCookie("userID", userID, 10);
                    window.location.href = 'profile';
                };

                // Añadir evento para el botón de politicas
                const politicaButton = document.getElementById('trigger-politica');
                politicaButton.onclick = () => {
                    window.location.href = '/politica'; // Redirigir a politica.html
                };

                // Añadir evento para el botón de salir
                const logoutButton = document.getElementById('trigger-logout');
                logoutButton.onclick = () => {
                    //window.location.href = '/login'; // Redirigir a login.html
                    logout();
                };
            }
        });
    }

    //ESTABLECE PREFERENCIA DEL USUARIO
    document.getElementById('user-pref').addEventListener('click', function () {
        // Selecciona el radio button que está marcado (checked)
        const selectedOption = document.querySelector('md-radio[tabindex="0"]');
        const modalPref = document.getElementById('modal-preferencia');
        modalPref.style.display = 'none';

        // Verifica si hay una opción seleccionada
        if (selectedOption) {
            // Captura el valor o el id de la opción seleccionada
            const selectedPref = selectedOption.id;
            let valueRadio = document.getElementById("sliderValue").textContent;
            let valuePref;
            switch (selectedPref) {
                case 'precio-radio': valuePref = 0; break;
                case 'distancia-radio': valuePref = 10; break;
                case 'ambos-radio': valuePref = 5; break;
            }
            //console.log('Opción seleccionada:', selectedPref);
            //console.log('Valor preferencia: :', valuePref);
            updatePref(valuePref, valueRadio);
        } else {
            //console.log('No hay ninguna opción seleccionada.');
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `No hay ninguna opción seleccionada.`;
            myToast.show();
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

    //OBTIENE PREFERENCIAS DEL USUARIO
    async function getUserPref() {
        const token = localStorage.getItem('token');
        try {
            const response = await fetch('/getUserPref', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const user_pref = await response.json();
            return user_pref;
        } catch (error) {
            console.error('Error al obtener preferencia de usuario:', error);
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Error al obtener preferencia de usuario: ${error}`;
            myToast.show();
        }
    }

    async function calculateRute(event, button) {
        event.preventDefault();

        const modalRute = document.getElementById("modal-rute");        //Modal de carga de ruta
        const cancelRute = document.getElementById("btn-cancel-rute");  //Botón de cancelación de ruta
        const locationBox = document.getElementById('loc-selected');    //Ubicación de partida seleccionada

        if (locationBox != undefined) {
            mostrarModal(modalRute);
            const user_pref = await getUserPref();
            const radio_max = document.getElementById('sliderValue').textContent;
            console.log("RADIO_MAX_RUTA: ", radio_max );

            // Crear un AbortController para poder cancelar el fetch si es necesario
            const abortController = new AbortController();
            observarBotonCancelar(modalRute, cancelRute, abortController);

            try {
                // Obtener las coordenadas de la ubicación seleccionada
                const coordsElement = locationBox.querySelector('.loc-coords');
                const coordsArray = coordsElement.textContent.split(',').map(coord => coord.trim());
                const locIDElement = locationBox.querySelector('.loc-id');
                const locID = locIDElement.getAttribute('data-id');   //ID de la ubicacion a calcular ruta
                const user_coords = {
                    lat: parseFloat(coordsArray[0]), // Latitud
                    lon: parseFloat(coordsArray[1])  // Longitud
                };

                //Guardar punto de partida en almacenamiento de sesión
                sessionStorage.setItem('user_coords', JSON.stringify(user_coords));

                const listBox = button.closest('.list-box');
                const listIDElement = listBox.querySelector('.list-id');
                const listID = listIDElement.getAttribute('data-id');   //ID de la lista a calcular ruta

                //SACAR DISPONIBILIDAD EN SUPERMERCADOS DE PRODUCTOS DE LA LISTA
                const productosDisponibilidad = await fetchDisponibilidad(listID);

                console.log("Productos disponibles:", productosDisponibilidad);

                // Validar que el JSON de productos sea válido
                let productDispList = productosDisponibilidad;

                // Crear el payload a enviar
                const payload = {
                    locID,
                    user_coords,
                    listID,
                    lista: productDispList,
                    user_pref,
                    radio_max
                };

                console.log("Payload enviado:", payload);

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

                //console.log("Productos (home.js): ", JSONdata.result);

                // Redirigir a ruta.html
                window.location.href = 'ruta';
            } catch (error) {
                if (error.name === 'AbortError') {
                    //console.log('La solicitud fue cancelada.');
                } else {
                    //console.error('Error al enviar los datos a la API:', error);
                }
            }
        } else {
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Primero debes elegir una ubicación de partida.`;
            myToast.show();
        }
    }

    // Función para gestionar la selección de una ubicación
    function selectLocationBox(event) {
        //Capturar la ubicación seleccionada
        const selectedBox = event.currentTarget;

        // Buscar cualquier ubicación previamente seleccionada
        const previousSelectedBox = document.getElementById('loc-selected');

        // Añadir el ID 'loc-selected' a la nueva ubicación seleccionada
        selectedBox.setAttribute('id', 'loc-selected');

        // Remove the 'loc-selected' ID
        previousSelectedBox?.removeAttribute('id');
    }

    function addSelectLocationListener(box) {
        box.addEventListener('click', selectLocationBox);
    }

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
    observer2.observe(document.body, { childList: true, subtree: true });

    //ACTUALIZA LA PREFERENCIA DEL USUARIO
    async function updatePref(user_pref, max_radio) {
        const token = localStorage.getItem('token');
        try {
            const response = await fetch('/updateUserPref', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ user_pref, max_radio })
            });

            if (response.ok) {
                var myToastEl = document.getElementById('successToast')
                var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                var toastBody = myToastEl.querySelector('.toast-body');
                toastBody.textContent = `Preferencias añadidas correctamente.`;
                myToast.show();
                //window.location.reload();
            } else {
                var myToastEl = document.getElementById('warningToast')
                var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                var toastBody = myToastEl.querySelector('.toast-body');
                toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${data.message}`;
                myToast.show();
            }

            const data = await response.json();
        } catch (error) {
            var myToastEl = document.getElementById('warningToast')
            var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
            var toastBody = myToastEl.querySelector('.toast-body');
            toastBody.textContent = `Error al obtener productos: ${error}`;
            myToast.show();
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
});

$(document).ready(function () {
    $('#checkbox').change(function () {
        // Obtener el tema actual
        const currentTheme = $('#htmlPage').attr('data-bs-theme');
        // Establecer el tema opuesto
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        $('#htmlPage').attr('data-bs-theme', newTheme);

        if (newTheme == "dark") {
            putDark();
        } else if (newTheme == "light") {
            putLight();
        }
    });
});