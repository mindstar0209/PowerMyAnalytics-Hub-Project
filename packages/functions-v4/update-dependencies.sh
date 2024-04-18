#rm -rf node_modules **/node_modules

REJECT=node-fetch,faker,simple-oauth2,@types/simple-oauth2,typescript,soap,esbuild,yauzl,firebase-admin,@firebase/database-types
npx npm-check-updates --cwd . -u --reject $REJECT
npx npm-check-updates --cwd packages/_deploy -u --reject $REJECT
npx npm-check-updates --cwd packages/aggregators -u --reject $REJECT
npx npm-check-updates --cwd packages/background -u --reject $REJECT
npx npm-check-updates --cwd packages/core -u --reject $REJECT
npx npm-check-updates --cwd packages/database -u --reject $REJECT
npx npm-check-updates --cwd packages/encryption -u --reject $REJECT
npx npm-check-updates --cwd packages/http -u --reject $REJECT
npx npm-check-updates --cwd packages/logs -u --reject $REJECT
npx npm-check-updates --cwd packages/monitoring -u --reject $REJECT
npx npm-check-updates --cwd packages/shared -u --reject $REJECT
npx npm-check-updates --cwd packages/templates -u --reject $REJECT
npx npm-check-updates --cwd packages/warehouse -u --reject $REJECT
npx npm-check-updates --cwd packages/utils/zip -u --reject $REJECT
npx npm-check-updates --cwd packages/utils/backfill -u --reject $REJECT
npx npm-check-updates --cwd packages/utils/stream -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/adroll -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/amazon -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/amazonmws -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/applesearchads -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/base -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/bigcommerce -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/campaignmonitor -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/cartstack -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/criteo -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/dummy -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/ebay -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/facebook -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/google -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/hubspot -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/mailchimp -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/microsoft -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/outbrain -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/pinterest -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/quora -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/shareasale -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/shipstation -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/shopify -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/snapchat -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/taboola -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/thetradedesk -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/tiktok -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/twitter -u --reject $REJECT
npx npm-check-updates --cwd packages/connectors/woocommerce -u --reject $REJECT

npm install