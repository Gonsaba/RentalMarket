// test/app.test.js
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app'); // Importa tu app de Express
const database = require('../src/database'); // Importa tu app de Express

let token; // Variable para almacenar el token
let createdLocationId;
let createdListId;

// Generar un token antes de las pruebas
beforeAll(() => {
    token = jwt.sign({ id: 1, correo: 'test@example.com' }, process.env.SECRET_KEY, { expiresIn: '120m' });
});

describe('Pruebas para los endpoints de autenticación y usuarios', () => {

    // Prueba para el registro de un usuario
    test('POST /register - debería registrar un nuevo usuario', async () => {
        const res = await request(app)
            .post('/register')
            .send({
                nombre: 'Test User',
                correo: 'testuser@example.com',
                contrasena: 'password123'
            });

        expect(res.statusCode).toBe(201);
        expect(res.body).toHaveProperty('id'); // Asegura que devuelva un ID de usuario
    });

    // Prueba para el login de un usuario
    test('POST /login - debería autenticar un usuario y devolver un token', async () => {
        const res = await request(app)
            .post('/login')
            .send({
                correo: 'testuser@example.com',
                contrasena: 'password123'
            });

        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty('token'); // Asegura que se devuelva un token
    });

    // Prueba para obtener el nombre de usuario autenticado
    test('GET /getUserName - debería obtener el nombre del usuario autenticado', async () => {
        const res = await request(app)
            .get('/getUserName')
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body[0]).toHaveProperty('nombre'); // Asegura que se devuelva el nombre del usuario
    });

    // Prueba para obtener el nombre de usuario autenticado
    test('GET /getUserPref - debería obtener la preferencia del usuario autenticado', async () => {
        const res = await request(app)
            .get('/getUserPref')
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        //expect(res.body[0]).toHaveProperty('userPref'); // Asegura que se devuelva la preferencia del usuario
    });

    // Prueba para actualizar la preferencia del usuario
    test('PUT /updateUserPref - debería actualizar la preferencia del usuario', async () => {
        const res = await request(app)
            .put('/updateUserPref')
            .set('Authorization', `Bearer ${token}`)
            .send({
                user_pref: 1
            });

        expect(res.statusCode).toBe(201);
    });
});

describe('Pruebas para los endpoints de ubicaciones', () => {

    // Prueba para crear una nueva ubicación
    test('POST /createUbi - debería crear una nueva ubicación', async () => {
        const res = await request(app)
            .post('/createUbi')
            .set('Authorization', `Bearer ${token}`)
            .send({
                nombre: 'Casa',
                coords: { lat: 40.7128, lon: -74.0060 },
                direccion: 'New York, NY'
            });

        expect(res.statusCode).toBe(201);
        expect(res.body).toHaveProperty('id'); // Asegura que se devuelva un ID de ubicación

        // Guardar el ID de la ubicación creada
        createdLocationId = res.body.id;
    });

    // Prueba para obtener ubicaciones del usuario autenticado
    test('GET /ubicaciones - debería obtener las ubicaciones del usuario', async () => {
        const res = await request(app)
            .get('/ubicaciones')
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body).toBeInstanceOf(Array); // Asegura que se devuelva un array de ubicaciones
    });

    // Prueba para editar una ubicación
    test('PUT /editUbi/:id - debería editar una ubicación', async () => {
        const res = await request(app)
            .put(`/editUbi/${createdLocationId}`)
            .set('Authorization', `Bearer ${token}`)
            .send({
                nombre: 'Casa',
                coords: { lat: 34.0522, lon: -118.2433 },
                direccion: 'Los Angeles, LA'
            });

        expect(res.statusCode).toBe(200);
        //expect(res.body).toHaveProperty('message', 'Ubicación editada con éxito.');
    });

    // Prueba para eliminar una ubicación
    test('DELETE /deleteUbi/:id - debería eliminar una ubicación', async () => {
        const res = await request(app)
            .delete(`/deleteUbi/${createdLocationId}`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty('message', 'Ubicación eliminada con éxito.');
    });
});

describe('Pruebas para los endpoints de listas', () => {

    // Prueba para crear una nueva lista
    test('POST /createList - debería crear una nueva lista', async () => {
        const res = await request(app)
            .post('/createList')
            .set('Authorization', `Bearer ${token}`)
            .send({
                nombreLista: 'Lista Prueba',
                totalLista: 10,
                productos: [
                    { name: 'Salsa Ligeresa  envase 500 ml.', units: 2 },
                    { name: 'Salsa Kimchi Tiger Khan 200 ml.', units: 5 }
                ]
            });

        expect(res.statusCode).toBe(201);
        expect(res.body).toHaveProperty('id'); // Asegura que se devuelva un ID de lista

        // Guardar el ID de la lista creada
        createdListId = res.body.id;
    });

    // Prueba para editar una lista
    test('PUT /editList/:id - debería editar una lista', async () => {
        const productos = [
            {
                id: 1,
                nombre: 'Salsa Ligeresa  envase 500 ml.',
                unidades: 5
            },
            {
                id: 4,
                nombre: 'Salsa Kimchi Tiger Khan 200 ml.',
                unidades: 3
            }
        ];

        console.log(productos);

        const res = await request(app)
            .put(`/editList/${createdListId}`)
            .set('Authorization', `Bearer ${token}`)
            .send({
                nombre: 'Lista Prueba',
                productos: productos
            });

        expect(res.statusCode).toBe(200);
        //expect(res.body).toHaveProperty('message', 'Ubicación editada con éxito.');
    });

    // Prueba para obtener listas del usuario autenticado
    test('GET /listas - debería obtener las listas del usuario', async () => {
        const res = await request(app)
            .get('/listas')
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body).toBeInstanceOf(Array); // Asegura que se devuelva un array de listas
    });

    // Prueba para obtener productos en una lista
    test('GET /listas/:id/productos - debería obtener los productos en una lista', async () => {
        const res = await request(app)
            .get(`/listas/${createdListId}/productos`)
            //.get(`/getProductos/${createdListId}`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body).toBeInstanceOf(Array); // Asegura que se devuelva un array de productos
    });

    // Prueba para eliminar una lista
    test('DELETE /deleteList/:id - debería eliminar una lista', async () => {
        const res = await request(app)
            .delete(`/deleteList/${createdListId}`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty('message', 'Lista eliminada con éxito.');
    });
});

describe('Pruebas para los endpoints de productos', () => {

    // Prueba para buscar productos por nombre
    test('GET /autocomplete/products - debería buscar productos por nombre', async () => {
        const res = await request(app)
            .get('/autocomplete/products')
            .query({ term: 'Aceite de oliva' });

        expect(res.statusCode).toBe(200);
        expect(res.body).toBeInstanceOf(Array); // Asegura que se devuelva un array de productos
    });

    // Prueba para obtener la disponibilidad de productos en supermercados
    test('GET /disponibilidad/listas/:id - debería obtener la disponibilidad de productos', async () => {
        const res = await request(app)
            .get(`/disponibilidad/listas/${createdListId}`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        expect(res.body).toBeInstanceOf(Object); // Asegura que se devuelva un objeto de disponibilidad de productos
    });

    // Prueba para eliminar un producto de una lista
    test('DELETE /deleteProduct/:listId/:productId - debería eliminar un producto de una lista', async () => {
        const res = await request(app)
            .delete(`/deleteProduct/27/137`)
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toBe(200);
        //expect(res.body).toHaveProperty('message', 'Producto eliminado con éxito.');
    });
});

describe('Prueba para el endpoint de cálculo de ruta', () => {
    // Prueba para el calculo de ruta
    test('POST /calculeRute - debería calcular la ruta', async () => {
        const User_Pref = [{ preferencia: 5 }];

        const User_Coords = {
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

        const res = await request(app)
            .post('/calculeRute')
            .set('Authorization', `Bearer ${token}`)
            .send({
                user_coords: User_Coords,
                lista: Conjunto_Entrada_Prods,
                user_pref: User_Pref
            });

        expect(res.statusCode).toBe(200);

        // Guardar el ID de la lista creada
        createdListId = res.body.id;
    }, 300000);
});

afterAll(async () => {
    // Cierra la conexión a la base de datos si es necesario
    await database.close();
});