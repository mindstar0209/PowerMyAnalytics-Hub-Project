#rm -rf node_modules **/node_modules
rm package-lock.json


# node-fetch: v3 moved to esm, firebase requires cjs
# faker: the creator got angry, and published a new version that breaks the package
# simple-oauth2,@types/simple-oauth2: didn't build out of the box, and if it ain't broke, don't fix it
# typescript: The Angular Compiler requires TypeScript >=4.8.2 and <4.9.0
# zone.js: zone.js@"~0.11.4 || ~0.12.0 || ~0.13.0" from @angular/core@15.2.10
REJECT=node-fetch,faker,simple-oauth2,@types/simple-oauth2,typescript,zone.js,firebase-admin
REJECT_ANGULAR=@angular/cli,@angular/compiler-cli,@angular/animations,@angular/cdk,@angular/common,@angular/compiler,@angular/core,@angular/fire,@angular/forms,@angular/material,@angular/platform-browser,@angular/platform-browser-dynamic,@angular/router,@angular/service-worker
REJECT_ANGULAR_DEVKIT=@angular-devkit/core,@angular-devkit/build-angular,@angular-devkit/architect,@angular-devkit/build-angular,@angular-devkit/schematics
REJECT_ANGULAR_ESLINT=@angular-eslint/builder,@angular-eslint/eslint-plugin,@angular-eslint/eslint-plugin-template,@angular-eslint/schematics,@angular-eslint/template-parser
REJECT_NGNEAT=@ngneat/transloco,@ngneat/transloco-messageformat
REJECT_NGXS=@ngxs/form-plugin,@ngxs/router-plugin,@ngxs/store,@ngxs/logger-plugin
REJECT_WEBSITE=lodash,rxjs
npx ncu --cwd . -u --reject $REJECT
npx ncu --cwd packages/website -u --reject $REJECT,$REJECT_ANGULAR,$REJECT_ANGULAR_DEVKIT,$REJECT_ANGULAR_ESLINT,$REJECT_NGNEAT,$REJECT_NGXS,$REJECT_WEBSITE
npx ncu --cwd packages/sheets -u --reject $REJECT,$REJECT_ANGULAR,$REJECT_ANGULAR_DEVKIT,$REJECT_ANGULAR_ESLINT,$REJECT_NGXS,$REJECT_WEBSITE
npx ncu --cwd packages/shared -u --reject $REJECT
npm install --legacy-peer-deps