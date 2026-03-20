const fs = require('fs');

async function main() {
    const fetch = (await import('node-fetch')).default || globalThis.fetch;
    const FormData = (await import('formdata-node')).FormData || globalThis.FormData;
    
    console.log('--- Registering Hospital ---');
    
    // We don't really have a file, but the endpoint expects multipart/form-data.
    // If it doesn't strictly need a file, let's try without one or with a dummy text file.
    let formData = null;
    let bodyData = null;
    let headers = { 'Accept': 'application/json' };
    
    // For multipart/form-data with raw Node fetch, it's easier to send a JSON payload if the endpoint accepts it just to test login, 
    // but the hospital register endpoint uses multer upload.single('document').
    // Let's just create a quick FormData
    // Since node doesn't have FormData natively in older versions, let's use a trick or simply login directly with the existing hospital.
    
    console.log('--- Logging in existing Hospital ---');
    const loginRes = await fetch('http://localhost:3000/api/hospital/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({ name: 'Al Salam', password: 'Aa335533' })
    });
    
    const loginStatus = loginRes.status;
    const loginText = await loginRes.text();
    console.log(`Login Response [${loginStatus}]:`, loginText);
}

main().catch(err => console.error(err));
