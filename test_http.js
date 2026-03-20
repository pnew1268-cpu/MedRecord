const http = require('http');

const data = JSON.stringify({ name: 'Al Salam', password: 'Aa335533' });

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
    console.log(`Status: ${res.statusCode}`);
    console.log('Body:', body);
  });
});

req.on('error', (e) => console.error(e));
req.write(data);
req.end();
