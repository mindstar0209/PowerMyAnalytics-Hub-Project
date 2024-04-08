import {firestore} from '@pma-functions/core/src/firebase';
import {servicesInitFirebase} from '@pma-functions/core/src/services';
import {memoryLog} from '@pma/shared/utils/inspect/memory';

servicesInitFirebase(firestore());

const functionTarget = process.env.FUNCTION_TARGET;

memoryLog('Function target', functionTarget);

if (!functionTarget || functionTarget.startsWith('templates')) {
  Object.assign(module.exports, require('@pma-functions/templates'));
}
if (!functionTarget || functionTarget.startsWith('monitoring')) {
  Object.assign(module.exports, require('@pma-functions/monitoring'));
}
if (!functionTarget || functionTarget.startsWith('db')) {
  Object.assign(module.exports, require('@pma-functions/warehouse'));
}
// export * from '@pma-functions/aggregators';

// Includes multiple possible functions
Object.assign(module.exports, require('@pma-functions/background'));

module.exports.connectors = {};
if (!functionTarget || functionTarget.includes('adroll')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-adroll'));
}
if (!functionTarget || functionTarget.includes('criteo')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-criteo'));
}
if (!functionTarget || functionTarget.includes('dummy')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-dummy'));
}
if (!functionTarget || functionTarget.includes('mailchimp')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-mailchimp'));
}
if (!functionTarget || functionTarget.includes('microsoft')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-microsoft'));
}
if (!functionTarget || functionTarget.includes('pinterest')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-pinterest'));
}
if (!functionTarget || functionTarget.includes('shareasale')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-shareasale'));
}
if (!functionTarget || functionTarget.includes('shopify')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-shopify'));
}
if (!functionTarget || functionTarget.includes('cartstack')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-cartstack'));
}
if (!functionTarget || functionTarget.includes('ebay')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-ebay'));
}
if (!functionTarget || functionTarget.includes('shipstation')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-shipstation'));
}
if (!functionTarget || functionTarget.includes('bigcommerce')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-bigcommerce'));
}
if (!functionTarget || functionTarget.includes('outbrain')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-outbrain'));
}
if (!functionTarget || functionTarget.includes('woocommerce')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-woocommerce'));
}
if (!functionTarget || functionTarget.includes('tiktok')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-tiktok'));
}
if (!functionTarget || functionTarget.includes('quora')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-quora'));
}
if (!functionTarget || functionTarget.includes('google')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-google'));
}
if (!functionTarget || functionTarget.includes('campaignmonitor')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-campaignmonitor'));
}
if (!functionTarget || functionTarget.includes('taboola')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-taboola'));
}
if (!functionTarget || functionTarget.includes('amazonmws')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-amazonmws'));
}
if (!functionTarget || functionTarget.includes('twitter')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-twitter'));
}
if (!functionTarget || functionTarget.includes('amazon')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-amazon'));
}
if (!functionTarget || functionTarget.includes('snapchat')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-snapchat'));
}
if (!functionTarget || functionTarget.includes('applesearchads')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-applesearchads'));
}
if (!functionTarget || functionTarget.includes('facebook')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-facebook'));
}
if (!functionTarget || functionTarget.includes('hubspot')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-hubspot'));
}
if (!functionTarget || functionTarget.includes('thetradedesk')) {
  Object.assign(module.exports.connectors, require('@pma-functions/connectors-thetradedesk'));
}
