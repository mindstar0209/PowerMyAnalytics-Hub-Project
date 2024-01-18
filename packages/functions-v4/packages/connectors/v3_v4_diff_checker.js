const fetch = require('node-fetch');
const _ = require('lodash');
const diff = require('deep-object-diff').diff;

const connectorType = 'bigcommerce';
const connectorEndpoint = 'report';
const accountId = "bigcommerce-793jdx792l";

const urlV3 = `http://localhost:5100/power-my-analytics/us-central1/connectors-${connectorType}-${connectorEndpoint}?organizationId=LythOlpWZHzQFv6XPeRV&accountId=${accountId}&start=2023-03-25&end=2023-04-23&fields=condition%2Cname%2Cprice%2Creviews_count%2Csku%2Ctotal_sold&connector=bigcommerce&source=google_data_studio`;
const urlV4 = `http://localhost:5000/power-my-analytics/us-central1/connectors-${connectorType}-http/${connectorEndpoint}?organizationId=LythOlpWZHzQFv6XPeRV&accountId=${accountId}&start=2023-03-25&end=2023-04-23&fields=condition%2Cname%2Cprice%2Creviews_count%2Csku%2Ctotal_sold&connector=bigcommerce&source=google_data_studio`;

const headers = {
    'Authorization': 'Bearer 126ea239-8845-44ec-9369-60b87cd8ec71',
    'Content-Type': 'application/json'
};

const body = {
    "config": {
        "organizationId": "LythOlpWZHzQFv6XPeRV",
        "accountId": accountId,
        "status": "Completed,Pending"
    }
};

async function main() {
    const requests = [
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
    ];
    const responses = await Promise.all(requests);
    const [resV3, resV4] = await Promise.all(responses.map(res => res.json()));
    const {data: dataV3, schema: schemaV3} = resV3;
    const {data: dataV4, schema: schemaV4} = resV4;

    const dataDifferences = diff(dataV3, dataV4);
    if (dataDifferences) {
        console.log('Data fields do not match.');
        console.log(dataDifferences);
    } else {
        console.log('Data fields match!');
    }

    const schemaDifferences = diff(schemaV3, schemaV4);
    if (schemaDifferences) {
        console.log('Schema fields do not match.');
        console.log(schemaDifferences);
    } else {
        console.log('Schema fields match!');
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1)
    });