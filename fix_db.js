const mysql = require('mysql2/promise');
require('dotenv').config();

async function fix() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'medapp',
            password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || 'M!nA@2026#S3cure',
            database: process.env.DB_NAME || 'medical_system'
        });

        console.log('Connected to DB');
        const [tables] = await connection.query("SHOW TABLES;");
        for (let row of tables) {
            const tableName = Object.values(row)[0];
            console.log('Checking table:', tableName);
            
            try {
                // Update invalid dates
                const [resCreate] = await connection.query(`UPDATE \`${tableName}\` SET createdAt = CURRENT_TIMESTAMP WHERE createdAt = '0000-00-00 00:00:00'`);
                if (resCreate.affectedRows > 0) console.log(`  Updated ${resCreate.affectedRows} rows for createdAt`);
                
                const [resUpdate] = await connection.query(`UPDATE \`${tableName}\` SET updatedAt = CURRENT_TIMESTAMP WHERE updatedAt = '0000-00-00 00:00:00'`);
                if (resUpdate.affectedRows > 0) console.log(`  Updated ${resUpdate.affectedRows} rows for updatedAt`);
            } catch(e) {
                // Ignore if columns don't exist
            }
            
            // Alter columns to CURRENT_TIMESTAMP as default to avoid issue in Sequelize sync
            try {
                await connection.query(`ALTER TABLE \`${tableName}\` MODIFY createdAt DATETIME DEFAULT CURRENT_TIMESTAMP`);
                await connection.query(`ALTER TABLE \`${tableName}\` MODIFY updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP`);
                console.log(`  Set defaults to CURRENT_TIMESTAMP for ${tableName}`);
            } catch(e) {
                // Ignore if columns don't exist
            }
        }
        
        console.log('Finished fixing timestamps');
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
fix();
