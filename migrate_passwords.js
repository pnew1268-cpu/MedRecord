/**
 * migrate_passwords.js
 * 
 * Automatically updates all existing user passwords in the database.
 * 
 * HOW IT WORKS:
 * 1. Connects to the database using the same config as the main server.
 * 2. Scans all users in the Users table.
 * 3. For each user with a BCrypt-hashed password (starts with $2a$ or $2b$),
 *    it resets the password to a known default: "Password123!"
 * 4. Users with already plain-text passwords are skipped.
 * 
 * After running this script:
 * - All legacy users will have their password reset to: Password123!
 * - They should login with "Password123!" and then change it if needed.
 * - New users registered after this point are unaffected.
 * 
 * USAGE:
 *   node migrate_passwords.js
 */

require('dotenv').config();
const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

// ─── Database Connection (same as server) ────────────────────────────────────
const DB_DIALECT = process.env.DB_DIALECT || 'mysql';
let sequelize;

if (DB_DIALECT === 'sqlite') {
    sequelize = new Sequelize({
        dialect: 'sqlite',
        storage: path.join(__dirname, 'src/config/database.sqlite'),
        logging: false
    });
} else {
    const DB_HOST = process.env.DB_HOST || 'localhost';
    const DB_USER = process.env.DB_USER || 'medapp';
    const DB_PASS = process.env.MYSQL_PASSWORD || process.env.DB_PASS || 'your_mysql_password_here';
    const DB_NAME = process.env.DB_NAME || 'medical_system';
    const DB_PORT = parseInt(process.env.DB_PORT || '3306', 10);
    const encodedPass = encodeURIComponent(DB_PASS);
    const uri = `mysql://${DB_USER}:${encodedPass}@${DB_HOST}:${DB_PORT}/${DB_NAME}`;

    sequelize = new Sequelize(uri, {
        dialect: 'mysql',
        dialectModule: require('mysql2'),
        logging: false
    });
}

// ─── User Model (minimal, matches the main User model) ───────────────────────
const User = sequelize.define('User', {
    id: { type: DataTypes.STRING, primaryKey: true },
    name: { type: DataTypes.STRING },
    password: { type: DataTypes.STRING }
}, {
    tableName: 'users',    // ← correct table name
    timestamps: false
});

// ─── Migration Logic ─────────────────────────────────────────────────────────
const DEFAULT_PASSWORD = 'Password123!';

async function migratePasswords() {
    console.log('═══════════════════════════════════════════════════════');
    console.log(' Password Migration Script');
    console.log('═══════════════════════════════════════════════════════');

    try {
        await sequelize.authenticate();
        console.log('✓ Database connection established.\n');
    } catch (err) {
        console.error('✗ Could not connect to the database:', err.message);
        process.exit(1);
    }

    let users;
    try {
        users = await User.findAll({ attributes: ['id', 'name', 'password'] });
        console.log(`Found ${users.length} total user(s) in the database.\n`);
    } catch (err) {
        console.error('✗ Failed to read users from database:', err.message);
        process.exit(1);
    }

    let migratedCount = 0;
    let skippedCount = 0;

    for (const user of users) {
        const pwd = user.password || '';
        const isBcrypt = pwd.startsWith('$2a$') || pwd.startsWith('$2b$');

        if (isBcrypt) {
            // Reset legacy hashed password to a known plain-text default
            await User.update(
                { password: DEFAULT_PASSWORD },
                { where: { id: user.id } }
            );
            console.log(`  [MIGRATED] "${user.name}" (ID: ${user.id.substring(0, 15)}...) → reset to default password`);
            migratedCount++;
        } else {
            console.log(`  [SKIPPED ] "${user.name}" (ID: ${user.id.substring(0, 15)}...) → already plain-text, no change`);
            skippedCount++;
        }
    }

    console.log('\n═══════════════════════════════════════════════════════');
    console.log(` Migration Complete!`);
    console.log(`   ✓ Migrated : ${migratedCount} user(s) → password reset to: ${DEFAULT_PASSWORD}`);
    console.log(`   - Skipped  : ${skippedCount} user(s) → already compatible`);
    console.log('═══════════════════════════════════════════════════════');

    if (migratedCount > 0) {
        console.log('\n⚠  IMPORTANT: All migrated users must login with:');
        console.log(`   Password: ${DEFAULT_PASSWORD}`);
        console.log('   They can update their password after logging in (if a settings page is available).\n');
    }

    await sequelize.close();
}

migratePasswords().catch(err => {
    console.error('Unexpected error:', err);
    process.exit(1);
});
