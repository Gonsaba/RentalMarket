const express = require('express');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const path = require('path');
const database = require('./database');
require('dotenv').config();

const axios = require('axios');
const geolib = require('geolib');
const { exec } = require('child_process');

const app = express();
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());

const SECRET_KEY =  process.env.SECRET_KEY; //'your_secret_key'; // Cambia esto a un secreto más seguro en producción


//AUTENTICACIÓN DE USUARIO MEDIANTE TOKEN
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) return res.sendStatus(401);

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) {
            console.log('Token verification failed:', err.message);
            return res.sendStatus(403);
        }
        req.user = user;
        next();
    });
}

//REGISTRO
app.post('/register', async (req, res) => {
    try {
        const { nombre, correo, contrasena } = req.body;
        const newUser = { nombre, correo, contrasena };
        const result = await database.registerUser(newUser);
        res.status(201).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


//RECUPERAR UBICACIONES DE USER
app.get('/getUserName', authenticateToken, async (req, res) => {
    try {
        const id_usuario_actual = req.user.id;
        const userName = await database.getUserName(id_usuario_actual);
        res.json(userName);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

//LOGIN
app.post('/login', async (req, res) => {
    try {
        const { correo, contrasena } = req.body;
        const user = await database.authenticateUser(correo, contrasena);
        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user.id, correo: user.correo }, SECRET_KEY, { expiresIn: '120m' });
        res.json({ token });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ACTUALIZAR PREFERENCIA DEL USUARIO
app.put('/updateUserPref', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id; // Obtener el ID del usuario de la sesión actual
        const { user_pref } = req.body;

        const result = await database.updateUserPref(userId, user_pref);
        res.status(201).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR PREFERENCIA DE USUARIO
app.get('/getUserPref', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const userPref = await database.getUserPref(userId);
        res.json(userPref);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREAR UBICACIÓN
app.post('/createUbi', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id; // Obtener el ID del usuario de la sesión actual
        const { nombre, coords, direccion } = req.body;

        const newUbi = { nombre, coords, userId, direccion };
        const result = await database.createUbi(newUbi);
        res.status(201).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// EDITAR UBICACIÓN
app.put('/editUbi/:id', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const { nombre, coords, direccion } = req.body;

        console.log("Coords: ", coords);
        console.log("nombre: ", nombre);
        console.log("direccion: ", direccion);

        const updatedUbi = { nombre, coords, userId, direccion };
        const result = await database.editUbi(id, updatedUbi);

        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ELIMINAR UBICACIÓN
app.delete('/deleteUbi/:id', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id; // Obtener el ID del usuario autenticado
        const { id } = req.params; // Obtener el ID de la ubicación desde los parámetros de la URL

        // Verificar si la ubicación pertenece al usuario
        const result = await database.deleteUbi(id, userId);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Ubicación no encontrada o no tiene permiso para eliminarla.' });
        }

        res.status(200).json({ message: 'Ubicación eliminada con éxito.' });
    } catch (error) {
        console.error('Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR UBICACIONES DE USER
app.get('/ubicaciones', authenticateToken, async (req, res) => {
    try {
        const id_usuario_actual = req.user.id;
        const ubicaciones = await database.getUbicaciones(id_usuario_actual);
        res.json(ubicaciones);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREAR LISTA
app.post('/createList', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id; // Obtener el ID del usuario de la sesión actual
        const { nombreLista, totalLista, productos } = req.body;
        const newList = { nombreLista, totalLista, productos, userId };

        const result = await database.createList(newList);
        res.status(201).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// EDITAR LISTA
app.put('/editList/:id', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const { nombre, productos } = req.body;

        console.log(productos);

        const updatedList = { nombre, userId };
        const result = await database.editList(id, updatedList, productos);

        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ELIMINAR LISTA
app.delete('/deleteList/:id', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id; // Obtener el ID del usuario autenticado
        const { id } = req.params; // Obtener el ID de la lista desde los parámetros de la URL

        // Verificar si la lista pertenece al usuario
        const result = await database.deleteList(id, userId);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Lista no encontrada o no tiene permiso para eliminarla.' });
        }

        res.status(200).json({ message: 'Lista eliminada con éxito.' });
    } catch (error) {
        console.error('Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// ELIMINAR PRODUCTO DE LISTA
app.delete('/deleteProduct/:listId/:productId', authenticateToken, async (req, res) => {
    try {
        const { listId, productId } = req.params;
        const userId = req.user.id;

        const result = await database.deleteProduct(listId, productId, userId);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Producto no encontrado o no tiene permiso para eliminarlo.' });
        }

        res.status(200).json({ message: 'Producto eliminado de la lista.' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR LISTAS DE USER
app.get('/listas', authenticateToken, async (req, res) => {
    try {
        const id_usuario_actual = req.user.id;
        const listas = await database.getListas(id_usuario_actual);
        res.json(listas);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR PRODUCTOS DE LISTA
app.get('/listas/:id/productos', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id; // Obtener el ID del usuario autenticado
        const { id } = req.params; // Obtener el ID de la lista desde los parámetros de la URL

        // Verificar si la lista pertenece al usuario y obtener los productos
        const productos = await database.getProductos(id, userId);

        if (!productos) {
            return res.status(404).json({ error: 'Lista no encontrada o no tiene permiso para verla.' });
        }

        res.status(200).json(productos);
    } catch (error) {
        console.error('Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR PRODUCTOS DE LISTA JUNTO CON SUPERMERCADOS DONDE ESTAN DISPONIBLES
app.get('/disponibilidad/listas/:id', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id; // Obtener el ID del usuario autenticado
        const { id } = req.params; // Obtener el ID de la lista desde los parámetros de la URL

        // Verificar si la lista pertenece al usuario y obtener los productos
        const productosDisponibilidad = await database.getDisponibilidadProductos(id, userId);

        if (!productosDisponibilidad) {
            return res.status(404).json({ error: 'Lista no encontrada o no tiene permiso para verla.' });
        }

        console.log("PRODUCTOS DISPONIBILIDAD: ", productosDisponibilidad);

        res.status(200).json(productosDisponibilidad);
    } catch (error) {
        console.error('Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});


// Función para realizar la búsqueda del supermercado más cercano de cada marca
async function buscarSupermercadosCercanos(user_coords) {
    const lat = user_coords.lat;
    const lon = user_coords.lon; 

    /*console.log("Lat: ", lat);
    console.log("Lon: ", lon);*/

    const overpassUrl = `https://overpass-api.de/api/interpreter`;
    const marcas = {
        "El Corte Inglés": 1,
        "Mercadona": 2,
        "Carrefour": 3,
        "Carrefour City": 3,
        "Carrefour Market": 3,
        "Alcampo": 4,
        "Consum": 5,
        "Lidl": 6,
        "Bonpreu": 7
    };

    // Convertir la lista de marcas en un formato compatible con la consulta Overpass
    const marcasRegex = Object.keys(marcas).join('|').replace(/ /g, '\\s');

    // Consulta Overpass para encontrar todos los supermercados de las marcas
    const query = `
        [out:json];
        node["shop"="supermarket"]
        ["brand"~"${marcasRegex}"];
        out body;
    `;

    try {
        const response = await axios.post(overpassUrl, `data=${encodeURIComponent(query)}`);
        const allSupermercados = response.data.elements.map(element => ({
            name: element.tags.name,
            brand: element.tags.brand,
            id: marcas[element.tags.brand],
            lat: element.lat,
            lon: element.lon,
            distance: geolib.getDistance(
                { latitude: lat, longitude: lon },
                { latitude: element.lat, longitude: element.lon }
            ) / 1000 // Convertir la distancia a kilómetros
        }));

        // Filtrar para obtener solo el supermercado más cercano de cada marca
        const supermercadosMasCercanos = Object.keys(marcas).map(marca => {
            const supermercadosDeMarca = allSupermercados.filter(sup => sup.brand === marca);
            if (supermercadosDeMarca.length > 0) {
                // Encontrar el supermercado más cercano para la marca actual
                return supermercadosDeMarca.reduce((prev, curr) => (prev.distance < curr.distance ? prev : curr));
            }
            return null;
        }).filter(sup => sup !== null); // Eliminar posibles valores nulos
        
        //console.log("supermercadosMasCercanos: ", supermercadosMasCercanos);
        return supermercadosMasCercanos;
    } catch (error) {
        console.error("Error al buscar supermercados cercanos:", error);
        return [];
    }
}

//AUTOCOMPLETAR PRODUCTOS
app.get('/autocomplete/products', async (req, res) => {
    try {
        const searchTerm = req.query.term;
        const products = await database.searchProductsByName(searchTerm);
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

function formatProductList(lista) {
    // Asegurarse de que cada propiedad y valor esté entre comillas dobles
    let formattedList = lista.map(producto => {
        return {
            "id": producto.id,
            "nombre": String(producto.nombre),
            "marca": String(producto.marca),
            "cantidad": String(producto.cantidad),
            "unidad_medidad": String(producto.unidad_medidad),
            "detalles": String(producto.detalles),
            "unidades": String(producto.unidades)
        };
    });

    // Convertir la lista de supermercados formateados a una cadena JSON
    let listJson = JSON.stringify(formattedList);

    // Escapar las comillas dobles en el JSON para que pueda ser pasada como argumento
    listJson = listJson.replace(/"/g, '\\"');

    return listJson;
}

//VERSION PYTHON
//CALCULAR RUTA -> recibe los datos necesarios para calcular la ruta
app.post('/calculeRute', authenticateToken, async (req, res) => {
    const { user_coords, lista, user_pref } = req.body;
    
    let Conjunto_Entrada_Prods = lista;
    let Conjunto_Entrada_Sups = await buscarSupermercadosCercanos(user_coords);
    let user_pref_value = user_pref[0].preferencia;

    /*const User_Coords = {
        lat: 41.39351360845978,
        lon: 2.1662636749653403
    };

    const Conjunto_Entrada_Prods = {
        81: {
            nombre: 'Crema de chocolate fondant light Nestlé Sveltesse de 125 g.',
            marca: 'SVELTESSE',
            cantidad: '125.0',
            unidad_medida: 'g.',
            unidades: '3',
            supermercados: {
                5: { precio: 1.75 },
                1: { precio: 2.55 },
                3: { precio: 2.69 },
                4: { precio: 2.48 }
            }
        },
        150: {
            nombre: 'JOYAS DEL VALLE Pimientos rojos a tiras 0.06kg',
            marca: 'JOYAS DEL VALLE',
            cantidad: '0.06',
            unidad_medida: 'kg',
            unidades: '1',
            supermercados: {
                1: { precio: 3.39 },
                3: { precio: 1.39 },
                7: { precio: 1.99 }
            }
        },
        233: {
            nombre: 'OLD EL PASO Tortillas mejicanas de trigo 0.041kg',
            marca: 'OLD EL PASO',
            cantidad: '0.041',
            unidad_medida: 'kg',
            unidades: '2',
            supermercados: {
                7: { precio: 2.45 }
            }
        },
        489: {
            nombre: 'Cerveza El alcázar botella 33 cl',
            marca: 'ALCAZAR',
            cantidad: '33.0',
            unidad_medida: 'cl',
            unidades: '1',
            supermercados: {
                5: { precio: 11.95 },
                1: { precio: 1.41 },
                3: { precio: 1.3 }
            }
        }
    };

    const Conjunto_Entrada_Sups = [
        { name: 'El Corte Ingles', brand: 'El Corte Ingles', id: 1, lat: 41.594526, lon: 2.2704485, distance: 0.367 },
        { name: 'Mercadona', brand: 'Mercadona', id: 2, lat: 41.394526, lon: 2.1704485, distance: 0.367 },
        { name: 'Carrefour', brand: 'Carrefour', id: 3, lat: 41.405634, lon: 2.1917031, distance: 2.517 },
        { name: 'Alcampo', brand: 'Alcampo', id: 4, lat: 41.4032182, lon: 2.1816499, distance: 1.679 },
        { name: 'Charter', brand: 'Consum', id: 5, lat: 41.4005548, lon: 2.1717201, distance: 0.907 },
        { name: 'Lidl', brand: 'Lidl', id: 6, lat: 41.4004677, lon: 2.1656895, distance: 0.776 },
        { name: 'Bonpreu', brand: 'Bonpreu', id: 7, lat: 41.3889444, lon: 2.1614246, distance: 0.65 }
    ];*/

    /*console.log("Preferencia usuario: ", user_pref_value);
    console.log("Coordenadas usuario (app.js): ", user_coords);
    console.log("Lista de productos: ", Conjunto_Entrada_Prods);
    console.log("Supermercados cercanos: ", Conjunto_Entrada_Sups);*/

    /*let User_Pref_format = JSON.stringify(user_pref);
    User_Pref_format = User_Pref_format.replace(/"/g, '\\"');*/

    let User_Coords_format = JSON.stringify(user_coords);
    User_Coords_format = User_Coords_format.replace(/"/g, '\\"');

    let Conjunto_Entrada_Prods_format = JSON.stringify(Conjunto_Entrada_Prods);
    Conjunto_Entrada_Prods_format = Conjunto_Entrada_Prods_format.replace(/"/g, '\\"');

    let Conjunto_Entrada_Sups_format = JSON.stringify(Conjunto_Entrada_Sups);
    Conjunto_Entrada_Sups_format = Conjunto_Entrada_Sups_format.replace(/"/g, '\\"');

    const pythonScriptPath = 'C:\\Users\\ansab\\Documents\\TFG\\node_mariadb\\public\\voraz\\alg_voraz_DEFINITIVO.py';
    const args = `${user_pref_value} "${User_Coords_format}" "${Conjunto_Entrada_Prods_format}" "${Conjunto_Entrada_Sups_format}"`;

    // Se envían location y products al algoritmo PYTHON para calcular la ruta
    exec(`python ${pythonScriptPath} ${args}`, async (error, stdout, stderr) => {
        if (error) {
            console.error(`Error ejecutando el script de Python: ${error}`);
            res.status(500).json({ error: 'Error ejecutando el script de Python' });
            return;
        }
        if (stderr) {
            console.error(`stderr: ${stderr}`);
        }

        try {
            // Se reciben los datos de la ruta calculada
            const resultadoRecibido = JSON.parse(stdout);

            //console.log("Resultado recibido: ", resultadoRecibido);
            const resultadoTransformado = {
                supermercados: {},
                costo_total: resultadoRecibido.costo_total
            };

            resultadoRecibido.solucion.forEach(item => {
                const supermercadoId = item.supermercado_id;
                const totalProducto = item.precio * item.unidades;

                // Si el supermercado no está en el objeto, agregarlo
                if (!resultadoTransformado.supermercados[supermercadoId]) {
                    resultadoTransformado.supermercados[supermercadoId] = {
                        supermercado: item.supermercado,
                        lat: item.lat,
                        lon: item.lon,
                        productos: []
                    };
                }

                // Agregar el producto al supermercado correspondiente
                resultadoTransformado.supermercados[supermercadoId].productos.push({
                    producto_id: item.producto_id,
                    nombre: item.nombre,
                    precio: item.precio,
                    unidades: item.unidades,
                    total: totalProducto
                });
            });
            
            res.json(resultadoTransformado);
        } catch (parseError) {
            console.error("Error parsing JSON output:", parseError);
            res.status(500).json({ error: 'Error parsing JSON output' });
        }
    });
});

// Ruta para la página de inicio de sesión
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/login.html'));
});

// Ruta para la página de registro
app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/register.html'));
});

// Ruta para la página de registro
app.get('/verify_email', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/verify_email.html'));
});

// Ruta para la página de inicio
app.get('/home', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/home.html'));
});

// Ruta para la página de inicio
app.get('/ruta', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/ruta.html'));
});

// Ruta para la página de politica
app.get('/politica', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/politica.html'));
});

// Otras rutas
app.get('/editUbi/:id', authenticateToken, (req, res) => {
    // Manejar la lógica de la ruta y devolver el archivo HTML correspondiente
});

app.get('/editList/:id', authenticateToken, (req, res) => {
    // Manejar la lógica de la ruta y devolver el archivo HTML correspondiente
});

module.exports = app;



/*
//VERSION JAVA
//CALCULAR RUTA -> recibe los datos necesarios para calcular la ruta
app.post('/calculeRute', authenticateToken, async (req, res) => {
    const { coords, lista } = req.body;
    const id_usuario = req.user.id;

    // 1. Convertir coords y lista a los parámetros esperados por el script Java
    const userCoords = JSON.stringify(coords);
    const productList = JSON.stringify(lista);

    // 2. Ubicación del archivo Java
    const scriptPath = path.join(__dirname, '../node_modules/public/voraz/alg_voraz.java');
    const command = `javac ${scriptPath} && java -cp ${path.dirname(scriptPath)} GreedyAlgorithm ${id_usuario} '${productList}' '${userCoords}'`;

    // 3. Ejecutar el algoritmo Java
    exec(command, (error, stdout, stderr) => {
        if (error) {
            console.error(`Error ejecutando el script de Java: ${error}`);
            res.status(500).json({ error: 'Error ejecutando el script de Java' });
            return;
        }
        if (stderr) {
            console.error(`stderr: ${stderr}`);
            res.status(500).json({ error: 'Error en el script de Java' });
            return;
        }

        try {
            // 4. Se reciben los datos de la ruta calculada
            const result = JSON.parse(stdout);

            // 5. Enviar los datos de respuesta al cliente
            res.json(result);
        } catch (parseError) {
            console.error("Error parsing JSON output:", parseError);
            res.status(500).json({ error: 'Error parsing JSON output' });
        }
    });
});
*/
