/**
 * approve_doctors.js
 * One-time script to approve all pending doctor accounts in the database.
 * Run with: node approve_doctors.js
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

    console.log('✓ Connected to database.');

    // Approve all pending doctors
    const [updateResult] = await c.query(
        "UPDATE users SET verificationStatus='approved' WHERE verificationStatus='pending' AND roles LIKE '%doctor%'"
    );
    console.log(`✓ Approved ${updateResult.affectedRows} pending doctor account(s).`);

    // Show all doctors
    const [doctors] = await c.query(
        "SELECT id, name, verificationStatus FROM users WHERE roles LIKE '%doctor%'"
    );
    if (doctors.length === 0) {
        console.log('No doctor accounts found.');
    } else {
        console.log('\nAll doctor accounts:');
        doctors.forEach(d => console.log(`  - ${d.name}: ${d.verificationStatus}`));
    }

    await c.end();
    console.log('\nDone.');
})().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});
