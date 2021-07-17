# Ideas

We need two core packages:

- @pma/functions/core
- @pma/functions/tasker

Then, every data source should be a package (@pma/functions/connectors/google), 
which may contain multiple connectors, like `gmb`, `analytics`, etc...

Template tester should be a single external function -
It should get the list of connectors, and run the one relevant for that minute `@pma/functions/template-tester`


PMA/
  package.json
  - packages/
    - backend/
      package.json
      packages/
        - core/
        - tasker/
        - connectors/
          - google/
          - bing/

    - shared/
      package.json

    - frontend/
      package.json

- @pma/core
- @pma/connectors/google
- @pma/connectors/bing

{
  "name": "medflyt",
  "version": "1.0.0",
  "private": true,
  "workspaces": [
    "packages/**"
  ],
  "engines": {
    "node": "v16.4.0"
  }
}
