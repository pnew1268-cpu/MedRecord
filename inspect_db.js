const { Hospital, User, HospitalDoctor } = require('./src/models');
const sequelize = require('./src/config/db');

async function checkDb() {
    try {
        await sequelize.authenticate();
        console.log('Database connected.');

        const hospitals = await Hospital.findAll({ attributes: ['id', 'name'] });
        console.log('\n--- Hospitals ---');
        hospitals.forEach(h => console.log(`ID: ${h.id}, Name: ${h.name}`));

        if (hospitals.length === 0) {
            console.log('No hospitals found.');
            return;
        }

        const hospitalId = hospitals[0].id;
        console.log(`\nChecking doctors for Hospital ID: ${hospitalId} (${hospitals[0].name})`);

        const manualDoctors = await HospitalDoctor.findAll({ where: { hospitalId } });
        console.log('\n--- Manual Doctors (HospitalDoctor model) ---');
        manualDoctors.forEach(d => console.log(`ID: ${d.id}, Name: ${d.name}, Specialization: ${d.specialization}`));

        const registeredDoctors = await User.findAll({
            where: {
                hospitalId,
                roles: { [require('sequelize').Op.like]: '%doctor%' }
            }
        });
        console.log('\n--- Registered Doctors (User model) ---');
        registeredDoctors.forEach(d => console.log(`ID: ${d.id}, Name: ${d.name}, Roles: ${d.roles}, Verification: ${d.verificationStatus}`));

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await sequelize.close();
    }
}

checkDb();
