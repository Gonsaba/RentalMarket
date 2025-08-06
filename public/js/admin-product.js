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

async function getProductInfo(productID) {
    const token = getCookie('token');

    try {
        const response = await fetch(`/products/${productID}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        if (response.ok) {
            console.log('Producto recuperado de la BD');
        } else {
            alert(`Error: ${data.message}`);
        }

        return data;
    } catch (error) {
        alert(`Error: ${error.message}`);
    }
}

async function showProductInfo(productID) {
    console.log("showProductInfo funciona: ", productID);
    // Obtener datos del usuario
    const product = await getProductInfo(productID);
    const formFields = document.getElementById('edit-product-form-fields');

    if (product) {
        // Extraer los datos del usuario
        const nombre = product.nombre;
        const marca = product.marca;
        const cantidad = product.cantidad;
        const unidad_medida = product.unidad_medida;
        const detalles = product.detalles;
        const activo = product.activo;

        // Generar los campos del formulario dinámicamente
        formFields.innerHTML = `
            <input type="hidden" name="id" value="${productID}">
            <label>Nombre: <input type="text" name="nombre" value="${nombre}"></label><br>
            <label>Marca: <input type="text" name="marca" value="${marca}"></label><br>
            <label>Cantidad: <input type="text" name="cantidad" value="${cantidad}"></label><br>
            <label>Unidad de medida: <input type="text" name="unidad_medida" value="${unidad_medida}"></label><br>
            <label>Detalles: <input type="text" name="detalles" value="${detalles}"></label><br>
            <label class="form-check form-switch">
                Activo:
                <div>
                    <input class="form-check-input" type="checkbox" name="activo" ${activo ? 'checked' : ''}>
                </div>
            </label><br>
        `;
    } else {
        formFields.innerHTML = "<p>Product not found.</p>";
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

document.addEventListener('DOMContentLoaded', async () => {
    var productID = getCookie("productID");
    showProductInfo(productID);

    //Obtiene nombre del user y lo establece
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

    //Botón logo lleva a home
    document.getElementById('logo').addEventListener('click', function () {
        window.location.href = 'home';
    });

    // Evento para enviar el formulario de edición
    document.getElementById('edit-product-form').addEventListener('submit', async function (event) {
        event.preventDefault();

        const formData = new FormData(this);
        const productData = {};

        for (const [key, value] of formData.entries()) {
            productData[key] = value;
        }

        const productId = productData.id;
        const token = getCookie('token');

        try {
            const response = await fetch(`/editProduct/${productId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ productData })
            })
                .then(response => {
                    if (!response.ok) {
                        var myToastEl = document.getElementById('warningToast')
                        var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                        var toastBody = myToastEl.querySelector('.toast-body');
                        toastBody.textContent = `Ha ocurrido un error al procesar tu solicitud: ${error.message}`;
                        myToast.show();
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                    return response.json();
                })
                .then(data => {
                    var myToastEl = document.getElementById('successToast')
                    var myToast = bootstrap.Toast.getOrCreateInstance(myToastEl)
                    var toastBody = myToastEl.querySelector('.toast-body');
                    toastBody.textContent = `Producto actualizado correctamente.`;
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
});