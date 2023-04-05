// import.js
// import {OrganizationDocument} from "../../types/organization";

const fs = require('fs');
const admin = require('firebase-admin');
const serviceAccount = require('../../../Downloads/power-my-analytics-d2295247ad5b.json');
const collectionName = 'organizations';
const documentId = 'aiLUrWoPxUePuUntjmoN';
// Initialize the Firebase app
admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
});
console.log('initiated');
// Download the collection
const downloadCollection = async (collectionName, documentId) => {
    const db = admin.firestore();
    console.log('after db');

    const snapshot = await db.collection(collectionName).get();
    console.log('after snapshot');

    const data = [];
    console.log('in download');

    snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() });
    });
    try {
        const db = admin.firestore();
        const docRef = db.collection(collectionName).doc(documentId);
        const doc = await docRef.get();
        console.log('4');
        if (!doc.exists) {
            console.log(`Document with ID "${documentId}" not found in the "${collectionName}" collection.`);
            return null;
        }

        return { id: doc.id, ...doc.data() };
    } catch (error) {
        console.error('Error fetching document by ID:', error);
        return null;
    }

    return data;
};

// Use the function to download the collection

// const orgID = this.afs.collection<OrganizationDocument>('organizations').doc(collectionName);

downloadCollection(collectionName, documentId).then((data) => {
    // Save the document data to a JSON file
    fs.writeFile(`../billing/${documentId}.json`, JSON.stringify(data, null, 2), (err) => {
        if (err) {
            console.error('Error writing document data to file:', err);
        } else {
            console.log(`Document "${documentId}" data saved to ../billing/${documentId}.json`);
        }
    });
})
    .catch((error) => {
        console.error('Error fetching document by ID:', error);
    }
).then((data) => {
        console.log(`Collection "${collectionName}" data:`, data);
    })
    .catch((error) => {
        console.error('Error downloading collection:', error);
    });

