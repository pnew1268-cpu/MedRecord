/**
 * debug_hospital.js
 * Debug script to check what's in the hospitals table.
 * Run with: node debug_hospital.js
 */
require('dotenv').config();
const mysql = require('mysql2/promise');

(async () => {
    const c = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'medapp',
        password: process.env.MYSQL_PASSWORD || process.env.DB_PASS || 'your_mysql_password_here',
        database: process.env.DB_NAME || 'medical_system'
    });

    console.log('✓ Connected to database.\n');

    // 1. Check if hospitals table exists
    const [tables] = await c.query("SHOW TABLES LIKE 'hospitals'");
    if (tables.length === 0) {
        console.log('✗ ERROR: "hospitals" table does NOT exist!');
        console.log('  This means either:');
        console.log('  - The Hospital model was not synced to the DB');
        console.log('  - The table name is different\n');
        const [allTables] = await c.query('SHOW TABLES');
        console.log('All tables in database:');
        allTables.forEach(t => console.log(' -', Object.values(t)[0]));
    } else {
        console.log('✓ "hospitals" table exists.\n');
        
        // 2. Show all hospitals
        const [hospitals] = await c.query('SELECT id, name, password, governorate, verificationStatus FROM hospitals');
        if (hospitals.length === 0) {
            console.log('No hospitals found in table.');
        } else {
            console.log(`Found ${hospitals.length} hospital(s):`);
            hospitals.forEach(h => {
                console.log(`  ID: ${h.id}, Name: "${h.name}", Gov: "${h.governorate}", Status: ${h.verificationStatus}`);
                console.log(`    Password stored: "${h.password ? h.password.substring(0, 30) + '...' : 'NULL'}"`);
            });
        }
    }

    await c.end();
    console.log('\nDebug complete.');
})().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});
