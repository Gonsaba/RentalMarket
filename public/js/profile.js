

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
    const token = localStorage.getItem('token');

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
        if (response.ok) {
            console.log('Usuario recuperado de la BD');
        } else {
            alert(`Error: ${data.message}`);
        }

        return data;
    } catch (error) {
        alert(`Error: ${error.message}`);
    }
}

async function showUserInfo(userID) {
    console.log("showUserInfo funciona: ", userID);
    // Obtener datos del usuario
    const user = await getUserInfo(userID);

    const formFields = document.getElementById('edit-user-form-fields');

    if (user) {
        // Extraer los datos del usuario
        const nombre = user.nombre;
        const correo = user.correo;
        const preferencia = user.preferencia;
        const rol = user.rol;

        // Generar los campos del formulario dinámicamente
        formFields.innerHTML = `
            <input type="hidden" name="id" id="user-id-input" value="${userID}">
            <label>Nombre: <input type="text" name="nombre" value="${nombre}"></label><br>
            <label>Correo: <input type="text" name="correo" value="${correo}"></label><br>
            <!-- <label>Preferencia: <input type="number" min="0" max="10" step="1" name="preferencia" value="${preferencia}"></label><br>-->
            <!-- <label>Rol: <select name="rol" value="${rol}">
                          <option value="regular">Usuario estándar</option>
                          <option value="admin">Administrador</option>
                        </select>
            </label> -->
            <br>
        `;
    } else {
        formFields.innerHTML = "<p>User not found.</p>";
    }
    inicializaTriggers();
}


function inicializaTriggers() {
    const modals = {
        'trigger-password': document.getElementById('modal-password')
    };

    const triggers = document.querySelectorAll('.popup-trigger');

    //MOSTRAR MODALE
    triggers.forEach(trigger => {
        trigger.addEventListener('click', function () {

            hidePopups(); // Ocultar todos los popups antes de mostrar el modal

            const triggerId = trigger.id;
            const modal = modals[triggerId];
            console.log('Modal a mostrar: ', modal);

            if (modal) {
                modal.style.display = 'flex';
            }
        });
    });
}

//OCULTA POPUPS
function hidePopups() {
    document.querySelectorAll('.popup').forEach(popup => {
        popup.style.display = 'none';
    });
}

const navTabs = document.querySelectorAll('.nav-link');

navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        sessionStorage.setItem('activeTab', tab.getAttribute('id'));
    });
});

// ESTABLECE EL VALOR DE UNA COOKIE
function setCookie(nombre, valor, dias) {
    const fecha = new Date();
    fecha.setTime(fecha.getTime() + (dias * 24 * 60 * 60 * 1000));
    const expires = "expires=" + fecha.toUTCString();
    document.cookie = nombre + "=" + valor + ";" + expires + ";path=/";
}

//ESTABLECE TEMA OSCURO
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

//ESTABLECE TEMA CLARO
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

document.addEventListener('DOMContentLoaded', async () => {

    const cancelButtons = document.querySelectorAll('.btn-cancel');
    const acceptButtons = document.querySelectorAll('.btn-accept');

    var userID = getCookie("userID");
    showUserInfo(userID);

    var tema = getCookie("tema");

    if (tema == "dark") {
        putDark();
    } else if (tema == "light") {
        putLight();
    }

    document.getElementById('go-back').addEventListener('click', function () {
        window.location.href = 'home';
    });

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

    //Ocultar ventanas modales y resetear valores al pulsar Aceptar
    acceptButtons.forEach(button => {
        button.addEventListener('click', function () {
            const targetId = this.getAttribute('data-target');
            document.getElementById(targetId).style.display = 'none';
            console.log("OCULTANDO MODAL: ", targetId);
            const form = document.getElementById(targetId).querySelector('form');
            if (form) {
                //form.reset();
                //resetFilas();
                //window.location.reload();
            }
        });
    });

    // Al cargar la página, recupera el tab activo del localStorage y lo activa
    /*const activeTabId = sessionStorage.getItem('activeTab');
    if (activeTabId) {
        const activeTab = document.getElementById(activeTabId);
        if (activeTab) {
            activeTab.click(); // This will trigger the Bootstrap tab functionality
        }
    }*/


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
        const token = localStorage.getItem('token');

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
                    }
                    return response.json();
                })
                .then(data => {
                    var myToastEl = document.getElementById('successToast')
                    var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                    var toastBody = myToastEl.querySelector('.toast-body');
                    toastBody.textContent = `Usuario actualizado correctamente`;
                    myToast.show();
                })
                .catch(error => {
                    console.error('Error:', error);
                    // Handle errors appropriately, e.g., display an error message
                });;
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    });

    document.getElementById('password-form').addEventListener('submit', async function (event) {
        event.preventDefault();

        const formData = new FormData(this);
        const userData = {};

        for (const [key, value] of formData.entries()) {
            userData[key] = value;
        }

        const userId = document.getElementById('user-id-input')?.value;
        if (!userId) {
            alert('User ID is required.');
            return;
        }
        const token = localStorage.getItem('token');

        try {
            const response = await fetch(`/editUserPassword/${userId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(userData)
            })
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    } else if (response.status === 204) {
                        var myToastEl = document.getElementById('successToast')
                        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                        var toastBody = myToastEl.querySelector('.toast-body');
                        toastBody.textContent = `Contraseña actualizada correctamenteee`;
                        myToast.show();
                    }
                    return response.json();
                })
                .then(data => {
                    var myToastEl = document.getElementById('successToast')
                    var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                    var toastBody = myToastEl.querySelector('.toast-body');
                    toastBody.textContent = `Contraseña actualizada correctamente`;
                    myToast.show();
                })
                .catch(error => {
                    console.error('Error:', error);
                    // Handle errors appropriately, e.g., display an error message
                });;
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    })
});