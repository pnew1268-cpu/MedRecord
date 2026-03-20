const http = require('http');

async function doLogin() {
    return new Promise((resolve) => {
        const data = JSON.stringify({ name: 'Test Hospital', password: 'Password123' });
        const options = {
            hostname: '127.0.0.1',
            port: 3000,
            path: '/api/hospital/login',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data),
                'Accept': 'application/json'
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                console.log(`Login Status: ${res.statusCode}`);
                console.log('Login Body:', body);
                resolve();
            });
        });

        req.on('error', (e) => console.error(e));
        req.write(data);
        req.end();
    });
}
doLogin();
