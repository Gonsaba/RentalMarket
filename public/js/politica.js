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
});