

//FUNCIÓN GENERA TABLA CON RESULTADOS DE CÁLCULO DE RUTA
export function generateTable(result) {
    // Recuperar el contenedor principal
    const container = document.getElementById("list-container");

    //console.log("Result (generateTable): ", result);
    //console.log("Supermercados (generateTable): ", result.supermercados);

    // Iterar sobre cada supermercado
    for (const [supId, sup] of Object.entries(result.supermercados)) {

        // Crear el encabezado del supermercado
        const ul = document.createElement('ul');
        const li = document.createElement('li');
        li.textContent = sup.supermercado;
        li.style.cssText = 'font-weight:bold';
        ul.appendChild(li);
        container.appendChild(ul);

        // Crear la tabla
        const table = document.createElement('table');

        // Crear el encabezado de la tabla
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');

        const thNumber = document.createElement('th');
        thNumber.textContent = 'Nº';
        headerRow.appendChild(thNumber);

        const thName = document.createElement('th');
        thName.className = 'nombre-column';
        thName.textContent = 'Nombre';
        headerRow.appendChild(thName);

        const thPrice = document.createElement('th');
        thPrice.textContent = 'Precio';
        headerRow.appendChild(thPrice);

        const thUnits = document.createElement('th');
        thUnits.textContent = 'Unidades';
        headerRow.appendChild(thUnits);

        const thCheckbox = document.createElement('th');
        headerRow.appendChild(thCheckbox);

        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Crear el cuerpo de la tabla
        const tbody = document.createElement('tbody');

        // Añadir los productos a la tabla
        for (const product of sup.productos) {
            const row = document.createElement('tr');

            const tdNumber = document.createElement('td');
            tdNumber.textContent = product.producto_id;
            row.appendChild(tdNumber);

            const tdName = document.createElement('td');
            tdName.textContent = product.nombre;
            row.appendChild(tdName);

            const tdPrice = document.createElement('td');
            tdPrice.textContent = product.precio.toFixed(2) + ' €';
            row.appendChild(tdPrice);

            const tdUnits = document.createElement('td');
            tdUnits.textContent = product.unidades;
            row.appendChild(tdUnits);

            const tdCheckbox = document.createElement('td');
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            tdCheckbox.appendChild(checkbox);
            row.appendChild(tdCheckbox);

            tbody.appendChild(row);
        }

        table.appendChild(tbody);
        container.appendChild(table);
    }

    // Crear la tabla del costo total
    const totalTable = document.createElement('table');

    // Crear el encabezado de la tabla
    const totalThead = document.createElement('thead');
    const totalHeaderRow = document.createElement('tr');

    const thCost = document.createElement('th');
    thCost.textContent = 'Coste total';
    totalHeaderRow.appendChild(thCost);

    totalThead.appendChild(totalHeaderRow);
    totalTable.appendChild(totalThead);

    // Crear el cuerpo de la tabla
    const totalTbody = document.createElement('tbody');
    const totalRow = document.createElement('tr');

    const tdCost = document.createElement('td');
    tdCost.textContent = result.costo_total.toFixed(2) + ' €';
    totalRow.appendChild(tdCost);

    totalTbody.appendChild(totalRow);
    totalTable.appendChild(totalTbody);
    container.appendChild(totalTable);

    // Añadir el contenedor principal al cuerpo del documento
    //document.body.appendChild(container);
}


/*async function inicializarMapa(userCoords, supermercados) {
    const { lat, lon } = userCoords;

    // Centrar el mapa en la ubicación de partida
    const map = L.map('map').setView([lat, lon], 13);

    // Agregar el mapa base de OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Agregar un marcador rojo para la ubicación de partida
    L.marker([lat, lon], { color: 'red' }).addTo(map)
        .bindPopup(`<b>Ubicación de Partida</b><br>(${lat}, ${lon})`)
        .openPopup();

    // Coordenadas para la ruta (incluye ubicación de partida y supermercados)
    const rutaCoords = [
        [lat, lon],
        ...supermercados.map(sup => [sup.lat, sup.lon]),
        [lat, lon]
    ];

    // Construir la URL para la API de OSRM
    const osrmUrl = `http://router.project-osrm.org/route/v1/driving/${rutaCoords.map(coord => coord.reverse().join(',')).join(';')}?overview=full&geometries=geojson`;

    try {
        const response = await axios.get(osrmUrl);
        const route = response.data.routes[0];

        // Dibujar la ruta en el mapa
        L.geoJSON(route.geometry, { color: 'blue' }).addTo(map);
    } catch (error) {
        console.error("Error al obtener la ruta desde OSRM:", error);
        alert("No se pudo trazar la ruta real en el mapa.");
    }

    // Agregar marcadores para cada supermercado
    supermercados.forEach(sup => {
        L.marker([sup.lat, sup.lon]).addTo(map)
            .bindPopup(`<b>${sup.name}</b><br>(${sup.lat}, ${sup.lon})`)
            .openPopup();
    });
}
*/

async function inicializarMapa(userCoords, supermercados) {
    const { lat, lon } = userCoords;

    // Centrar el mapa en la ubicación de partida
    const map = L.map('map').setView([lat, lon], 13);

    // Agregar el mapa base de OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Agregar un marcador rojo para la ubicación de partida
    L.marker([lat, lon], { color: 'red' }).addTo(map)
        .bindPopup(`<b>Ubicación de Partida</b><br>(${lat}, ${lon})`)
        .openPopup();

    // Log coordinates to verify before sending them to OSRM
    //console.log("User coordinates:", [lat, lon]);
    //console.log("Supermercados:", supermercados);

    // Validating the supermercado coordinates before building the route
    const rutaCoords = [
        [lat, lon],
        ...supermercados.map(sup => {
            if (sup.lat && sup.lon) {
                return [sup.lat, sup.lon];
            } else {
                console.error("Invalid coordinates for supermarket:", sup);
                return null;
            }
        }).filter(coord => coord !== null), // Filter out any null values
        [lat, lon]
    ];

    // Constructing the OSRM request URL with proper formatting
    const osrmUrl = `http://router.project-osrm.org/route/v1/driving/${rutaCoords.map(coord => coord.reverse().join(',')).join(';')}?overview=full&geometries=geojson`;

    try {
        console.log("OSRM Request URL:", osrmUrl);
        const response = await axios.get(osrmUrl);
        const route = response.data.routes[0];

        // Dibujar la ruta en el mapa
        L.geoJSON(route.geometry, { color: 'blue' }).addTo(map);
    } catch (error) {
        console.error("Error al obtener la ruta desde OSRM:", error);
        alert("No se pudo trazar la ruta real en el mapa.");
    }

    // Agregar marcadores para cada supermercado validado
    supermercados.forEach(sup => {
        if (sup.lat && sup.lon) {
            L.marker([sup.lat, sup.lon]).addTo(map)
                .bindPopup(`<b>${sup.name}</b><br>(${sup.lat}, ${sup.lon})`)
                .openPopup();
        } else {
            console.error("Invalid LatLng for marker:", sup);
        }
    });
}

document.addEventListener('DOMContentLoaded', async () => {

    document.getElementById('go-back').addEventListener('click', function () {
        window.location.href = 'home';
    });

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

    // Obtener los datos desde el sessionStorage
    const data = JSON.parse(decodeURIComponent(sessionStorage.getItem('routeData')));
    const userCoords = JSON.parse(sessionStorage.getItem('user_coords'));

    if (data) {
        generateTable(data);

        // Extraer los supermercados seleccionados del resultado
        const supermercados = Object.entries(data.supermercados).map(([supId, supData]) => {
            // Validar si lat y lon existen
            if (!supData.lat || !supData.lon) {
                console.error(`Missing coordinates for supermarket: ${supData.supermercado}`, supData);
                return null; // Omitir este supermercado si faltan las coordenadas
            }

            return {
                name: supData.supermercado, // Nombre del supermercado
                lat: supData.lat,            // Latitud
                lon: supData.lon             // Longitud
            };
        }).filter(sup => sup !== null); // Filtrar cualquier entrada nula

        inicializarMapa(userCoords, supermercados); //añadir parámetro supermercados del resultado
    } else {
        console.error('No data found');
    }
});