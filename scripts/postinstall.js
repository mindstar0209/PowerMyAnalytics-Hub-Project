// This postinstall script removes the word "default" from the office js helpers.

const fs = require('fs');
let f = 'node_modules/@microsoft/office-js-helpers/dist/office.helpers.d.ts';

if (!fs.existsSync('node_modules/@microsoft/office-js-helpers')) {
  f = '../../' + f;
}

fs.readFile(f, 'utf8', function (err, data) {
  if (err) {
    return console.log(err);
  }

  const result = data.replace('export default function stringify', 'export function stringify');

  fs.writeFile(f, result, 'utf8', function (err) {
    if (err) {
      return console.log(err);
    }
  });
});


console.log('Office JS Postinstall ran');