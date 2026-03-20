const express = require('express');
const cors = require('cors');
const path = require('path');
// load .env in development / production; ensure this file is excluded from VCS
require('dotenv').config();

// optional production security libraries
const helmet = require('helmet');
const compression = require('compression');

const app = express();

// prefer explicit default port for clarity (overrides environment when unset)
const DEFAULT_PORT = 3000;
const PORT = process.env.PORT || DEFAULT_PORT;

// enable production settings
if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1); // if behind a reverse proxy
    app.use(helmet());
    app.use(compression());
}

// Ensure MySQL credentials are available to the DB layer before it is required
// and also create a direct mysql connection for explicit verification.
const mysql = require('mysql2');

// Set env vars so ./db picks them up (these should come from .env or environment)
// defaults are only for local development and should be overridden in production.
process.env.DB_HOST = process.env.DB_HOST || 'localhost';
process.env.DB_USER = process.env.DB_USER || 'medapp';
// NOTE: do NOT hardcode passwords in source; set MYSQL_PASSWORD/DB_PASSWORD via .env
process.env.MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || '';
process.env.DB_NAME = process.env.DB_NAME || 'medical_system';

// Direct MySQL verification removed for troubleshooting

const sequelize = require('./src/config/db');
const User = require('./src/models/User');
const Notification = require('./src/models/Notification');
const FamilyMember = require('./src/models/FamilyMember');
const Specialization = require('./src/models/Specialization');
const DoctorRating = require('./src/models/DoctorRating');
const PharmacySuggestion = require('./src/models/PharmacySuggestion');
const Hospital = require('./src/models/Hospital');
const HospitalDoctor = require('./src/models/HospitalDoctor');
const Appointment = require('./src/models/Appointment');

// ────────────────────────────────────────────────
// CORS — must be the very first middleware
// 'null' origin covers requests from file:// pages
// ────────────────────────────────────────────────
const corsOptions = {
    origin: (origin, callback) => {
        // allow local, ngrok, and null (for file://)
        if (!origin || origin === 'null' || origin.includes('localhost') || origin.includes('127.0.0.1') || origin.includes('ngrok')) {
            callback(null, true);
        } else {
            // in dev mode allow all, in prod be strict
            if (process.env.NODE_ENV !== 'production') {
                callback(null, true);
            } else {
                callback(new Error('Not allowed by CORS'));
            }
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
};

app.use(cors({ origin: '*' }));

// ────────────────────────────────────────────────
// Body parsers — before routes
// ────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));



// ────────────────────────────────────────────────
// Request logger
// ────────────────────────────────────────────────
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// ────────────────────────────────────────────────
// API Routes — registered BEFORE static serving
// ────────────────────────────────────────────────
// mount individual routers at both their normal prefixes and directly under /api
app.use('/api/hospital', require('./src/routes/hospital'));
app.use('/api/auth',     require('./src/routes/auth'));
app.use('/api/users',    require('./src/routes/users'));

// expose same handlers at root to allow paths like /api/login, /api/profile
app.use('/api', require('./src/routes/auth'));
app.use('/api', require('./src/routes/users'));
app.use('/api', require('./src/routes/family'));
// NOTE: hospital routes are ONLY mounted at /api/hospital above (do not add here)

app.use('/api/clinical', require('./src/routes/clinical'));
app.use('/api/external', require('./src/routes/external'));
app.use('/api/admin',    require('./src/routes/admin'));
app.use('/api/messages',      require('./src/routes/messages'));
app.use('/api/notifications', require('./src/routes/notifications'));

// pharmacy proxy route for real-service integration (see routes/pharmacy.js)
app.use('/api/pharmacy', require('./src/routes/pharmacy')); 
app.use('/api/pharmacies', require('./src/routes/pharmacy'));

// configuration endpoint (used by frontend for redirects, feature flags, etc.)
app.get('/api/config', (req, res) => {
    res.json({
        externalRegistrationUrl: process.env.EXTERNAL_REGISTRATION_URL || null,
        devMode: process.env.NODE_ENV !== 'production',
        autoApproveDoctors: process.env.AUTO_APPROVE_DOCTORS === 'true'
    });
});

// informational /api root to avoid plain 404 when user visits it
app.get('/api', (req, res) => {
    res.json({
        msg: 'MedRecord API root. Try /login, /register, /profile, /users...',
        available: [
            '/api/login', '/api/register', '/api/profile',
            '/api/users/doctors', '/api/clinical/prescriptions',
            '/api/messages', '/api/notifications'
        ]
    });
});

// Ping endpoint to verify server status
app.get('/api/ping', (req, res) => res.json({ status: 'ok', time: new Date() }));

// config endpoint for frontend to pull in runtime settings (e.g. external redirect)
app.get('/config.js', (req, res) => {
    res.setHeader('Content-Type', 'application/javascript');
    const url = process.env.EXTERNAL_REGISTRATION_URL || '';
    res.send(`window.EXTERNAL_REGISTRATION_URL = ${JSON.stringify(url)};`);
});

// ────────────────────────────────────────────────
// SPA fallback & API 404
// ────────────────────────────────────────────────

// 1. API 404 — Handle unmatched /api requests BEFORE static/SPA fallback
app.use('/api', (req, res) => {
    res.status(404).json({ 
        msg: 'API endpoint not found',
        url: req.originalUrl,
        method: req.method
    });
});

// 2. Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// Specific 404 for missing uploads to prevent SPA fallback
app.use('/uploads', (req, res) => {
    res.status(404).send('File Not Found');
});

// NOTE: A catch‑all static serve of the project root was originally here.
// Keep it for compatibility but it comes _after_ public/ so public files win.
app.use(express.static(path.join(__dirname)));

// 3. SPA Fallback — ONLY for GET requests that are NOT for /api
app.get('*', (req, res, next) => {
    if (req.url.startsWith('/api')) return next();
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Optional landing redirect: if an environment variable is set and
// the request has no Authorization header we send the visitor out to the
// external registration URL.  This works before the SPA is loaded and ensures
// clicking the base link does not land on a dashboard by mistake.
if (process.env.EXTERNAL_REGISTRATION_URL) {
    app.get('/', (req, res, next) => {
        if (!req.headers.authorization) {
            return res.redirect(process.env.EXTERNAL_REGISTRATION_URL);
        }
        next();
    });
}

// 4. Generic 404 handler for non-GET requests or fallthrough
app.use((req, res) => {
    if (req.originalUrl.startsWith('/api') || req.method !== 'GET') {
        return res.status(404).json({ msg: 'Not Found' });
    }
    res.status(404).sendFile(path.join(__dirname, 'index.html')); // Fallback to SPA even on 404 if it's a GET
});

// ────────────────────────────────────────────────
// Global error handler
// ────────────────────────────────────────────────
app.use((err, req, res, next) => {
    console.error('SERVER ERROR:', err.stack);
    const response = { msg: 'Server error', details: err.message };
    if (process.env.NODE_ENV !== 'production') {
        response.developer = 'The server is running in testing/development mode.  Check logs for more details.';
    }
    res.status(500).json(response);
});

// Sync database then start server

// Define relationships
User.hasMany(FamilyMember, { foreignKey: 'userId', onDelete: 'CASCADE' });
FamilyMember.belongsTo(User, { foreignKey: 'userId' });

Hospital.hasMany(User, { foreignKey: 'hospitalId' });
User.belongsTo(Hospital, { foreignKey: 'hospitalId' });

HospitalDoctor.belongsTo(Hospital, { foreignKey: 'hospitalId' });
Hospital.hasMany(HospitalDoctor, { foreignKey: 'hospitalId' });

Appointment.belongsTo(User, { as: 'Patient', foreignKey: 'patientId' });
Appointment.belongsTo(User, { as: 'Doctor', foreignKey: 'doctorId' });
Appointment.belongsTo(HospitalDoctor, { as: 'HospitalDoctor', foreignKey: 'hospitalDoctorId' });
Appointment.belongsTo(Hospital, { foreignKey: 'hospitalId' });

// Authenticate DB connection first to provide clear messages for failures
sequelize.authenticate()
    .then(() => {
        console.log('sequelize.authenticate() succeeded');
        const dialect = sequelize.getDialect ? sequelize.getDialect() : 'unknown';
        if (dialect === 'mysql') {
            console.log('Connected to MySQL ✅');
        } else {
            console.log(`Connected to database (${dialect})`);
        }
        // Proceed to sync schema
        // allow automatic schema alteration during development/testing so
        // newly added columns (e.g. specializationCode) are created without
        // a manual migration.  In production this remains false to avoid
        // unwanted changes.
        // Temporarily disable strict SQL mode so that existing '0000-00-00' datetime
        // values don't block the ALTER TABLE statements issued by sequelize.sync({ alter: true }).
        // We re-enable strict mode immediately after sync completes.
        return sequelize.query("SET SESSION sql_mode = ''")
            .then(() => sequelize.sync({ alter: true }))
            .then((result) => {
                return sequelize.query("SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION'")
                    .then(() => result);
            });
    })
    .then(() => {
        console.log('sequelize.sync() completed');
        return Promise.resolve();
    })
    .then(async () => {
        // Seed simple users for development if missing
        const seedAdmin = await User.findByPk('admin001');
        if (!seedAdmin) {
            await User.create({ id: 'admin001', name: 'Admin User', phone: '0000000000', email: 'admin@medrecord.com', password: 'admin123', roles: ['admin'], activeRole: 'admin' });
            console.log('[SEED] Created admin user: admin001 / admin123');
        }
        const seedPatient = await User.findByPk('12345678901234');
        if (!seedPatient) {
            await User.create({ id: '12345678901234', name: 'Test Patient', phone: '01012345678', email: 'patient@test.com', password: 'test123', roles: ['patient'], activeRole: 'patient' });
            console.log('[SEED] Created test patient: 12345678901234 / test123');
        }
        // Seed a development test doctor account for quick login via temporary button
        let testDoc = await User.findOne({ where: { email: 'testdoctor@example.com' } });
        if (!testDoc) {
            testDoc = await User.create({
                id: '30000000000001', // valid 14-digit starting with 3
                name: 'Test Doctor',
                phone: '01099999999',
                email: 'testdoctor@example.com',
                password: 'password123',
                roles: ['doctor'],
                activeRole: 'doctor',
                specialization: 'Testing',
                city: 'Cairo',
                governorate: 'Cairo',
                verificationStatus: 'approved'
            });
            console.log('[SEED] Created test doctor: ID=30000000000001 phone=01099999999 / password123');
        } else {
            // make sure the record still matches the expected credentials/status
            let updated = false;
            if (testDoc.phone !== '01099999999') {
                testDoc.phone = '01099999999';
                updated = true;
            }
            if (testDoc.verificationStatus !== 'approved') {
                testDoc.verificationStatus = 'approved';
                updated = true;
            }
            if (updated) {
                await testDoc.save();
                console.log('[SEED] Updated existing test doctor to known credentials/approved status');
            }
        }

        // optional development data: add some sample pharmacies if none exist
        // pharmacy seeding is only enabled in development **and** when
        // USE_FAKE_PHARMACIES=true. This prevents dummy data from ever
        // appearing unintentionally once we integrate a real service.
        if (process.env.NODE_ENV !== 'production' && process.env.USE_FAKE_PHARMACIES === 'true') {
            const Pharmacy = require('./src/models/Pharmacy');
            const count = await Pharmacy.count();
            if (count === 0) {
                await Pharmacy.bulkCreate([
                    { name: 'Central Pharmacy', address: '123 Main St', city: 'Cairo', latitude: 30.0444, longitude: 31.2357, phone: '0201234567' },
                    { name: 'Eastside Pharmacy', address: '456 Nile Road', city: 'Cairo', latitude: 30.0520, longitude: 31.2330, phone: '0207654321' },
                    { name: 'Giza Pharmacy', address: '789 Pyramid Ave', city: 'Giza', latitude: 30.0131, longitude: 31.2089, phone: '0205551234' }
                ]);
                console.log('[SEED] Inserted sample pharmacies for development');
            }
        }
        // warn about testing-only configurations when running in production
        if (process.env.NODE_ENV === 'production' && process.env.USE_FAKE_PHARMACIES === 'true') {
            console.warn('[SECURITY] USE_FAKE_PHARMACIES is enabled in production! Disable before deployment.');
        }
        if (process.env.NODE_ENV === 'production' && process.env.AUTO_APPROVE_DOCTORS === 'true') {
            console.warn('[SECURITY] AUTO_APPROVE_DOCTORS is enabled in production! This bypass should be removed.');
        }
        // allow automatic approval of all doctors when testing; set AUTO_APPROVE_DOCTORS=true
        if (process.env.AUTO_APPROVE_DOCTORS === 'true') {
            if (process.env.NODE_ENV === 'production') {
                console.warn('⚠️ AUTO_APPROVE_DOCTORS is enabled in production! This should be disabled before deployment.');
            }
            const User = require('./src/models/User');
            const { Op } = require('sequelize');
            const [updated] = await User.update({ verificationStatus: 'approved' }, {
                where: { roles: { [Op.like]: '%doctor%' } }
            });
            console.log(`[SEED] AUTO_APPROVE_DOCTORS: ${updated} doctor(s) approved`);
        }
        // PHARMACY_API_URL is configured. This allows real-world pharmacy data
        // to be plugged in via environment without changing the frontend.
        app.use('/api/pharmacies', require('./src/routes/pharmacy'));
        app.use('/api/pharmacy', require('./src/routes/pharmacy'));


        // start listening and keep a handle so we can catch errors
        // Only start listening when this file is the main module (prevents double-listen when imported)
        if (require.main === module) {
            const server = app.listen(PORT, '0.0.0.0', () => {
                console.log(`✅  Server running on http://localhost:${PORT}`);
                console.log(`   Internal Address: http://0.0.0.0:${PORT}`);
                try {
                    console.log(`   Database: ${sequelize.getDialect ? sequelize.getDialect() : 'unknown'} (${process.env.NODE_ENV || 'development'})`);
                } catch (e) {
                    // ignore
                }
            });

            server.on('error', err => {
                if (err.code === 'EADDRINUSE') {
                    console.error(`❌  Port ${PORT} already in use. Is another instance running?`);
                    process.exit(1);
                }
                console.error('❌  Server error:', err);
            });

            // Graceful shutdown
            process.on('SIGINT', () => {
                console.log('\nShutting down server...');
                server.close(() => {
                    console.log('Server closed.');
                    process.exit(0);
                });
            });
        } else {
            console.log('Server module imported, skipping app.listen()');
        }
    })
    .catch(err => {
        // Provide a helpful, actionable error message for DB connection failures
        console.error('\n❌  Database connection failed');
        console.error('Error stack:', err.stack || err);
        try {
            const dialect = sequelize.getDialect ? sequelize.getDialect() : 'unknown';
            console.error(`   Dialect: ${dialect}`);
        } catch (e) {}
        console.error('   Error details:', err.message || err);
        console.error('   Host:', process.env.DB_HOST || 'localhost');
        console.error('   User:', process.env.DB_USER || process.env.USER || 'medapp');
        console.error('   Database:', process.env.DB_NAME || process.env.DB_DATABASE || 'medical_system');
        console.error('\n   Please verify your MySQL server is running, credentials are correct, and mysql2 is installed.');
        process.exit(1);
    });
