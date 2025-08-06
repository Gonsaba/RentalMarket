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
    const passwordInput = document.getElementById("contrasena");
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

    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const nombre = document.getElementById('nombre-usuario').value;
        const correo = document.getElementById('email').value;
        const contrasena = document.getElementById('contrasena').value;

        if (nombre === '' || correo === '' || contrasena === '') {
            alert('Por favor, complete todos los campos.');
            return;
        }

        console.log("Email: ", correo);
        console.log("Nombre: ", nombre);
        console.log("Contrasena: ", contrasena);

        try {
            const response = await fetch('/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ nombre, correo, contrasena })
            });

            const data = await response.json();
            if (response.ok) {
                alert('Usuario registrado con éxito');
                window.location.href = '/home'; // Redirigir a home.html
            } else {
                alert(`Error: ${data.error}`);
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error en la comunicación con el servidor.');
        }
    });
});