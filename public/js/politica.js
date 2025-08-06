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
function setCookie(nombre, valor, dias) {
    const fecha = new Date();
    fecha.setTime(fecha.getTime() + (dias * 24 * 60 * 60 * 1000));
    const expires = "expires=" + fecha.toUTCString();
    document.cookie = nombre + "=" + valor + ";" + expires + ";path=/";
}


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

    var tema = getCookie("tema");

    if (tema == "dark") {
        putDark();
    } else if (tema == "light") {
        putLight();
    }

    document.getElementById('go-back').addEventListener('click', function () {
        window.location.href = 'home';
    });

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

    //Obtiene el nombre del usuario
    async function getUserDetails() {
        const token = localStorage.getItem('token');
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
            console.error('Error al obtener usuario actual:', error);
        }
    }
});