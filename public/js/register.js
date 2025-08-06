document.addEventListener('DOMContentLoaded', () => {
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