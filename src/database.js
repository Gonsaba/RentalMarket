const mariadb = require('mariadb');
const bcrypt = require('bcryptjs');

const pool = mariadb.createPool({
    host: 'localhost',
    user: 'admin',
    password: 'admin',
    connectionLimit: 60,
    database: 'my_db'
})

//REGISTRO
async function registerUser(user) {
    let conn;
    try {
        conn = await pool.getConnection();
        const hashedPassword = await bcrypt.hash(user.contrasena, 10);
        const result = await conn.query("INSERT INTO usuario (nombre, correo, contrasena, preferencia) VALUES (?, ?, ?, ?)", [user.nombre, user.correo, hashedPassword, 5]);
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

//ACTUALIZAR PREFERENCIA DEL USUARIO
async function updateUserPref(userId, user_pref) {
    let conn;
    try {
        conn = await pool.getConnection();

        const sql = `
            UPDATE usuario SET preferencia = ? WHERE id = ?
        `;

        // Ejecutar la consulta
        const result = await conn.query(sql, [user_pref, userId]);

        if (result.affectedRows === 0) throw new Error("No se encontró el usuario o no tiene permiso para editarlo.");

        return { userId, ...user_pref };
    } catch (err) {
        console.error("Error in updatePref:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//BUSCAR UBICACIONES POR USUARIO
async function getUserName(userId) {
    let conn;
    try {
        conn = await pool.getConnection();
        const userName = await conn.query("SELECT nombre FROM usuario WHERE id = ?", [userId]);
        return userName;
    } catch (err) {
        console.error("Error in getUserName:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//OBTENER PREFERENCIA DE USUARIO
async function getUserPref(userId) {
    let conn;
    try {
        conn = await pool.getConnection();
        const userPref = await conn.query("SELECT preferencia FROM usuario WHERE id = ?", [userId]);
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
    let conn;
    try {
        conn = await pool.getConnection();

        const coords = `${ubi.coords.lat} ${ubi.coords.lon}`;

        console.log("Coords en database: ", coords);

        const sql = `
            INSERT INTO ubicacion (nombre, usuario, direccion, coordenadas) 
            VALUES (?, ?, ?, ST_GeomFromText('POINT(${coords})'))
        `;

        // Ejecutar la consulta
        const result = await conn.query(sql, [ubi.nombre, ubi.userId, ubi.direccion]);

        const ubiId = result.insertId.toString(); // Convertir el ID a String
        return { id: ubiId, ...ubi };
    } catch (err) {
        console.error("Error in createUbi:", err);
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

        const result = await conn.query(sql, [ubi.nombre, ubi.direccion, id, ubi.userId]);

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
async function deleteUbi(id, userId) {
    let conn;
    try {
        conn = await pool.getConnection();
        const result = await conn.query("DELETE FROM ubicacion WHERE id = ? AND usuario = ?", [id, userId]);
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
        
        const result1 = await conn.query("INSERT INTO lista (nombre, total, usuario) VALUES (?, ?, ?)", [list.nombreLista, list.totalLista, list.userId]);
        const listId = result1.insertId.toString(); // Convertir el ID a String
        const result2 = await createListProduct(list.productos, result1.insertId);
        
        return { id: listId, ...list };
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
            [list.nombre, productos.length, id, list.userId]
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

            if(producto.id == ''){ //PRODUCTO NUEVO EN LA LISTA
                const productoResult = await conn.query(
                    "INSERT INTO lista_producto (lista, producto, unidades) VALUES (?, ?, ?)",
                    [id, pID, producto.unidades]
                );

                if (productoResult.affectedRows === 0) {
                    console.log('database.js -> Error en editList() al introducir nuevo producto con id: ', pID);
                }

            }else{ //PRODUCTO YA EXISTE EN LA LISTA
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
async function deleteProductsExcept(listId, ids_productos) {
    let conn;
    try {
        conn = await pool.getConnection();

        // Convertir array de IDs a una cadena separada por comas para usar en la consulta SQL
        const idsString = ids_productos.map(id => conn.escape(id)).join(',');

        const query = `
            DELETE FROM lista_producto
            WHERE lista = ? AND producto NOT IN (${idsString})
        `;

        const result = await conn.query(query, [listId]);

        return result;
    } catch (err) {
        console.error("Error en deleteProductsExcept:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//ELIMINAR LISTA
async function deleteList(id, userId) {
    let conn;
    try {
        conn = await pool.getConnection();
        const result = await conn.query("DELETE FROM lista WHERE id = ? AND usuario = ?", [id, userId]);
        return result;
    } catch (err) {
        console.error("Error in deleteList:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

// ELIMINAR PRODUCTO DE LA LISTA
async function deleteProduct(listId, productId, userId) {
    let conn;
    try {
        conn = await pool.getConnection();

        const result = await conn.query(
            "DELETE FROM lista_producto WHERE lista = ? AND producto = ?",
            [listId, productId]
        );

        return result;
    } catch (err) {
        console.error("Error en deleteProduct:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}


//CREAR LISTA_PRODUCTO
async function createListProduct(productos, listID) {
    let conn;   
    try {
        conn = await pool.getConnection();
        var insertedId;
        //Itera sobre productos de la lista insertando en lista_producto -> sacar ids de productos de la lista
        //productos.array.forEach(async element => {
        for (const element of productos) {
            console.log("Nombre del producto: ", element.name);
            const productObj = await conn.query("SELECT id FROM producto WHERE nombre = ?", [element.name]);
            const pID = productObj[0].id;
            console.log("ID del producto: ", pID);
            
            var result = await conn.query("INSERT INTO lista_producto (lista, producto, unidades) VALUES (?, ?, ?)", [listID, pID, element.units]);
            const insertedId = result.insertId.toString(); // Convertir el ID a String
        }
        
        return { id: insertedId, ...productos }; //devuelve el último id insertado?
    } catch (err) {
        console.error("Error in createList:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//BUSCAR PRODUCTOS POR NOMBRE
async function searchProductsByName(term) {
    let conn;
    try {
        conn = await pool.getConnection();
        const rows = await conn.query("SELECT nombre FROM producto WHERE nombre LIKE ? LIMIT 10", [`%${term}%`]);
        return rows;
    } catch (err) {
        console.error("Error in searchProductsByName:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//BUSCAR UBICACIONES POR USUARIO
async function getUbicaciones(userId) {
    let conn;
    try {
        conn = await pool.getConnection();
        const rows = await conn.query("SELECT id, nombre, direccion FROM ubicacion WHERE usuario = ?", [userId]);
        return rows;
    } catch (err) {
        console.error("Error in getUbicaciones:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//BUSCAR LISTAS POR USUARIO
async function getListas(userId) {
    let conn;
    try {
        conn = await pool.getConnection();
        const rows = await conn.query("SELECT id, nombre, total FROM lista WHERE usuario = ?", [userId]);
        return rows;
    } catch (err) {
        console.error("Error in getListas:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

//BUSCAR PRODUCTOS POR LISTA
async function getProductos(listaId, userId) {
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
        const productos = await conn.query(query, [listaId, userId]);

        return productos;
    } catch (err) {
        console.error("Error in getProductos:", err);
        throw err;
    } finally {
        if (conn) conn.end();
    }
}

// BUSCAR PRODUCTOS POR LISTA Y SU DISPONIBILIDAD EN SUPERMERCADOS
async function getDisponibilidadProductos(listaId, userId) {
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
        const rows = await conn.query(query, [listaId, userId]);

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
                    supermercados: {}
                };
            }

            productosDisponibilidad[productoId].supermercados[supermercadoId] = {
                precio: row.precio
            };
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
    registerUser,
    getUserName,
    authenticateUser,
    updateUserPref,
    getUserPref,
    createUbi,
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