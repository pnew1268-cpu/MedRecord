require('dotenv').config();
const mysql = require('mysql2');
console.log('ENV VARS:', {
    USER: process.env.DB_USER,
    PASS: process.env.MYSQL_PASSWORD ? 'PRESENT' : 'MISSING',
    NAME: process.env.DB_NAME
});

const connection = mysql.createConnection({
    host: "localhost",
    user: process.env.DB_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.DB_NAME
});

connection.connect(err => {
    if (err) {
        console.error('FAILED:', err.message);
        process.exit(1);
    }
    console.log('SUCCESS: Connected to MySQL via dotenv');
    process.exit(0);
});
