const mariadb = require('mariadb');
const bcrypt = require('bcryptjs');

const pool = mariadb.createPool({
    host: 'localhost',
    user: 'admin',
    password: 'admin',
    connectionLimit: 60,
    database: 'my_db'
})

// Buscar usuario por Google ID
async function findUserByGoogleId(googleId) {
    let conn;
    try {
        conn = await pool.getConnection();
        const rows = await conn.query("SELECT * FROM usuario WHERE google_id = ?", [googleId]);
        return rows.length > 0 ? rows[0] : null;
    } catch (err) {
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

// Crear usuario con Google ID
async function createUserWithGoogle(profile) {
    let conn;
    try {
        conn = await pool.getConnection();
        const result = await conn.query(
            "INSERT INTO usuario (nombre, google_id, preferencia, rol, activo) VALUES (?, ?, ?, ?, ?)",
            [profile.displayName, profile.id, 5, "regular", 1]
        );
        return { id: result.insertId, nombre: profile.displayName, google_id: profile.id };
    } catch (err) {
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//REGISTRO
async function registerUser(user) {
    let conn;
    try {
        conn = await pool.getConnection();
        const hashedPassword = await bcrypt.hash(user.contrasena, 10);
        const result = await conn.query("INSERT INTO usuario (nombre, correo, contrasena, preferencia, rol, activo) VALUES (?, ?, ?, ?, ?, ?)", [user.nombre, user.correo, hashedPassword, 5, "regular", 1]);
        const insertedId = result.insertId.toString(); // Convertir el ID a String
        return { id: insertedId, ...user };
    } catch (err) {
        console.error("Error in registerUser:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//LOGIN
async function authenticateUser(correo, contrasena) {
    let conn;
    try {
        conn = await pool.getConnection();
        const rows = await conn.query("SELECT * FROM usuario WHERE correo = ?", [correo]);
        if (rows.length === 0) return null;
        const user = rows[0];
        const isMatch = await bcrypt.compare(contrasena, user.contrasena);
        if (!isMatch) return null;
        return user;
    } catch (err) {
        console.error("Error in authenticateUser:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

// BUSCA USUARIO POR CORREO
async function findUserByEmail(correo) {
    try {
        conn = await pool.getConnection();
        const result = await conn.query('SELECT * FROM usuario WHERE correo = ?', [correo]);
       return result[0]; 
    } catch (err) {
        console.error("Error in findUserByEmail:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

// BUSCA USUARIO POR TOKEN DE RESTABLECIMIENTO
async function findUserByResetToken(token) {
    console.log("dentro de findUserByResetToken()");
    let conn;
    try {
        conn = await pool.getConnection();
        const result = await conn.query( 'SELECT * FROM usuario WHERE reset_token = ? AND reset_token_expira > NOW()',[token] );
        console.log("Usuario encontrado1: ", result[0]);
        return result[0];
    } catch (err) {
        console.error("Error in findUserByResetToken:", err);
        throw err;
    } finally {
        if (conn) conn.end(); // Asegúrate de cerrar la conexión
    }
}

// GUARDA TOKEN DE AUTENTICACIÓN Y EXPIRACIÓN
async function savePasswordResetToken(userId, token, expires) {
    try {
        conn = await pool.getConnection();
        const result = await conn.query('UPDATE usuario SET reset_token = ?, reset_token_expira = ? WHERE id = ?', [token, expires, userId]);
        if (result.affectedRows === 0) throw new Error("No se encontró el usuario o no tiene permiso para editarlo.");
        return result[0]; 
    } catch (err) {
        console.error("Error in savePasswordResetToken:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

// LIMPIA EL RESET TOKEN
async function clearResetToken(userId) {
    conn = await pool.getConnection();
    const sql = ` UPDATE usuario SET reset_token = NULL, reset_token_expira = NULL WHERE id = ?`;
    await conn.query(sql, [userId]);
}

//ACTUALIZAR PREFERENCIA DEL USUARIO
async function updateUserPref(userID, user_pref, max_radio) {
    let conn;
    try {
        conn = await pool.getConnection();
        const sql = `UPDATE usuario SET preferencia = ?, radio = ? WHERE id = ?`;
        const result = await conn.query(sql, [user_pref, max_radio, userID]);
        if (result.affectedRows === 0) throw new Error("No se encontró el usuario o no tiene permiso para editarlo.");
        return { userID, ...user_pref };
    } catch (err) {
        console.error("Error in updatePref:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//RECUPERAR TODOS LOS USUARIOS
async function getAllUsers() {
    let conn;
    try {
        conn = await pool.getConnection();
        const users = await conn.query("SELECT * FROM usuario");
        return users;
    } catch (err) {
        console.error("Error in getAllUsers:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//RECUPERAR TODOS LOS PRODUCTOS
async function getAllProducts() {
    let conn;
    try {
        conn = await pool.getConnection();
        const productos = await conn.query("SELECT * FROM producto");
        return productos;
    } catch (err) {
        console.error("Error in getAllProducts:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//RECUPERAR UN PRODUCTO
async function getProduct(productId) {
    let conn;
    try {
        conn = await pool.getConnection();
        const producto = await conn.query("SELECT * FROM producto WHERE id = ?", [productId]);
        return producto;
    } catch (err) {
        console.error("Error in getProduct:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//RECUPERAR UN USUARIO
async function getUser(userID) {
    let conn;
    try {
        conn = await pool.getConnection();
        const usuario = await conn.query("SELECT * FROM usuario WHERE id = ?", [userID]);
        return usuario;
    } catch (err) {
        console.error("Error in getUser:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//BUSCAR UBICACIONES POR USUARIO
async function getUserName(userID) {
    let conn;
    try {
        conn = await pool.getConnection();
        const userName = await conn.query("SELECT nombre FROM usuario WHERE id = ?", [userID]);
        return userName;
    } catch (err) {
        console.error("Error in getUserName:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//OBTENER PREFERENCIA DE USUARIO
async function getUserPref(userID) {
    let conn;
    try {
        conn = await pool.getConnection();
        const userPref = await conn.query("SELECT preferencia, radio FROM usuario WHERE id = ?", [userID]);
        return userPref;
    } catch (err) {
        console.error("Error in getUserPref:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//CREAR UBICACION
async function createUbi(ubi) {
    console.log("database.js");
    let conn;
    try {
        conn = await pool.getConnection();

        const coords = `${ubi.coords.lat} ${ubi.coords.lon}`;

        const sql = `
            INSERT INTO ubicacion (nombre, usuario, direccion, coordenadas) 
            VALUES (?, ?, ?, ST_GeomFromText('POINT(${coords})'))
        `;

        // Ejecutar la consulta
        const result = await conn.query(sql, [ubi.nombre, ubi.userID, ubi.direccion]);

        const ubiId = result.insertId.toString(); // Convertir el ID a String
        return { id: ubiId, ...ubi };
    } catch (err) {
        console.error("Error in createUbi:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//EDITAR USER
async function editUser(id, userData) {
    let conn;
    try {
        conn = await pool.getConnection();

        const result = await conn.query(
            "UPDATE usuario SET nombre = ?, correo = ?, preferencia = ?, rol = ?, activo = ? WHERE id = ?",
            [userData.nombre, userData.correo, userData.preferencia, userData.rol, userData.activo === 'on' ? 1 : 0, id]
        );

        if (result.affectedRows === 0) throw new Error("No se encontro el usuario o no tiene permiso para editarlo.");

        return { id, ...userData };
    } catch (err) {
        console.error("Error in editUser:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

async function editUserPassword(id, newPassword) {
    let conn;
    try {
        conn = await pool.getConnection();
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        console.log("Editando contraseña en database.js: ", hashedPassword);

        const result = await conn.query(
            "UPDATE usuario SET contrasena = ? WHERE id = ?",
            [hashedPassword, id]
        );

        if (result.affectedRows === 0) throw new Error("No se encontro el usuario o no tiene permiso para editarlo.");
        console.log("Editada contraseña en database.js: ", result.affectedRows);
        return true;
    } catch (err) {
        console.error("Error in editUserPassword:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}


//EDITAR PRODUCTO
async function editProduct(id, product) {
    let conn;
    try {
        conn = await pool.getConnection();

        const sql = `
            UPDATE producto
            SET nombre = ?, marca = ?, cantidad = ?, unidad_medida = ?, detalles = ?, activo = ?
            WHERE id = ?`;

        const result = await conn.query(sql, [product.nombre, product.marca, product.cantidad, product.unidad_medida, product.detalles, product.activo === 'on' ? 1 : 0, product.id]);

        if (result.affectedRows === 0) throw new Error("No se encontró la producto o no tiene permiso para editarlo.");

        return { id, ...product };
    } catch (err) {
        console.error("Error in editProduct:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//EDITAR UBICACIÓN
async function editUbi(id, ubi) {
    let conn;
    try {
        conn = await pool.getConnection();
        const coords = `${ubi.coords.lat} ${ubi.coords.lon}`;

        const sql = `
            UPDATE ubicacion
            SET nombre = ?, direccion = ?, coordenadas = ST_GeomFromText('POINT(${coords})')
            WHERE id = ? AND usuario = ?`;

        const result = await conn.query(sql, [ubi.nombre, ubi.direccion, id, ubi.userID]);

        if (result.affectedRows === 0) throw new Error("No se encontró la ubicación o no tiene permiso para editarla.");

        return { id, ...ubi };
    } catch (err) {
        console.error("Error in editUbi:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//ELIMINAR UBICACIÓN
async function deleteUbi(locID, userID) {
    let conn;
    try {
        conn = await pool.getConnection();
        const result = await conn.query("DELETE FROM ubicacion WHERE id = ? AND usuario = ?", [locID, userID]);
        return result;
    } catch (err) {
        console.error("Error in deleteUbi:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//CREAR LISTA
async function createList(list) {
    let conn;
    try {
        conn = await pool.getConnection();

        const result1 = await conn.query("INSERT INTO lista (nombre, total, usuario) VALUES (?, ?, ?)", [list.nombreLista, list.totalLista, list.userID]);
        const listID = result1.insertId.toString(); // Convertir el ID a String
        const result2 = await createListProduct(list.productos, listID);

        return {
            id: listID,
            nombreLista: list.nombreLista,
            totalLista: list.totalLista,
            insertedProducts: result2.insertedProducts // Include the inserted IDs from the products
        };
    } catch (err) {
        console.error("Error in createList:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//CREAR LISTA_PRODUCTO
async function createListProduct(productos, listID) {
    let conn;
    const insertedProducts = [];
    try {
        conn = await pool.getConnection();
        //Itera sobre productos de la lista insertando en lista_producto -> sacar ids de productos de la lista
        for (const element of productos) {
            console.log("Nombre del producto: ", element.name);
            const productObj = await conn.query("SELECT id, nombre, marca FROM producto WHERE nombre = ?", [element.name]);

            if (productObj.length === 0) {
                console.error(`Producto no encontrado: ${element.name}`);
                continue; // Skip if product not found
            }

            const pID = productObj[0].id;
            const productName = productObj[0].nombre;
            const productBrand = productObj[0].marca;

            var result = await conn.query("INSERT INTO lista_producto (lista, producto, unidades) VALUES (?, ?, ?)", [listID, pID, element.units]);
            insertedProducts.push({
                id: result.insertId.toString(), // ID of the inserted product in lista_producto
                name: productName,
                brand: productBrand,
                units: element.units
            });
        }
        return { insertedProducts }; //devuelve los productos insertados
    } catch (err) {
        console.error("Error in createList:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//EDITAR LISTA
async function editList(id, list, productos) {
    let conn;
    try {
        conn = await pool.getConnection();
        const result = await conn.query(
            "UPDATE lista SET nombre = ?, total = ? WHERE id = ? AND usuario = ?",
            [list.nombre, productos.length, id, list.userID]
        );

        if (result.affectedRows === 0) throw new Error("No se encontró la lista o no tiene permiso para editarla.");

        const ids_productos = [];
        // Actualizar productos de la lista
        for (const producto of productos) {
            const productObj = await conn.query(
                "SELECT id FROM producto WHERE nombre = ?",
                [producto.nombre]
            );

            if (productObj.affectedRows === 0) {
                console.log('database.js -> No se enontró el producto con nombre: ', producto.nombre);
            }

            const pID = productObj[0].id;
            ids_productos.push(pID);

            console.log('Nuevo ID producto: ', pID);
            console.log('Nuevas unidades: ', producto.unidades);
            console.log('Lista a editar: ', id);
            console.log('ID producto a editar: ', producto.id);

            if (producto.id == '') { //PRODUCTO NUEVO EN LA LISTA
                const productoResult = await conn.query(
                    "INSERT INTO lista_producto (lista, producto, unidades) VALUES (?, ?, ?)",
                    [id, pID, producto.unidades]
                );

                if (productoResult.affectedRows === 0) {
                    console.log('database.js -> Error en editList() al introducir nuevo producto con id: ', pID);
                }

            } else { //PRODUCTO YA EXISTE EN LA LISTA
                const productoResult = await conn.query(
                    "UPDATE lista_producto SET producto = ?, unidades = ? WHERE lista = ? AND producto = ?",
                    [pID, producto.unidades, id, producto.id]
                );

                if (productoResult.affectedRows === 0) {
                    console.log('database.js -> Error en editList() al actualizar producto con id: ', pID);
                }
            }
        }
        //Elimna de la lista todos los productos que no estaban en la nueva versión de la misma
        deleteProductsExcept(id, ids_productos);

        return { id, ...list };
    } catch (err) {
        console.error("Error in editList:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//ELIMINA PRODUCTOS DE LA LISTA TRAS EDICION
async function deleteProductsExcept(listID, ids_productos) {
    let conn;
    try {
        conn = await pool.getConnection();

        // Convertir array de IDs a una cadena separada por comas para usar en la consulta SQL
        const idsString = ids_productos.map(id => conn.escape(id)).join(',');

        const query = `
            DELETE FROM lista_producto
            WHERE lista = ? AND producto NOT IN (${idsString})
        `;

        const result = await conn.query(query, [listID]);

        return result;
    } catch (err) {
        console.error("Error en deleteProductsExcept:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//ELIMINAR LISTA
async function deleteList(id, userID) {
    let conn;
    try {
        conn = await pool.getConnection();
        const result = await conn.query("DELETE FROM lista WHERE id = ? AND usuario = ?", [id, userID]);
        return result;
    } catch (err) {
        console.error("Error in deleteList:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

// ELIMINAR PRODUCTO DE LA LISTA
async function deleteProduct(listID, productId, userID) {
    let conn;
    try {
        conn = await pool.getConnection();

        const result = await conn.query(
            "DELETE FROM lista_producto WHERE lista = ? AND producto = ?",
            [listID, productId]
        );

        return result;
    } catch (err) {
        console.error("Error en deleteProduct:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//BUSCAR PRODUCTOS ACTIVOS POR NOMBRE
async function searchProductsByName(term) {
    let conn;
    try {
        conn = await pool.getConnection();
        const rows = await conn.query("SELECT nombre FROM producto WHERE activo = 1 AND nombre LIKE ? LIMIT 10", [`%${term}%`]);
        return rows;
    } catch (err) {
        console.error("Error in searchProductsByName:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//BUSCAR DIRECCIONES POR NOMBRE
/*async function searchLocationsByName(term) {
    let conn;
    try {
        conn = await pool.getConnection();
        const rows = await conn.query("SELECT nombre FROM producto WHERE nombre LIKE ? LIMIT 10", [`%${term}%`]);
        return rows;
    } catch (err) {
        console.error("Error in searchLocationsByName:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}*/

//BUSCAR UBICACIONES POR USUARIO
async function getUbicaciones(userID) {
    let conn;
    try {
        conn = await pool.getConnection();
        const rows = await conn.query("SELECT id, nombre, direccion, coordenadas FROM ubicacion WHERE usuario = ?", [userID]);
        return rows;
    } catch (err) {
        console.error("Error in getUbicaciones:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//BUSCAR LISTAS POR USUARIO
async function getListas(userID) {
    let conn;
    try {
        conn = await pool.getConnection();
        const rows = await conn.query("SELECT id, nombre, total FROM lista WHERE usuario = ?", [userID]);
        return rows;
    } catch (err) {
        console.error("Error in getListas:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//BUSCAR PRODUCTOS POR LISTA
async function getProductos(listaId, userID) {
    let conn;
    try {
        conn = await pool.getConnection();
        const query = `
            SELECT p.id, p.nombre, p.marca, p.cantidad, p.unidad_medida, p.detalles, lp.unidades 
            FROM producto p
            JOIN lista_producto lp ON p.id = lp.producto
            JOIN lista l ON l.id = lp.lista
            WHERE l.id = ? AND l.usuario = ?
        `;
        const productos = await conn.query(query, [listaId, userID]);

        return productos;
    } catch (err) {
        console.error("Error in getProductos:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

// BUSCAR PRODUCTOS POR LISTA Y SU DISPONIBILIDAD EN SUPERMERCADOS
async function getDisponibilidadProductos(listaId, userID) {
    let conn;
    try {
        conn = await pool.getConnection();
        const query = `
            SELECT 
                p.id AS producto_id, 
                p.nombre, 
                p.marca, 
                p.cantidad, 
                p.unidad_medida, 
                lp.unidades, 
                ps.supermercado, 
                ps.precio,
                s.nombre AS supermercado_nombre,
                s.nombre_overpass AS supermercado_nombre_overpass,
                ST_AsWKT(s.coordenadas) as coordenadas
            FROM 
                producto p
            JOIN 
                lista_producto lp ON p.id = lp.producto
            JOIN 
                lista l ON l.id = lp.lista
            JOIN 
                producto_supermercado ps ON p.id = ps.producto
            JOIN 
                supermercado s ON ps.supermercado = s.id
            WHERE 
                l.id = ? AND l.usuario = ?
        `;
        const rows = await conn.query(query, [listaId, userID]);

        // Estructurar los datos en el formato solicitado
        const productosDisponibilidad = {};

        rows.forEach(row => {
            const productoId = row.producto_id;
            const supermercadoId = row.supermercado;

            if (!productosDisponibilidad[productoId]) {
                productosDisponibilidad[productoId] = {
                    nombre: row.nombre,
                    marca: row.marca,
                    cantidad: row.cantidad,
                    unidad_medida: row.unidad_medida,
                    unidades: row.unidades,
                    supermercados: {},
                    supermercados_over: {}
                };
            }

            productosDisponibilidad[productoId].supermercados[supermercadoId] = {
                precio: row.precio
            };

            productosDisponibilidad[productoId].supermercados_over[supermercadoId] = {
                nombre_overpass: row.supermercado_nombre_overpass,
            }
        });

        return productosDisponibilidad;
    } catch (err) {
        console.error("Error in getDisponibilidadProductos:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//cerrar todas las conexiones
async function close() {
    try {
        await pool.end();
        console.log("Conexión a la base de datos cerrada.");
    } catch (err) {
        console.error("Error al cerrar la conexión a la base de datos:", err);
        throw err;
    }
}

module.exports = {
    findUserByGoogleId,
    createUserWithGoogle,
    registerUser,
    getUserName,
    authenticateUser,
    findUserByEmail,
    findUserByResetToken,
    savePasswordResetToken,
    clearResetToken,
    updateUserPref,
    getAllUsers,
    getAllProducts,
    getProduct,
    getUser,
    getUserPref,
    editUser,
    editUserPassword,
    createUbi,
    editProduct,
    editUbi,
    deleteUbi,
    createList,
    editList,
    deleteList,
    deleteProduct,
    searchProductsByName,
    getUbicaciones,
    getListas,
    getProductos,
    getDisponibilidadProductos,
    close
};