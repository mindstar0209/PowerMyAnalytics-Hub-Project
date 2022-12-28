#rm -rf node_modules **/node_modules
rm package-lock.json


# node-fetch: v3 moved to esm, firebase requires cjs
# faker: the creator got angry, and published a new version that breaks the package
# simple-oauth2,@types/simple-oauth2: didn't build out of the box, and if it ain't broke, don't fix it
# typescript: The Angular Compiler requires TypeScript >=4.8.2 and <4.9.0
REJECT=node-fetch,faker,simple-oauth2,@types/simple-oauth2,typescript
npx ncu --cwd . -u --reject $REJECT
npx ncu --cwd packages/website -u --reject $REJECT
npx ncu --cwd packages/sheets -u --reject $REJECT
npx ncu --cwd packages/shared -u --reject $REJECT
npm install