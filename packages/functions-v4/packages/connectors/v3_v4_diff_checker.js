const fetch = require('node-fetch');
const _ = require('lodash');
const diff = require('deep-object-diff').diff;

const connectorType = 'bigcommerce';
const connectorEndpoint = 'report';

const urlV3 = `http://localhost:5100/power-my-analytics/us-central1/connectors-${connectorType}-${connectorEndpoint}?organizationId=LythOlpWZHzQFv6XPeRV&accountId=bigcommerce-ucbn4v4rq9&start=2023-03-25&end=2023-04-23&fields=condition%2Cname%2Cprice%2Creviews_count%2Csku%2Ctotal_sold&connector=bigcommerce&source=google_data_studio`;
const urlV4 = `http://localhost:5000/power-my-analytics/us-central1/connectors-${connectorType}-http/${connectorEndpoint}?organizationId=LythOlpWZHzQFv6XPeRV&accountId=bigcommerce-ucbn4v4rq9&start=2023-03-25&end=2023-04-23&fields=condition%2Cname%2Cprice%2Creviews_count%2Csku%2Ctotal_sold&connector=bigcommerce&source=google_data_studio`;

const headers = {
    'Authorization': 'Bearer 126ea239-8845-44ec-9369-60b87cd8ec71',
    'Content-Type': 'application/json'
};

const body = {
    "config": {
        "organizationId": "LythOlpWZHzQFv6XPeRV",
        "accountId": "bigcommerce-ucbn4v4rq9",
        "status": "Completed,Pending"
    }
};

Promise.all([
    fetch(urlV3, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body)
    }),
    fetch(urlV4, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body)
    })
])
    .then(responses => Promise.all(responses.map(res => res.json())))
    .then(jsonResponses => {
        const response1Data = jsonResponses[0].data;
        const response2Data = jsonResponses[1].data;
        const response1Schema = jsonResponses[0].schema;
        const response2Schema = jsonResponses[1].schema;

        const dataDifferences = diff(response1Data, response2Data);
        if (dataDifferences) {
            console.log('Data fields do not match.');
            console.log(dataDifferences);
        } else {
            console.log('Data fields match!');
        }

        const schemaDifferences = diff(response1Schema, response2Schema);
        if (schemaDifferences) {
            console.log('Schema fields do not match.');
            console.log(schemaDifferences);
        } else {
            console.log('Schema fields match!');
        }
    })
    .catch(error => {
        console.error(`Error: ${error.message}`);
    });