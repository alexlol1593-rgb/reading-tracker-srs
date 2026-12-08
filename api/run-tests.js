'use strict';

const fs = require('node:fs');
const path = require('node:path');
const newman = require('newman');
const { createMockServer } = require('./mock-server');

const root = path.resolve(__dirname, '..');
const reportsDir = path.join(root, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

async function main() {
    const server = createMockServer();
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });

    const { port } = server.address();
    const environmentPath = path.join(root, 'postman', 'Reading_Tracker_Local.postman_environment.json');
    const environment = JSON.parse(fs.readFileSync(environmentPath, 'utf8'));
    environment.values = environment.values.map(variable =>
        variable.key === 'base_url'
            ? { ...variable, value: `http://127.0.0.1:${port}` }
            : variable
    );

    console.log(`Testing Reading Tracker API at http://127.0.0.1:${port}`);

    const summary = await new Promise((resolve, reject) => {
        newman.run({
            collection: path.join(root, 'postman', 'Reading_Tracker_API.postman_collection.json'),
            environment,
            reporters: ['cli', 'json', 'junit'],
            reporter: {
                json: { export: path.join(reportsDir, 'newman-report.json') },
                junit: { export: path.join(reportsDir, 'newman-report.xml') }
            },
            timeoutRequest: 5000,
            timeoutScript: 5000
        }, (error, result) => {
            if (error) reject(error);
            else resolve(result);
        });
    });

    await new Promise(resolve => server.close(resolve));

    const stats = summary.run.stats;
    const failures = summary.run.failures || [];
    console.log('\nAPI test summary:');
    console.log(`  Requests:   ${stats.requests.total}`);
    console.log(`  Assertions: ${stats.assertions.total}`);
    console.log(`  Failed:     ${failures.length}`);

    if (failures.length > 0 || stats.assertions.failed > 0 || stats.requests.failed > 0) {
        process.exitCode = 1;
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
