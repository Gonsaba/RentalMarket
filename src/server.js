// Se encarga únicamente de arrancar el servidor
const app = require('./app');
require('dotenv').config();

//const port = process.env.PORT;
const port = 3000;


app.listen(port, () => {
    console.log(`Listening on port ${port}`);
});
