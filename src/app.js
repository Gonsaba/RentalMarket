const express = require('express');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const path = require('path');
const database = require('./database');
const axios = require('axios');
const geolib = require('geolib');
const { exec } = require('child_process');
const cookie = require('cookie');
const nodemailer = require('nodemailer');
const { google } = require('googleapis');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const passport = require('passport');
const session = require('express-session');
require('dotenv').config();

//Configuración de credenciales de Google OAuth2.0
//const CLIENT_ID = '400365977793-epdkrqvc1b0r5tcaevfm406c5sbjrhng.apps.googleusercontent.com';
//const CLIENT_SECRET = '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';
//const REDIRECT_URI = 'https://developers.google.com/oauthplayground';
//const REFRESH_TOKEN = '1//04AmTY7umL58LCgYIARAAGAQSNwF-L9Ir6Xa2yk295B8NpI4ugaK4dbVrzmXTOMCbEf5YUJ0CTLDZ_aPu6zUJ0SqhbKWEijuqgpQ';//'1//04-hKAYbMlaGKCgYIARAAGAQSNwF-L9IrZcR7nC118mqSBUDBtRmwOiXNTrJ4fKVH94lgIxXeYX9Wo5YbMWgMT2StwpeFwkQu_DQ';

//Confuguración de Logger
const { createLogger, transports, format, log } = require("winston");
const logger = createLogger({
    format: format.combine(format.timestamp(), format.json()),
    transports: [new transports.File({ filename: "file.log" })],
});

//Configuración de Express
const app = express();
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());

//Configuración de sesión
app.use(session({
    secret: 'keyboard cat',
    resave: false,
    saveUninitialized: true,
}));

//Inicializar passport
app.use(passport.initialize());
app.use(passport.session());

//Clave para JWT
const SECRET_KEY = process.env.SECRET_KEY;

//CONFIGURACIÓN DE AUTENTICACIÓN GOOGLE
passport.use(new GoogleStrategy({
    clientID: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    callbackURL: "http://localhost:3000/auth/google/home"
},
    async function (accessToken, refreshToken, profile, cb) {
        console.log("Profile: ", profile);
        try {
            let user = await database.findUserByGoogleId(profile.id);
            if (!user) {
                user = await database.createUserWithGoogle(profile);
            }
            return cb(null, user);
        } catch (err) {
            return cb(err, null);
        }
    }
));

//SERIALIZA DATOS DE USUARIO
passport.serializeUser((user, done) => {
    done(null, user.id);
});

//DESERIALIZA DATOS DE USUARIO
passport.deserializeUser(async (id, done) => {
    // Implementa una función para buscar usuario por ID en MariaDB
    let conn;
    try {
        const rows = await database.getUser(id);
        if (rows.length > 0) {
            done(null, rows[0]);
        } else {
            done(null, false);
        }
    } catch (err) {
        done(err, null);
    } finally {
        if (conn) conn.end();
    }
});

//AUTENTICACIÓN DE USUARIO MEDIANTE TOKEN
function authenticateToken(req, res, next) {
    let token;

    // 1. Buscar en el header Authorization
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
    }

    // 2. Si no está, buscar en la cookie
    if (!token && req.headers.cookie) {
        const cookies = req.headers.cookie.split(';').map(c => c.trim());
        for (const cookieStr of cookies) {
            if (cookieStr.startsWith('token=')) {
                token = cookieStr.replace('token=', '');
                break;
            }
        }
    }

    if (!token) return res.redirect('/login');

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) {
            console.log('Token verification failed:', err.message);
            return res.redirect('/login');
        }
        req.user = user;
        next();
    });
}

//MIDDLEWARE PARA VERIFICACIÓN DE ADMINS
function requireAdmin(req, res, next) {
    if (!req.user || req.user.rol !== 'admin') {
        // Option 1: Redirect to home or login
        return res.redirect('/home');
        // Option 2: Send a 403 Forbidden
        // return res.status(403).send('Access denied. Admins only.');
    }
    next();
}

//LOGIN CON GOOGLE (ELEGIR CUENTA DE GOOGLE PARA INICIAR SESIÓN)
app.get('/auth/google', passport.authenticate('google', { scope: ['profile'] }));

//CALLBACK DE LOGIN CON GOOGLE
app.route('/auth/google/home').get(passport.authenticate('google', { failureRedirect: '/login' }),
    function (req, res) {
        //Creación de token JWT
        const token = jwt.sign({ id: req.user.id, correo: req.user.correo, rol: req.user.rol }, SECRET_KEY, { expiresIn: '200m' });

        // Establecer el token en una cookie
        res.setHeader('Set-Cookie', cookie.serialize('token', token, {
            httpOnly: false,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 200 * 60,
            path: '/'
        }));

        if (req.user.rol === 'admin') {
            res.redirect('/admin'); // Redirigir a admin.html
        } else if (req.user.rol === 'regular') {
            res.redirect('/home'); // Redirigir a home.html
        } else {
            console.warn('Rol de usuario desconocido:', req.user.rol);
        }
    }
);

//REGISTRO CON GOOGLE
app.get('/auth/google/callback', passport.authenticate('google', { failureRedirect: '/login' }),
    function (req, res) {
        //Creación de token JWT
        const token = jwt.sign({ id: req.user.id, correo: req.user.correo, rol: req.user.rol }, SECRET_KEY, { expiresIn: '200m' });

        // Establecer el token en una cookie
        res.setHeader('Set-Cookie', cookie.serialize('token', token, {
            httpOnly: false,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 200 * 60,
            path: '/'
        }));

        if (req.user.rol === 'admin') {
            res.redirect('/admin'); // Redirigir a admin.html
        } else if (req.user.rol === 'regular') {
            res.redirect('/home'); // Redirigir a home.html
        } else {
            console.warn('Rol de usuario desconocido:', req.user.rol);
        }
        
    }
);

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

//RECUPERAR TODOS LOS USERS
app.get('/users', authenticateToken, async (req, res) => {
    try {
        const users = await database.getAllUsers();
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR TODOS LOS PRODUCTOS
app.get('/products', authenticateToken, async (req, res) => {
    try {
        const products = await database.getAllProducts();
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// RECUPERAR PRODUCTO
app.get('/products/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await database.getProduct(id);

        if (result.length === 0) {
            return res.status(404).json({ message: 'Product not found' });
        }
        res.status(200).json(result[0]);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// RECUPERAR USUARIO
app.get('/users/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await database.getUser(id);

        if (result.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json(result[0]);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR UBICACIONES DE USER
app.get('/getUserDetails', authenticateToken, async (req, res) => {
    try {
        const id_usuario_actual = req.user.id;
        const userName = await database.getUserName(id_usuario_actual);
        res.json({ id: id_usuario_actual, name: userName });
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
        } else if (user.activo != 1) {
            return res.status(401).json({ message: 'User is not active' });
        }

        const token = jwt.sign({ id: user.id, correo: user.correo, rol: user.rol }, SECRET_KEY, { expiresIn: '200m' });

        // Establezo token en cookie
        res.setHeader('Set-Cookie', cookie.serialize('token', token, {
            httpOnly: false,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 200 * 60,
            path: '/'
        }));

        res.json({ token, rol: user.rol });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ENVÍA EL CORREO DE RESTAURACIÓN DE CONTRASEÑA
async function sendPasswordResetEmail(correo, resetToken) {
    console.log("HOLA desde sendPasswordResetEmail");
    const oauth2Client = new google.auth.OAuth2(
        process.env.CLIENT_ID,
        process.env.CLIENT_SECRET,
        process.env.REDIRECT_URI
    );
    console.log("oauth2Client creado: ", oauth2Client);

    oauth2Client.setCredentials({
        refresh_token: process.env.REFRESH_TOKEN,
    });

    console.log("REFRESH_TOKEN: ", process.env.REFRESH_TOKEN);

    //const accessToken = process.env.ACCESS_TOKEN;
    const { token: accessToken } = await oauth2Client.getAccessToken();

    console.log("accessToken: ", accessToken);

    // Creo transporter con los datos del emisor
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            type: 'OAuth2',
            user: process.env.EMAIL,
            clientId: process.env.CLIENT_ID,
            clientSecret: process.env.CLIENT_SECRET,
            refreshToken: process.env.REFRESH_TOKEN,
            accessToken: accessToken,
        },
        tls: {
            rejectUnauthorized: false // Ignorar errores de certificado
        }
    });

    // Creo reset link con token de expiración
    const resetLink = `http://localhost:3000/reset-contrasena?token=${resetToken}`;

    // Creo mensaje de recuperación
    const mailOptions = {
        from: '"Rental Market" <rentalmarket.project@gmail.com>',
        to: correo,
        subject: 'Recuperar contraseña',
        html: `
      <p>Has solicitado la restauración de tu contraseña.</p>
      <p>Haz click en este link para crear una nueva:</p>
      <a href="${resetLink}">${resetLink}</a>
      <p>Si tú no solicitaste esto, ignora este correo, por favor.</p>
    `,
    };
    try {
        console.log("RESET TOKEN: ", resetToken);
        await transporter.sendMail(mailOptions);
        console.log('¡Link de restauración de contraseña enviado correctamente!');
    } catch (error) {
        console.error('Error sending email:', error);
    }
}

// RECUPERAR CONTRASEÑA
app.post('/recuperar-contrasena', async (req, res) => {
    try {
        const { correo } = req.body;
        console.log("Recuperar contrasena para correo: ", correo);

        const user = await database.findUserByEmail(correo);
        if (!user) {
            return res.status(404).json({ message: 'Correo no registrado' });
        }
        console.log("ID de correo registrado: ", user.id);

        // Genero un token único y temporal para la recuperación
        const crypto = require('crypto');
        const token = crypto.randomBytes(32).toString('hex');

        const now = new Date();
        console.log("Fecha ahora: ", now.toLocaleString());

        const expires = new Date(now);
        expires.setMinutes(expires.getMinutes() + 15);

        // Formatear la fecha de expiración en formato local YYYY-MM-DD HH:MM:SS
        function pad(n) { return n < 10 ? '0' + n : n; }
        const expiresFormatted =
            expires.getFullYear() + '-' +
            pad(expires.getMonth() + 1) + '-' +
            pad(expires.getDate()) + ' ' +
            pad(expires.getHours()) + ':' +
            pad(expires.getMinutes()) + ':' +
            pad(expires.getSeconds());

        console.log("Fecha expiración token: ", expiresFormatted.toLocaleString());

        // Guardo el token y su expiración en la base de datos
        await database.savePasswordResetToken(user.id, token, expiresFormatted);

        console.log("token y expiración guardados en BD");

        // Envío el correo de recuperación
        await sendPasswordResetEmail(correo, token);

        res.json({ message: 'Correo de recuperación enviado' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// RESTABLECER CONTRASEÑA
app.put('/reset-contrasena/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const { resetToken, newPassword } = req.body;

        console.log("Restablecer contraseña para el usuario ID:", userId);
        console.log("Token recibido en reset contraseña:", resetToken);

        // Verificar el token de restablecimiento
        const user = await database.findUserByResetToken(resetToken);
        if (!user || user.id !== parseInt(userId)) {
            return res.status(404).json({ message: 'Token no válido o expirado' });
        }

        console.log("usuario encontrado por token: ", user.id);

        // Actualizar la contraseña en la base de datos
        await database.editUserPassword(userId, newPassword);

        // Opcional: Limpiar el token de restablecimiento
        await database.clearResetToken(userId);

        // Enviar respuesta exitosa
        res.json({ message: 'Contraseña restablecida correctamente' });
    } catch (error) {
        console.error("Error al restablecer la contraseña:", error);
        res.status(500).json({ error: error.message });
    }
});

// OBTENER ID DE USUARIO USANDO TOKEN
app.get('/getUserIdByToken', async (req, res) => {
    console.log("Dentro de getUserIdByToken");
    const { token } = req.query;
    console.log("Token recibido: ", token);

    if (!token) {
        return res.status(400).json({ error: 'Token no encontrado ' });
    }

    try {
        console.log("Se va a llamar a database.findUserByResetToken()")
        const user = await database.findUserByResetToken(token); // Implementa esta función en tu base de datos
        if (!user) {
            return res.status(404).json({ error: 'Token no válido o expirado' });
        }
        console.log("Usuario recibido en app.js");
        res.json({ userId: user.id });
    } catch (error) {
        console.error("Error al obtener el ID del usuario:", error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// ACTUALIZAR PREFERENCIA DEL USUARIO
app.put('/updateUserPref', authenticateToken, async (req, res) => {
    try {
        const userID = req.user.id; // Obtener el ID del usuario de la sesión actual
        const { user_pref, max_radio } = req.body;

        const result = await database.updateUserPref(userID, user_pref, max_radio);
        res.status(201).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR PREFERENCIA DE USUARIO
app.get('/getUserPref', authenticateToken, async (req, res) => {
    try {
        const userID = req.user.id;
        const userPref = await database.getUserPref(userID);
        res.json(userPref);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREAR UBICACIÓN PARA EL USUARIO ACTUAL
app.post('/createUbi', authenticateToken, async (req, res) => {
    try {
        console.log("app.js");
        const userID = req.user.id; // Obtener el ID del usuario de la sesión actual
        const { nombre, coords, direccion } = req.body;
        const newUbi = { nombre, coords, userID, direccion };
        console.log("antes de database.js");
        const result = await database.createUbi(newUbi);
        res.status(201).json(result);

        /*logger.info(`Usuario con ID: ${userID} ha creado la ubicación con nombre: ${nombre}`, {
            function: 'createUbi',
            userID: userID,
        });*/
    } catch (error) {
        res.status(500).json({ error: error.message });
        /*logger.error({
            message: error.message,
            name: error.name,
            stack: error.stack,
            endpoint: '/createUbi',
            userID: userID,
        });*/
    }
});

// CREAR UBICACIÓN PARA EL USUARIO SEGÚN ID (ADMIN)
app.post('/createUbi/:userID', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { userID } = req.params
        const adminID = req.user.id;
        const { nombre, coords, direccion } = req.body;

        const newUbi = { nombre, coords, userID, direccion };
        const result = await database.createUbi(newUbi);
        res.status(201).json(result);

        logger.info(`Admin ha creado la ubicación con nombre: ${nombre} para el usuario con ID: ${userID}`, {
            endpoint: '/createUbi/:userID',
            userID: adminID,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// EDITAR USUAURIO
app.put('/editUser/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userID = req.user.id;
        const { userData } = req.body;
        const result = await database.editUser(id, userData);
        res.status(200).json(result);

        logger.info(`Usuario con ID: ${userID} ha editado los datos del usuario con ID: ${id}`, {
            endpoint: '/editUser/:id',
            userID: userID,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// EDITAR CONTRASEÑA DEL USUARIO -> ADMIN
app.put('/editUserPassword/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { newPassword } = req.body;

        console.log("Editando contraseña en app.js: ", id, newPassword);

        const result = await database.editUserPassword(id, newPassword);

        console.log("Editada contraseña en app.js: ", result);

        logger.info(`Editada la contraseña del usuario con ID: ${id}`, {
            endpoint: '/editUserPassword/:id',
            userID: id,
        });

        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// EDITAR PRODUCTO
app.put('/editProduct/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userID = req.user.id;
        const { productData } = req.body;
        const result = await database.editProduct(id, productData);

        logger.info(`Usuario con ID: ${userID} ha editado el producto con ID: ${productData.id}`, {
            endpoint: '/editProduct/:id',
            userID: userID,
        });

        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// EDITAR UBICACIÓN
app.put('/editUbi/:id', authenticateToken, async (req, res) => {
    try {
        const userID = req.user.id;
        const { id } = req.params;
        const { nombre, coords, direccion } = req.body;
        const updatedUbi = { nombre, coords, userID, direccion };
        const result = await database.editUbi(id, updatedUbi);

        res.status(200).json(result);

        logger.info(`Usuario con ID: ${userID} ha editado la ubicación con ID: ${id}`, {
            function: '/editUbi/:id',
            userID: userID,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// EDITAR UBICACIÓN PARA EL USUARIO SEGÚN ID (ADMIN)
app.put('/editUbi/:userID/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { userID, id } = req.params
        const adminID = req.user.id;
        const { nombre, coords, direccion } = req.body;
        const updatedUbi = { nombre, coords, userID, direccion };
        const result = await database.editUbi(id, updatedUbi);

        res.status(201).json(result);

        logger.info(`Admin con ID: ${adminID} ha editado la ubicación con ID: ${id} de usuario con ID: ${userID}`, {
            function: '/editUbi/:userID/:id',
            userID: userID,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ELIMINAR UBICACIÓN DEL USUARIO ACTUAL
app.delete('/deleteUbi/:id', authenticateToken, async (req, res) => {
    try {
        const userID = req.user.id;
        const { id } = req.params;
        const result = await database.deleteUbi(id, userID);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Ubicación no encontrada o no tiene permiso para eliminarla.' });
        }

        res.status(200).json({ message: 'Ubicación eliminada con éxito.' });

        logger.info(`Usuario con ID: ${userID} ha eliminado la ubicación con ID: ${id}`, {
            function: '/deleteUbi/:id',
            userID: userID,
        });
    } catch (error) {
        console.error('Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// ELIMINAR UBICACIÓN (ADMIN)
app.delete('/:userID/deleteUbi/:locID', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const userID = req.params.userID;
        const adminID = req.user.id;
        const locID = req.params.locID;
        const result = await database.deleteUbi(locID, userID);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Ubicación no encontrada o no tiene permiso para eliminarla.' });
        }

        res.status(200).json({ message: 'Ubicación eliminada con éxito.' });

        logger.info(`Admin ha eliminado la ubicación con ID: ${locID} para el usuario con ID: ${userID}`, {
            function: '/:userID/deleteUbi/:locID',
            userID: adminID,
        });
    } catch (error) {
        console.error('Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR UBICACIONES DE USER ACTUAL
app.get('/ubicaciones', authenticateToken, async (req, res) => {
    try {
        const id_usuario_actual = req.user.id;
        const ubicaciones = await database.getUbicaciones(id_usuario_actual);
        res.json(ubicaciones);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR UBICACIONES DE USER POR ID
app.get('/ubicaciones/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const ubicaciones = await database.getUbicaciones(id);
        res.json(ubicaciones);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREAR LISTA DEL USER ACTUAL
app.post('/createList', authenticateToken, async (req, res) => {
    try {
        const userID = req.user.id;
        const { nombreLista, totalLista, productos } = req.body;
        const newList = { nombreLista, totalLista, productos, userID };

        const result = await database.createList(newList);
        res.status(201).json({
            id: result.id,
            nombreLista: result.nombreLista,
            totalLista: result.totalLista,
            insertedProducts: result.insertedProducts
        });

        logger.info(`Usuario con ID: ${userID} ha creado la lista con ID: ${result.id}`, {
            function: '/createList',
            userID: userID,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// CREAR LISTA DE USER POR ID (ADMIN)
app.post('/createList/:userID', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { userID } = req.params;
        const adminID = req.user.id;
        const { nombreLista, totalLista, productos } = req.body;
        const newList = { nombreLista, totalLista, productos, userID };

        const result = await database.createList(newList);
        res.status(201).json(result);

        logger.info(`Admin ha creado la lista con ID: ${result.id} para ususario con ID: ${userID}`, {
            function: '/createList',
            userID: adminID,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// EDITAR LISTA DEL USUARIO ACTUAL
app.put('/editList/:listID', authenticateToken, async (req, res) => {
    try {
        const userID = req.user.id;
        const { listID } = req.params;
        const { nombre, productos } = req.body;
        const updatedList = { nombre, userID };

        const result = await database.editList(listID, updatedList, productos);
        res.status(200).json(result);

        logger.info(`Usuario con ID: ${userID} ha editado la lista con ID: ${result.id}`, {
            function: '/createList',
            userID: userID,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


// EDITAR LISTA DE USER ID (ADMIN)
app.put('/editList/:userID/:listID', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const userID = req.params.userID;
        const listID = req.params.listID;
        const adminID = req.user.id;
        const { nombre, productos } = req.body;
        const updatedList = { nombre, userID };

        const result = await database.editList(listID, updatedList, productos);
        res.status(200).json(result);

        logger.info(`Admin ha editado la lista con ID: ${result.id} para ususario con ID: ${userID}`, {
            function: '/:userID/editList/:listID',
            userID: adminID,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ELIMINAR LISTA DEL USER ACTUAL
app.delete('/deleteList/:id', authenticateToken, async (req, res) => {
    try {
        const userID = req.user.id;
        const { id } = req.params;
        const result = await database.deleteList(id, userID);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Lista no encontrada o no tiene permiso para eliminarla.' });
        }

        res.status(200).json({ message: 'Lista eliminada con éxito.' });

        logger.info(`Usuario con ID: ${userID} ha elimiando la lista con ID: ${result.id}`, {
            function: '/deleteList/:id',
            userID: userID,
        });
    } catch (error) {
        console.error('Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// ELIMINAR LISTA POR USER ID (ADMIN)
app.delete('/:userID/deleteList/:listID', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const userID = req.params.userID;
        const listID = req.params.listID;
        const adminID = req.user.id;
        const result = await database.deleteList(listID, userID);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Lista no encontrada o no tiene permiso para eliminarla.' });
        }

        res.status(200).json({ message: 'Lista eliminada con éxito.' });

        logger.info(`Admin ha eliminado la lista con ID: ${result.id} para ususario con ID: ${userID}`, {
            function: '/:userID/deleteList/:listID',
            userID: adminID,
        });
    } catch (error) {
        console.error('Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// ELIMINAR PRODUCTO DE LISTA
app.delete('/deleteProduct/:listID/:productID', authenticateToken, async (req, res) => {
    try {
        const { listID, productID } = req.params;
        const userID = req.user.id;
        const result = await database.deleteProduct(listID, productID, userID);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Producto no encontrado o no tiene permiso para eliminarlo.' });
        }

        res.status(200).json({ message: 'Producto eliminado de la lista.' });

        logger.info(`Usuario con ID: ${userID} ha elimiando el producto con ID: ${productID} de la lista con ID: ${result.id}`, {
            function: '/deleteProduct/:listID/:productID',
            userID: userID,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR LISTAS DE USER ACTUAL
app.get('/listas', authenticateToken, async (req, res) => {
    try {
        const id_usuario_actual = req.user.id;
        const listas = await database.getListas(id_usuario_actual);
        res.json(listas);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR LISTAS DE USER POR ID (ADMIN)
app.get('/listas/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const listas = await database.getListas(id);
        res.json(listas);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR PRODUCTOS DE LISTA DE USUARIO ACTUAL
app.get('/listas/:listID/productos', authenticateToken, async (req, res) => {
    try {
        const userID = req.user.id; // Obtener el ID del usuario autenticado
        const { listID } = req.params; // Obtener el ID de la lista desde los parámetros de la URL

        // Verificar si la lista pertenece al usuario y obtener los productos
        const productos = await database.getProductos(listID, userID);

        if (!productos) {
            return res.status(404).json({ error: 'Lista no encontrada o no tiene permiso para verla.' });
        }

        res.status(200).json(productos);
    } catch (error) {
        console.error('Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

//RECUPERAR PRODUCTOS DE LISTA DE USUARIO POR ID (ADMIN)
app.get('/:userID/listas/:listID/productos', authenticateToken, requireAdmin, async (req, res) => {
    try {
        //const userID = req.user.id; // Obtener el ID del usuario autenticado
        //const { id } = req.params; // Obtener el ID de la lista desde los parámetros de la URL

        const userID = req.params.userID;
        const listID = req.params.listID;

        // Verificar si la lista pertenece al usuario y obtener los productos
        const productos = await database.getProductos(listID, userID);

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
        const userID = req.user.id; // Obtener el ID del usuario autenticado
        const { id } = req.params; // Obtener el ID de la lista desde los parámetros de la URL

        // Verificar si la lista pertenece al usuario y obtener los productos
        const productosDisponibilidad = await database.getDisponibilidadProductos(id, userID);

        if (!productosDisponibilidad) {
            return res.status(404).json({ error: 'Lista no encontrada o no tiene permiso para verla.' });
        }

        //console.log("PRODUCTOS DISPONIBILIDAD: ", productosDisponibilidad);

        res.status(200).json(productosDisponibilidad);
    } catch (error) {
        console.error('Error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

const https = require('https');
const { Console } = require('console');

const agent = new https.Agent({
    rejectUnauthorized: false // Ignorar la verificación del certificado
});

// Función para realizar la búsqueda del supermercado más cercano de cada marca
async function buscarSupermercadosCercanos(user_coords, radio_max) {
    const lat = user_coords.lat;
    const lon = user_coords.lon;

    /*console.log("Lat: ", lat);
    console.log("Lon: ", lon);*/

    const overpassUrl = `https://overpass-api.de/api/interpreter`;
    // const marcas = supermercados;
    const marcas = {
        "El Corte Inglés": 1,
        "Hipercor": 1,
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
        ["brand"~"${marcasRegex}"]
        (around:${radio_max * 1000},${lat},${lon});
        out body;
    `;

    try {
        const response = await axios.post(overpassUrl, `data=${encodeURIComponent(query)}`, {
            httpsAgent: agent
        });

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
app.get('/autocomplete/products', authenticateToken, async (req, res) => {
    try {
        const searchTerm = req.query.term;
        const products = await database.searchProductsByName(searchTerm);
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// AUTOCOMPLETAR DIRECCIONES
app.get('/autocomplete/locations', authenticateToken, async (req, res) => {
    try {
        const searchTerm = req.query.term;
        if (!searchTerm) {
            return res.status(400).json({ error: 'Término de búsqueda no proporcionado' });
        }

        console.log("Termino recibido en app.js: ", searchTerm);

        const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchTerm)}&format=json&limit=5`;
        const response = await axios.get(nominatimUrl);

        const suggestions = response.data.map(item => ({
            nombre: item.display_name,
            lat: item.lat,
            lon: item.lon
        }));
        res.json(suggestions);
    } catch (error) {
        console.error("Error al obtener sugerencias de direcciones:", error);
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
    const { locID, user_coords, listID, lista, user_pref, radio_max } = req.body;
    console.log('Received lista:', lista);

    const userID = req.user.id;
    let Conjunto_Entrada_Prods = lista;
    let Conjunto_Entrada_Sups = await buscarSupermercadosCercanos(user_coords, radio_max);
    let user_pref_value = user_pref[0].preferencia;
    let Radio_Max = radio_max;

    let User_Coords_format = JSON.stringify(user_coords);
    User_Coords_format = User_Coords_format.replace(/"/g, '\\"');

    let Conjunto_Entrada_Prods_format = JSON.stringify(Conjunto_Entrada_Prods);
    Conjunto_Entrada_Prods_format = Conjunto_Entrada_Prods_format.replace(/"/g, '\\"');

    let Conjunto_Entrada_Sups_format = JSON.stringify(Conjunto_Entrada_Sups);
    Conjunto_Entrada_Sups_format = Conjunto_Entrada_Sups_format.replace(/"/g, '\\"');

    //const pythonScriptPath = 'C:\\Users\\ansab\\Documents\\TFG\\node_mariadb\\public\\voraz\\alg_voraz_DEFINITIVO.py';
    const pythonScriptPath = `"C:\\Users\\gsancbaz\\OneDrive - NTT DATA EMEAL\\Documentos\\TFG\\node_mariadb\\public\\voraz\\alg_voraz_DEFINITIVO.py"`;
    const args = `${user_pref_value} "${User_Coords_format}" "${Conjunto_Entrada_Prods_format}" "${Conjunto_Entrada_Sups_format}" ${Radio_Max}`;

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
            //console.log(resultadoRecibido)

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

            //const { user_coords, lista, user_pref, radio_max }

            /*logger.info(`Usuario con ID: ${userID} ha calculado la ruta para la lista con ID: ${listID} desde la ubicación con ID: ${locID}`, {
                function: '/calculeRute',
                userID: userID,
                ubicacion: locID,
                coordenadas: user_coords,
                lista: listID,
                user_pref: user_pref_value,
                radio_max: radio_max
            });*/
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

app.get('/logout', (req, res) => {
    res.setHeader('Set-Cookie', cookie.serialize('token', '', {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 0,
        path: '/'
    }));
    res.redirect('/login');
});

// Ruta para la página de registro
app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/register.html'));
});

// Ruta para la página de recuperación de contraseña
app.get('/recuperar-contrasena', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/recuperar-contrasena.html'));
});

// Ruta para la página de restauración de contraseña
app.get('/reset-contrasena', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/reset-contrasena.html'));
});

// Ruta para la página de inicio
app.get('/home', authenticateToken, (req, res) => {
    res.sendFile(path.join(__dirname, '../public/home.html'));

});

// Ruta para la página de admin
app.get('/admin', authenticateToken, requireAdmin, (req, res) => {
    console.log("ENVIANDO A ADMIN");
    res.sendFile(path.join(__dirname, '../public/admin.html'));
});

// Ruta para la página de admin (editar producto)
app.get('/admin-product', authenticateToken, requireAdmin, (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin-product.html'));
});

// Ruta para la página de admin (editar user)
app.get('/admin-user', authenticateToken, requireAdmin, (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin-user.html'));
});

// Ruta para la página de ruta
app.get('/ruta', authenticateToken, (req, res) => {
    res.sendFile(path.join(__dirname, '../public/ruta.html'));
});

// Ruta para la página de politica
app.get('/politica', authenticateToken, (req, res) => {
    res.sendFile(path.join(__dirname, '../public/politica.html'));
});

// Ruta para la página de perfil
app.get('/profile', authenticateToken, (req, res) => {
    res.sendFile(path.join(__dirname, '../public/profile.html'));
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
