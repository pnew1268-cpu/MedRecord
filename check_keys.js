// Find which table has too many keys
const mysql = require('mysql2/promise');

async function check() {
    const c = await mysql.createConnection({
        host: 'localhost', user: 'medapp', password: 'M!nA@2026#S3cure', database: 'medical_system'
    });
    const [tables] = await c.query('SHOW TABLES;');
    for (let t of tables) {
        const table = Object.values(t)[0];
        const [keys] = await c.query(`SHOW INDEX FROM \`${table}\``);
        const keyNames = [...new Set(keys.map(k => k.Key_name))];
        console.log(table, '→', keyNames.length, 'indexes');
        if (keyNames.length > 50) {
            console.log('  PROBLEM TABLE - keys:', keyNames.join(', '));
        }
    }
    await c.end();
}
check().catch(console.error);
