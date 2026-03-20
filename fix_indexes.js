// Drop all duplicate phone_* indexes from the users table, keep one
const mysql = require('mysql2/promise');

async function fix() {
    const c = await mysql.createConnection({
        host: 'localhost', user: 'medapp', password: 'M!nA@2026#S3cure', database: 'medical_system'
    });

    const [tables] = await c.query('SHOW TABLES;');

    for (let t of tables) {
        const table = Object.values(t)[0];
        const [keys] = await c.query(`SHOW INDEX FROM \`${table}\``);
        
        // Group keys by their key name
        const keysByName = {};
        for (let k of keys) {
            if (!keysByName[k.Key_name]) keysByName[k.Key_name] = [];
            keysByName[k.Key_name].push(k);
        }

        // Find duplicate phone_* or similar keys (numeric suffix)
        const colGroups = {};
        for (let name of Object.keys(keysByName)) {
            const match = name.match(/^(.+?)_\d+$/);
            if (match) {
                const base = match[1];
                if (!colGroups[base]) colGroups[base] = [];
                colGroups[base].push(name);
            }
        }

        // Drop all except the first from each group
        for (const [base, names] of Object.entries(colGroups)) {
            if (names.length > 1) {
                const toDrop = names.slice(1); // keep first, drop rest
                for (const idxName of toDrop) {
                    await c.query(`ALTER TABLE \`${table}\` DROP INDEX \`${idxName}\``);
                    console.log(`Dropped ${table}.${idxName}`);
                }
            }
        }
    }

    console.log('Done cleaning up indexes');
    await c.end();
}

fix().catch(e => { console.error(e); process.exit(1); });
