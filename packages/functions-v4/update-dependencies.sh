#rm -rf node_modules **/node_modules

REJECT=node-fetch,faker,simple-oauth2,@types/simple-oauth2,typescript,soap,esbuild
npx ncu --cwd . -u --reject $REJECT
npx ncu --cwd packages/_deploy -u --reject $REJECT
npx ncu --cwd packages/core -u --reject $REJECT
npx ncu --cwd packages/database -u --reject $REJECT
npx ncu --cwd packages/encryption -u --reject $REJECT
npx ncu --cwd packages/http -u --reject $REJECT
npx ncu --cwd packages/logs -u --reject $REJECT
npx ncu --cwd packages/monitoring -u --reject $REJECT
npx ncu --cwd packages/shared -u --reject $REJECT
npx ncu --cwd packages/templates -u --reject $REJECT
npx ncu --cwd packages/warehouse -u --reject $REJECT
npx ncu --cwd packages/connectors/adroll -u --reject $REJECT
npx ncu --cwd packages/connectors/base -u --reject $REJECT
npx ncu --cwd packages/connectors/criteo -u --reject $REJECT
npx ncu --cwd packages/connectors/dummy -u --reject $REJECT
npx ncu --cwd packages/connectors/mailchimp -u --reject $REJECT
npx ncu --cwd packages/connectors/microsoft -u --reject $REJECT
npx ncu --cwd packages/connectors/pinterest -u --reject $REJECT
npx ncu --cwd packages/connectors/shareasale -u --reject $REJECT
npx ncu --cwd packages/connectors/shopify -u --reject $REJECT

npm install