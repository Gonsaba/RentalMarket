function setCookie(nombre, valor, dias) {
    const fecha = new Date();
    fecha.setTime(fecha.getTime() + (dias * 24 * 60 * 60 * 1000));
    const expires = "expires=" + fecha.toUTCString();
    document.cookie = nombre + "=" + valor + ";" + expires + ";path=/";
}

function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
}

function editUser(user) {
    console.log("Calling updateUser(user)");
    setCookie("userID", user.id, 10);
    window.location.href = '/admin-user';
}

function editProduct(prod) {
    console.log("Calling updateUser(user)");
    setCookie("productID", prod.id, 10);
    window.location.href = '/admin-product';
}

async function getAndShowUsers() {
    const token = getCookie('token');

    try {
        const response = await fetch(`/users`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        if (response.ok) {
            console.log('Usuarios recuperados de la BD');
        } else {
            alert(`Error: ${data.message}`);
        }

        // Actualizar la lista de usuarios con usuarios recuperados          
        const usersTable = document.querySelector(`#users-table`);

        if (usersTable) {
            //Logica para rellenar la tabla con los usuarios devueltos por la consulta
            const tbody = usersTable.querySelector('tbody');
            tbody.innerHTML = ''; // Limpiar la tabla antes de agregar nuevos datos

            data.forEach(user => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${user.id}</td>
                    <td>${user.nombre}</td>
                    <td>${user.correo}</td>
                    <td>${user.preferencia}</td>
                    <td>${user.rol}</td>
                    <td>${user.activo ? 'Sí' : 'No'}</td>
                    <td><span class='material-symbols-outlined edit-user'>edit</span></td>
                `;

                row.querySelector('.edit-user').addEventListener('click', () => {
                    editUser(user);
                });

                tbody.appendChild(row);
            });
        } else {
            console.error('Error: No se encontró usersTable');
        }
    } catch (error) {
        alert(`Error: ${error.message}`);
    }
}

async function getAndShowProducts() {
    const token = getCookie('token');

    try {
        const response = await fetch(`/products`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        if (response.ok) {
            console.log('Productos recuperados de la BD');
        } else {
            alert(`Error: ${data.message}`);
        }

        // Actualizar la lista de usuarios con usuarios recuperados          
        const productsTable = document.querySelector(`#products-table`);

        if (productsTable) {
            //Logica para rellenar la tabla con los usuarios devueltos por la consulta
            const tbody = productsTable.querySelector('tbody');
            tbody.innerHTML = ''; // Limpiar la tabla antes de agregar nuevos datos

            data.forEach(prod => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${prod.id}</td>
                    <td>${prod.nombre}</td>
                    <td>${prod.marca}</td>
                    <td>${prod.cantidad}</td>
                    <td>${prod.unidad_medida}</td>
                    <td>${prod.detalles}</td>
                    <td>${prod.activo ? 'Sí' : 'No'}</td>
                    <td><span class='material-symbols-outlined edit-product'>edit</span></td>
                `;

                row.querySelector('.edit-product').addEventListener('click', () => {
                    editProduct(prod);
                });

                tbody.appendChild(row);
            });
        } else {
            console.error('Error: No se encontró productsTable');
        }
    } catch (error) {
        alert(`Error: ${error.message}`);
    }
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

window.addEventListener('DOMContentLoaded', async function () {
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

    getAndShowUsers();
    getAndShowProducts();

    //Botón logo lleva a home
    document.getElementById('logo').addEventListener('click', function () {
        window.location.href = 'home';
    });

    //Recuerda la ultima tab activa
    const navTabs = document.querySelectorAll('.nav-link');
    navTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            sessionStorage.setItem('activeTab', tab.getAttribute('id'));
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

    const searchInputUsers = document.getElementById("searchInputUsers");
    searchInputUsers.addEventListener("keyup", searchTermUsers);

    function searchTermUsers() {
        var input, filter, table, tbody, tr, td, i, txtValue, cells, found;
        input = document.getElementById("searchInputUsers");
        filter = input.value.toUpperCase();
        table = document.getElementById("users-table");
        tbody = table.getElementsByTagName("tbody")[0];
        tr = tbody.getElementsByTagName("tr");

        for (i = 0; i < tr.length; i++) {
            found = false; // Flag to track if a match is found in any of the relevant columns
            cells = tr[i].getElementsByTagName("td"); //Get all cells in the row

            //Check ID, Nombre, and Correo columns (index 0, 1, and 2 respectively)
            for (let j = 0; j < 3; j++) {
                if (cells[j]) {
                    txtValue = cells[j].textContent || cells[j].innerText;
                    if (txtValue.toUpperCase().indexOf(filter) > -1) {
                        found = true; //Set found to true if a match is found in any of the columns
                        break; //Exit the inner loop once a match is found
                    }
                }
            }
            if (found) {
                tr[i].style.display = "";
            } else {
                tr[i].style.display = "none";
            }
        }
    }

    const searchInputProducts = document.getElementById("searchInputProducts");
    searchInputProducts.addEventListener("keyup", searchTermProducts);

    function searchTermProducts() {
        var input, filter, table, tbody, tr, td, i, txtValue, cells, found;
        input = document.getElementById("searchInputProducts");
        filter = input.value.toUpperCase();
        table = document.getElementById("products-table");
        tbody = table.getElementsByTagName("tbody")[0];
        tr = tbody.getElementsByTagName("tr");

        for (i = 0; i < tr.length; i++) {
            found = false; // Flag to track if a match is found in any of the relevant columns
            cells = tr[i].getElementsByTagName("td"); //Get all cells in the row

            //Check ID, Nombre, and Correo columns (index 0, 1, and 2 respectively)
            for (let j = 0; j < 3; j++) {
                if (cells[j]) {
                    txtValue = cells[j].textContent || cells[j].innerText;
                    if (txtValue.toUpperCase().indexOf(filter) > -1) {
                        found = true; //Set found to true if a match is found in any of the columns
                        break; //Exit the inner loop once a match is found
                    }
                }
            }
            if (found) {
                tr[i].style.display = "";
            } else {
                tr[i].style.display = "none";
            }
        }
    }
});