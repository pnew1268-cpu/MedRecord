const http = require('http');
const crypto = require('crypto');

async function testHospFlow() {
    const testName = 'Test Hospital ' + crypto.randomBytes(4).toString('hex');
    const password = 'Password@123';
    
    // We can't easily send multipart/form-data with basic http.request without a large library.
    // Instead we can test login with the existing "Al Salam" hospital since it is saved properly.
    
    console.log('Testing login for previously saved hospital which has plain text password:');
    
    const loginData = JSON.stringify({ name: 'Al Salam', password: 'Aa335533' });
    const options = {
        hostname: '127.0.0.1',
        port: 3000,
        path: '/api/hospital/login',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(loginData),
            'Accept': 'application/json'
        }
    };

    const req = http.request(options, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
            console.log(`Login Status: ${res.statusCode}`);
            console.log(`Login Body: ${body.substring(0, 100)}...`);
            
            // Testing it again to ensure bcrypt upgrade succeeded
            console.log('\nTesting login again to ensure bcrypt upgrade worked:');
            const req2 = http.request(options, (res2) => {
                let body2 = '';
                res2.on('data', chunk => body2 += chunk);
                res2.on('end', () => {
                    console.log(`Second Login Status: ${res2.statusCode}`);
                    console.log(`Second Login Body: ${body2.substring(0, 100)}...`);
                });
            });
            req2.write(loginData);
            req2.end();
            req2.on('error', console.error);
        });
    });

    req.on('error', (e) => console.error(e));
    req.write(loginData);
    req.end();
}

testHospFlow();
