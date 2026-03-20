require('dotenv').config();
const db = require('./src/config/db');
const Hospital = require('./src/models/Hospital');

async function main() {
    await db.authenticate();
    db.options.logging = console.log;
    
    console.log('--- Sequelize Hospital Count ---');
    try {
        const c = await Hospital.count();
        console.log('Count:', c);
        
        const all = await Hospital.findAll({ raw: true });
        console.log('All:', all);
    } catch (e) {
        console.error('Error:', e.message);
    }
    await db.close();
}

main().catch(console.error);
