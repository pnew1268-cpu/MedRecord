// Diagnostic script — captures full error to boot_log.txt
const fs = require('fs');
const log = fs.createWriteStream('boot_log.txt', { flags: 'w' });

process.env.NODE_ENV = 'development';
require('dotenv').config();
process.env.DB_HOST = 'localhost';
process.env.DB_USER = 'medapp';
process.env.MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || 'M!nA@2026#S3cure';
process.env.DB_NAME = 'medical_system';

const sequelize = require('./src/config/db');
require('./src/models/User');
require('./src/models/Hospital');
require('./src/models/Appointment');
require('./src/models/Prescription');
require('./src/models/FamilyMember');
require('./src/models/Specialization');
require('./src/models/DoctorRating');
require('./src/models/PharmacySuggestion');
require('./src/models/Notification');
require('./src/models/Message');
require('./src/models/Application');
require('./src/models/Pharmacy');

sequelize.authenticate()
    .then(() => {
        log.write('DB authenticate OK\n');
        return sequelize.query("SET SESSION sql_mode = ''");
    })
    .then(() => {
        log.write('SQL mode cleared\n');
        return sequelize.sync({ alter: true });
    })
    .then(() => {
        log.write('sync OK!\n');
        log.end();
        process.exit(0);
    })
    .catch((err) => {
        log.write('FULL ERROR: ' + err.message + '\n');
        log.write('STACK: ' + err.stack + '\n');
        log.end();
        console.error('Check boot_log.txt for details');
        process.exit(1);
    });
