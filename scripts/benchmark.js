const http = require('http');

const API_URL = 'http://localhost:3000/api/pyq?course=BCA&semester=1&subject=FIT';
const API_KEY = 'super-secret-bca-key';

async function benchmark() {
    console.log(`🚀 Benchmarking ${API_URL}...`);

    const start = Date.now();

    const req = http.get(API_URL, {
        headers: { 'x-api-key': API_KEY }
    }, (res) => {
        let data = '';
        res.on('data', (chunk) => data += chunk);
        res.on('end', () => {
            const end = Date.now();
            console.log(`✅ Status: ${res.statusCode}`);
            console.log(`✅ Time taken: ${end - start}ms`);
            console.log(`✅ Data length: ${JSON.parse(data).length} questions`);
        });
    });

    req.on('error', (e) => {
        console.error(`❌ Error: ${e.message}`);
    });
}

benchmark();
