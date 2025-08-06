function handleCredentialResponse(response) {
    // El token JWT de Google está en response.credential
    // Envíalo a tu backend para validarlo y autenticar al usuario
    fetch('/google-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential })
    })
    .then(res => res.json())
    .then(data => {
        // Maneja la respuesta de tu backend (por ejemplo, redirige al usuario)
        if (data.success) {
            window.location.href = '/home';
        } else {
            alert('Error de autenticación');
        }
    });
}

function init() {
    gapi.load('auth2', function () {
        gapi.auth2.init({
            client_id: '400365977793-epdkrqvc1b0r5tcaevfm406c5sbjrhng.apps.googleusercontent.com.apps.googleusercontent.com',
            scope: 'profile email'
        });
    });
}

function onSignIn(googleUser) {
    var profile = googleUser.getBasicProfile();
    console.log('ID: ' + profile.getId()); // No envíes esto a tu servidor
    console.log('Nombre: ' + profile.getName());
    console.log('Imagen: ' + profile.getImageUrl());
    console.log('Correo: ' + profile.getEmail());

    // Aquí puedes enviar el token al servidor para autenticar al usuario
    var id_token = googleUser.getAuthResponse().id_token;
    // Enviar id_token a tu servidor
}

function signOut() {
    var auth2 = gapi.auth2.getAuthInstance();
    auth2.signOut().then(function () {
        console.log('Usuario desconectado.');
    });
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

function togglePasswordVisibility() {
    const passwordInput = document.getElementById("loginContrasena");
    const visibilityIcon = document.getElementById("icon-visibility");

    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        visibilityIcon.textContent = "visibility_off"; // Cambia el icono a "visibility_off"
    } else {
        passwordInput.type = "password";
        visibilityIcon.textContent = "visibility"; // Cambia el icono a "visibility"
    }
}

document.addEventListener('DOMContentLoaded', () => {

    var tema = getCookie("tema");

    if (tema == "dark") {
        document.getElementById('htmlPage').setAttribute('data-bs-theme', 'dark');
    } else if (tema == "light") {
        document.getElementById('htmlPage').setAttribute('data-bs-theme', 'light');
    }

    // Agrega un event listener al icono para llamar a la función togglePasswordVisibility
    document.getElementById("icon-visibility").addEventListener("click", togglePasswordVisibility);

    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const correo = document.getElementById('loginCorreo').value;
        const contrasena = document.getElementById('loginContrasena').value;

        const response = await fetch('/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ correo, contrasena })
        });

        const data = await response.json();
        if (response.ok) {
            if (data.rol === 'admin') {
                window.location.href = '/admin'; // Redirigir a admin.html
            } else if (data.rol === 'regular') {
                window.location.href = '/home'; // Redirigir a home.html
            } else {
                console.warn('Rol de usuario desconocido:', data.rol);
            }
        } else {
            alert(`Error: ${data.message}`);
        }
    });
});