//MODALES UBICACION Y LISTA
document.addEventListener('DOMContentLoaded', function () {

    const cancelButtons = document.querySelectorAll('.btn-cancel');
    const acceptButtons = document.querySelectorAll('.btn-accept');
    const addProductButton = document.getElementById('add-product-btn');
    //const productTable = document.getElementById('product-table').getElementsByTagName('tbody')[0];
    const productTable = document.getElementById('product-table');
    var productTableElement;

    if (productTable) {
        productTableElement = productTable.getElementsByTagName('tbody')[0];
    }

    const editAddProductButton = document.getElementById('edit-add-product-btn');
    const editProductTable = document.getElementById('edit-product-table').getElementsByTagName('tbody')[0];

    //Elimina filas de la tabla de productos al pulsar "X"
    window.cargaModal = function cargaModal() {
        const closeButtons = document.querySelectorAll('#edit-product-table .close span, #product-table .close span');

        closeButtons.forEach(button => {
            button.addEventListener('click', async function () {

                const targetRow = button.closest('.product-row');
                targetRow.remove();
                totalFilas();
            });
        });
    }

    //Prevenir que el clic dentro del popup cierre el popup
    document.querySelectorAll('.popup, .modal').forEach(element => {
        element.addEventListener('click', function (event) {
            event.stopPropagation();
        });
    });

    //Devuelve el nº total de filas de la tabla de productos de una lista
    function totalFilas() {
        const productTableBody = document.getElementById('product-table').querySelector('tbody');
        const totalListElement = document.getElementById('totalList');
        const rowCount = productTableBody.getElementsByClassName('product-row').length;
        totalListElement.textContent = rowCount;
    }

    //Función para resetear las filas del formulario a una sola fila
    function resetFilas() {
        const productTableBody = document.getElementById('product-table').querySelector('tbody');
        productTableBody.innerHTML = `
            <tr class="product-row">
                <td class="nombre">
                    <input type="text" class="autocomplete" name="name" list="product-suggestions">
                        <datalist id="product-suggestions"></datalist>
                </td>
                <td class="unidades">
                    <input type="number" name="units" value="1">
                </td>
                <td class="close">
                    <span class="material-symbols-outlined">close</span>
                </td>
            </tr>
        `;
        totalFilas();
        // Añadir autocompletado al campo reiniciado
        //addAutocomplete(productTableBody.querySelector('input[name="name"]'));
    }

    //Añadir fila de producto en "+ Añadir lista"
    function addProductRow() {
        const productTableBody = productTable.getElementsByTagName('tbody')[0];
        const newRow = productTableBody.insertRow();
        newRow.classList.add('product-row');
        newRow.innerHTML = `
            <td class="nombre">
                <input type="text" class="autocomplete" name="name" list="product-suggestions">
                <datalist id="product-suggestions"></datalist>
            </td>
            <td class="unidades">
                <input type="number" name="units" min="1" value="1">
            </td>
            <td class="close">
                <span class="material-symbols-outlined">close</span>
            </td>
        `;
        addAutocomplete_prod(newRow.querySelector('input[name="name"]')); // Añadir autocompletado al nuevo campo
        totalFilas();
        cargaModal();
    }

    //Añadir fila de producto en "+ Editar lista"
    function editAddProductRow() {
        const newRow = editProductTable.insertRow();
        newRow.classList.add('product-row');
        newRow.innerHTML = `
            <td style="display: none;"><input class="edit-id-producto" name="id"></input></td>
            <td class="nombre">
                <input type="text" class="autocomplete edit-name-producto" name="name" list="product-suggestions">
                <datalist id="product-suggestions"></datalist>
            </td>
            <td style="display: none;"><input class="edit-marca-producto" name="marca"></input></td>
            <td style="display: none;"><input class="edit-detalles-producto" name="detalles"></input></td>
            <td class="unidades"><input type="number" class="edit-unidades-producto" name="unidades" min="1" value="1"></input></td>
            <td class="close"><span class="material-symbols-outlined">close</span></td>
        `;
        addAutocomplete_prod(newRow.querySelector('input[name="name"]')); // Añadir autocompletado al nuevo campo
        cargaModal();
    }

    //Actualiza numero de filas al mostrar modal crear lista
    const triggerList = document.getElementById('trigger-list');
    if (triggerList) {
        triggerList.addEventListener('click', () => {
            totalFilas();
        });
    }

    //Ocultar ventanas modales y resetear valores al pulsar Cancelar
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
            if (targetId != 'modal-password') {
                document.getElementById(targetId).style.display = 'none';
                console.log("OCULTANDO MODAL: ", targetId);
                const form = document.getElementById(targetId).querySelector('form');
                if (form) {
                    //form.reset();
                    //resetFilas();
                    //window.location.reload();
                }
            }
        });
    });

    //Mostrar sugerencias de productos
    function showSuggestions_prod(inputElement, suggestions) {
        clearSuggestions_prod(inputElement);
        const dataList = document.getElementById('product-suggestions');
        suggestions.forEach(suggestion => {
            const option = document.createElement('option');
            option.value = suggestion.nombre;
            dataList.appendChild(option);
        });
    }

    //Mostrar sugerencias
    function showSuggestions_loc(inputElement, suggestions) {
        console.log("Sugestion recibida: " + suggestions);
        clearSuggestions_loc(inputElement);
        const dataList = document.getElementById('location-suggestions');
        suggestions.forEach(suggestion => {
            const option = document.createElement('option');
            option.value = suggestion.nombre;
            dataList.appendChild(option);
        });
    }

    //Limpiar sugerencias de productos
    function clearSuggestions_prod() {
        const dataList = document.getElementById('product-suggestions');
        dataList.innerHTML = '';
    }

    //Limpiar sugerencias de direcciones
    function clearSuggestions_loc() {
        const dataList = document.getElementById('location-suggestions');
        dataList.innerHTML = '';
    }

    //Autocompletado para productos
    window.addAutocomplete_prod = function addAutocomplete_prod(inputElement) {
        inputElement.addEventListener('input', async () => {
            const searchTerm = inputElement.value;
            if (searchTerm.length < 2) {
                clearSuggestions_prod(inputElement);
                return;
            }
            const response = await fetch(`/autocomplete/products?term=${searchTerm}`);
            const suggestions = await response.json();
            showSuggestions_prod(inputElement, suggestions);
        });
    }

    //Autocompletado para direcciones de OpenStreetMap
    window.addAutocomplete_loc = function addAutocomplete_loc(inputElement) {
        inputElement.addEventListener('input', async () => {
            const searchTerm = inputElement.value;
            if (searchTerm.length < 2) {
                clearSuggestions_loc(inputElement);
                return;
            }
            const response = await fetch(`/autocomplete/locations?term=${searchTerm}`);
            const suggestions = await response.json();
            showSuggestions_loc(inputElement, suggestions);
        });
    }

    //Añadir autocompletado a los campos existentes de productos al cargar la página
    document.querySelectorAll('#product-table .autocomplete').forEach(input => {
        addAutocomplete_prod(input);
    });

    document.querySelectorAll('#edit-product-table .autocomplete').forEach(input => {
        addAutocomplete_prod(input);
    });

    //Añadir autocompletado a los campos existentes de direcciones al cargar la página
    document.querySelectorAll('#location .autocomplete-loc').forEach(input => {
        addAutocomplete_loc(input);
        console.log("Location capturada: ", input);
    });

    document.querySelectorAll('#edit-address .autocomplete-loc').forEach(input => {
        addAutocomplete_loc(input);
    });

    //Llama función de añadir fila cuando se pulsa "+ Añadir producto" en "+ Añadir lista"
    if (addProductButton) {
        addProductButton.addEventListener('click', addProductRow);
    }

    if (editAddProductButton) {
        editAddProductButton.addEventListener('click', editAddProductRow);
    }

    /*
    // Ocultar ventanas modales y popups al hacer clic fuera de ellas
    window.addEventListener('click', function () {
        document.querySelectorAll('.modal, .popup').forEach(element => {
            element.style.display = 'none';
        });
    });*/

    //const moreButtons = document.querySelectorAll('.more-horiz');
    //const popupLoc = document.getElementById('opt-loc');
    //const popupList = document.getElementById('opt-list');

    //MOSTRAR POPUPS -> MORE-HORIZ
    /*moreButtons.forEach(button => {
        button.addEventListener('click', function (event) {
            event.stopPropagation();

            // Ocultar ambos popups antes de mostrar el correcto
            popupLoc.style.display = 'none';
            popupList.style.display = 'none';

            // Determinar cuál popup mostrar basado en el contenedor padre del botón
            const parentBox = button.closest('.location-box, .list-box');
            let popup;
            if (parentBox.classList.contains('location-box')) {
                popup = popupLoc;
            } else if (parentBox.classList.contains('list-box')) {
                popup = popupList;
            }
            
            if (popup) {
                // Posicionar el popup cerca del botón
                const rect = button.getBoundingClientRect();
                popup.style.top = `${rect.bottom + window.scrollY}px`;
                popup.style.left = `${rect.left + window.scrollX}px`;
                popup.style.display = 'block';
            }
        });
    });*/

    /*
        //Mostrar ventanas modales según + Añadir Ubi/+Añadir List
        triggers.forEach(trigger => {
            trigger.addEventListener('click', function (event) {
                event.stopPropagation();
                const modalId = this.id;
                const modal = modals[modalId];
                modal.style.display = 'flex';
    
                //Ocultar popup que lo accionó
                //popup.style.display = 'none';
    
                // Aplicar autocompletado a los campos de entrada en el modal que ya existen
                modal.querySelectorAll('.autocomplete').forEach(input => {
                    addAutocomplete(input);
                });
            });
        });
    */
    /*
        const popups = document.querySelectorAll('.popup');
        const modalDivs = document.querySelectorAll('.modal');
    
        // Ocultar el popup cuando se hace clic fuera de él
        document.addEventListener('click', function (event) {
            popups.forEach(popup => {
                if(popup.contains(event.target)) return;
                popup.style.display = 'none';
            });
        });
    
        // Ocultar el popup cuando se hace clic fuera de él
        document.addEventListener('click', function (event) {
            modalDivs.forEach(modal => {
                if(modal.contains(event.target)) return;
                modal.style.display = 'none';
            });
        });
    */
    // Prevenir que el clic dentro del popup cierre el popup
    /*document.querySelectorAll('.popup').forEach(popup => {
        popup.addEventListener('click', function (event) {
            event.stopPropagation();
        });
    });*/

    // Ocultar ventanas modales al pulsar fuera
    /*window.addEventListener('click', function (event) {
        const modalReciente = document.querySelector('.modal.show');
        document.querySelectorAll('.modal').forEach(popup => {
            if (popup !== modalReciente) {
                popup.style.display = 'none';
            }
        });
    });*/

    /*// Añadir un evento al hacer clic en cualquier parte del documento
    window.addEventListener('click', function (event) {
        for (const modalId in modals) {
            const modal = modals[modalId];
            if (modal.style.display === 'block' && !modal.contains(event.target)) {
                modal.style.display = 'none';
            }
        }
    });

    // Prevenir que el clic dentro del modal cierre el modal
    for (const modalId in modals) {
        const modal = modals[modalId];
        modal.addEventListener('click', function (event) {
            event.stopPropagation();
        });
    }*/



    //------------------------------------------------------------------------------
});

/*document.addEventListener('DOMContentLoaded', function() {
    const popupTriggers = document.querySelectorAll('.popup-trigger');
    const listBoxes = document.querySelectorAll('material-symbols-outlined popup-trigger more_horiz');
    const chevronIcons = document.querySelectorAll('.chevron');
    const locationBoxes = document.querySelectorAll('.location-box');
    
    function togglePopup(event) {
        const popup = event.currentTarget.closest('.list-box').querySelector('.popup');
        if (popup) {
            popup.style.display = popup.style.display === 'block' ? 'none' : 'block';
            event.stopPropagation();
        }
    }

    function togglePopup(event) {
        const popup = event.currentTarget.closest('.list-box').querySelector('.popup');
        const button = event.currentTarget;
    
        if (popup && button) {
            popup.style.display = popup.style.display === 'block' ? 'none' : 'block';
    
            // Calcular la posición del popup
            const buttonRect = button.getBoundingClientRect();
            const popupHeight = popup.offsetHeight;
            const popupWidth = popup.offsetWidth;
            
            // Obtener la posición del clic relativa al documento
            const clickX = event.clientX;
            const clickY = event.clientY;
    
            // Establecer la posición del popup
            const popupTop = clickY + 'px';
            let popupLeft = clickX + 'px';
    
            // Ajustar la posición del popup si se sale del ancho de la ventana
            const windowWidth = window.innerWidth;
            if (clickX + popupWidth > windowWidth) {
                popupLeft = (windowWidth - popupWidth) + 'px';
            }
    
            // Establecer la posición del popup
            popup.style.top = popupTop;
            popup.style.left = popupLeft;
    
            event.stopPropagation();
        }
    } 
    
    popupTriggers.forEach(trigger => {
        trigger.addEventListener('click', togglePopup);
    });
    

    listBoxes.forEach(listBox => {
        listBox.addEventListener('click', function(event) {
            const popup = listBox.querySelector('.popup');
            if (popup) {
                popup.style.display = 'block';
                event.stopPropagation();
            }
        });
    });

    locationBoxes.forEach(locationBox => {
        locationBox.addEventListener('click', function(event) {
            const popup = locationBox.querySelector('.popup');
            if (popup) {
                popup.style.display = 'block';
                event.stopPropagation();
            }
        });
    });

    chevronIcons.forEach(chevron => {
        chevron.addEventListener('click', function(event) {
            const listBox = event.currentTarget.closest('.list-box');
            const popup = listBox.querySelector('.popup .popup-detail');
            if (popup) {
                popup.style.display = 'block';
                event.stopPropagation();
            }
        });
    });

    document.addEventListener('click', function(event) {
        const popups = document.querySelectorAll('.popup');
        popups.forEach(popup => {
            if (popup && event.target !== popup && !popup.contains(event.target)) {
                popup.style.display = 'none';
            }
        });
    });
});
*/