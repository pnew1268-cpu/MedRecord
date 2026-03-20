require('dotenv').config();
const Hospital = require('./src/models/Hospital');
const sequelize = require('./src/config/db');

async function main() {
    // Enable logging to see the exact query generated
    sequelize.options.logging = console.log;
    
    await sequelize.authenticate();
    console.log('--- Testing findOne ---');
    const h = await Hospital.findOne({ where: { name: 'Al Salam' } });
    if (h) {
        console.log('Found:', h.id, h.name, 'Password:', h.password);
    } else {
        console.log('Not Found');
    }
    await sequelize.close();
}

main().catch(err => console.error(err));
