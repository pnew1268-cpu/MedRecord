// Boot test script — bypasses server.js startup handlers to get clean logging
process.env.NODE_ENV = 'development';
require('dotenv').config();
process.env.DB_HOST = process.env.DB_HOST || 'localhost';
process.env.DB_USER = process.env.DB_USER || 'medapp';
process.env.MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || 'M!nA@2026#S3cure';
process.env.DB_NAME = process.env.DB_NAME || 'medical_system';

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
        console.log('DB authenticate OK');
        return sequelize.query("SET SESSION sql_mode = ''");
    })
    .then(() => {
        console.log('SQL mode cleared');
        return sequelize.sync({ alter: true });
    })
    .then(() => {
        console.log('sync OK');
        process.exit(0);
    })
    .catch((err) => {
        console.error('FULL ERROR:', err.message);
        console.error('STACK:', err.stack);
        process.exit(1);
    });
