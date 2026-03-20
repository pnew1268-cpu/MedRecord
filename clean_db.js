const mysql = require('mysql2/promise');
(async () => {
    try {
        const c = await mysql.createConnection({
            host: 'localhost', user: 'medapp', password: 'M!nA@2026#S3cure', database: 'medical_system'
        });
        const [tables] = await c.query('SHOW TABLES;');
        for (let t of tables) {
            const table = Object.values(t)[0];
            try {
                // MySQL strict mode might complain even when casting to char.
                // We'll just set everything <= '1971-01-01' to CURRENT_TIMESTAMP, which catches 0000 dates safely.
                const [r1] = await c.query(`UPDATE \`${table}\` SET createdAt = CURRENT_TIMESTAMP WHERE createdAt < '1971-01-01'`);
                if (r1.affectedRows) console.log(table, r1.affectedRows, 'createdAt cleaned');
                
                const [r2] = await c.query(`UPDATE \`${table}\` SET updatedAt = CURRENT_TIMESTAMP WHERE updatedAt < '1971-01-01'`);
                if (r2.affectedRows) console.log(table, r2.affectedRows, 'updatedAt cleaned');
                
                await c.query(`ALTER TABLE \`${table}\` MODIFY createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP`);
                await c.query(`ALTER TABLE \`${table}\` MODIFY updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP`);
            } catch(e) {}
        }
        console.log('Cleanup finished');
        process.exit(0);
    } catch(e) {
        console.error(e);
        process.exit(1);
    }
})();
