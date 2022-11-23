// This postinstall script removes the word "default" from the office js helpers.

const fs = require('fs');
const glob = require('glob');

const cwd = process.cwd();
if (cwd.endsWith('sheets') || cwd.endsWith('website')) {


  console.log('Post install ...');

  glob('**/node_modules/@microsoft/office-js-helpers/dist/office.helpers.d.ts', (err, matches) => {
    if (err) {
      console.error(err);
      return;
    }

    for (const f of matches) {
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
    }

    console.log('Office JS Postinstall ran');
  });
}