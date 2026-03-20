/**
 * test_hospital_login.js - Tests hospital login directly using the model
 */
require('dotenv').config();

// Setup the same sequelize before requiring models
async function main() {
    const Hospital = require('./src/models/Hospital');
    const sequelize = require('./src/config/db');

    await sequelize.authenticate();
    console.log('✓ DB connected');

    const hospital = await Hospital.findOne({ where: { name: 'Al Salam' } });
    if (!hospital) {
        console.log('✗ Hospital "Al Salam" not found');
        return;
    }
    console.log('✓ Hospital found:', hospital.id, hospital.name);
    console.log('  Password stored:', hospital.password.substring(0, 30));
    
    // Test comparison
    const inputPassword = 'Aa335533';
    const isMatch = (inputPassword === hospital.password);
    console.log('  Plain match:', isMatch);

    // Test bcrypt if needed
    if (!isMatch && hospital.password && (hospital.password.startsWith('$2a$') || hospital.password.startsWith('$2b$'))) {
        const bcrypt = require('bcryptjs');
        const bcryptMatch = await bcrypt.compare(inputPassword, hospital.password);
        console.log('  BCrypt match:', bcryptMatch);
    }

    // Try to build token
    const jwt = require('jsonwebtoken');
    const payload = { user: { id: hospital.id, name: hospital.name, roles: ['hospital'], activeRole: 'hospital' } };
    try {
        const token = jwt.sign(payload, process.env.JWT_SECRET || 'dev_secret_key', { expiresIn: '24h' });
        console.log('✓ Token generated successfully:', token.substring(0, 30) + '...');
    } catch (e) {
        console.log('✗ Token generation failed:', e.message);
    }

    await sequelize.close();
}

main().catch(err => {
    console.error('TEST ERROR:', err.message);
    console.error(err.stack);
});
