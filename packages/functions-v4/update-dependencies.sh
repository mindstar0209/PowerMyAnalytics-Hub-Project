#rm -rf node_modules **/node_modules

REJECT=node-fetch,faker,simple-oauth2,@types/simple-oauth2,typescript,soap,esbuild
npx npm-check-updates --cwd . -u --reject $REJECT
npx npm-check-updates --cwd packages/_deploy -u --reject $REJECT
npx npm-check-updates --cwd packages/core -u --reject $REJECT
npx npm-check-updates --cwd packages/database -u --reject $REJECT
npx npm-check-updates --cwd packages/encryption -u --reject $REJECT
npx npm-check-updates --cwd packages/http -u --reject $REJECT
npx npm-check-updates --cwd packages/logs -u --reject $REJECT
npx npm-check-updates --cwd packages/monitoring -u --reject $REJECT
npx npm-check-updates --cwd packages/shared -u --reject $REJECT
npx npm-check-updates --cwd packages/templates -u --reject $REJECT
npx npm-check-updates --cwd packages/warehouse -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/adroll -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/base -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/criteo -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/dummy -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/mailchimp -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/microsoft -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/pinterest -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/shareasale -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/shopify -u --reject $REJECT

npm install