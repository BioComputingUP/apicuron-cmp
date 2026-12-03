# Changelog

## [1.0.0](https://github.com/BioComputingUP/apicuron-cmp/compare/v0.1.0...v1.0.0) (2026-12-02)


### ⚠ BREAKING CHANGES

* API routes moved under /api (e.g. /api/consent/grant), the ORCID redirect URI is now <server>/api/orcid/oauth/callback, the widget's default API URL is <script origin>/api/, the prod service and volume are renamed to server / server-data, and API_URL, BACKEND_PORT and DASHBOARD_PORT (prod) are replaced by SERVER_PORT.

### Features

* feat:  ([0aafdf0](https://github.com/BioComputingUP/apicuron-cmp/commit/0aafdf0e108a9bb3f1eb15d9d9f673b907e677cc))
* add clause CRUD traceability to admin accounts ([8c92079](https://github.com/BioComputingUP/apicuron-cmp/commit/8c92079d4c1b8fbb4353b1da4c74b02a20bce514))
* add create-admin cli command ([e03e9aa](https://github.com/BioComputingUP/apicuron-cmp/commit/e03e9aa86aea6d124f4992771b3bda2d1cf53cf6))
* Add database module for SQLite & Drizzle ORM as a ReadModel ([e906428](https://github.com/BioComputingUP/apicuron-cmp/commit/e906428f7821e6183c05d72876f2e607979330a8))
* add fetch consent state in API. ([588d6de](https://github.com/BioComputingUP/apicuron-cmp/commit/588d6deb9d0d8324516804670445cc97ff44f11e))
* add fetch consent state logic to API client ([539d5e6](https://github.com/BioComputingUP/apicuron-cmp/commit/539d5e675b3b607a9aedb92c758a6450ba705da1))
* add orcid validation to grant/revoke actions on clause model ([77712b5](https://github.com/BioComputingUP/apicuron-cmp/commit/77712b5e1db483f2e67be366abb7b6fc231c99a3))
* add the possibility to disable & prefill the orcid input ([3a1d492](https://github.com/BioComputingUP/apicuron-cmp/commit/3a1d492a0319078f4be65d1539b561b163545bca))
* **admin-auth:** add needs-setup endpoint for initial configuration ([7eb104c](https://github.com/BioComputingUP/apicuron-cmp/commit/7eb104c57a638388d03d361d10c12ac5bb4020b8))
* align CMP with settled decisions (webhooks, consent ACL, widget ([3d10055](https://github.com/BioComputingUP/apicuron-cmp/commit/3d10055c9d6630605ee9883072616d7aedb6a20e))
* containerized dashboard ([d8201e4](https://github.com/BioComputingUP/apicuron-cmp/commit/d8201e435a13da9f5d3b1737c3e4b18454b6ad1d))
* create auth service skill ([6ccd155](https://github.com/BioComputingUP/apicuron-cmp/commit/6ccd1557f3d7483c6bf57cf20837a34377b0dacd))
* **dashboard:** refactor login, add initial setup flow, and dockerize ([db973a3](https://github.com/BioComputingUP/apicuron-cmp/commit/db973a37f2e1fe7cc96810500efce349209aab38))
* implement overview, clauses and users page. organize the dashboard ([e719ab6](https://github.com/BioComputingUP/apicuron-cmp/commit/e719ab6999312c9a205af447f5465fbaae3068d3))
* Implement user consent retrieval and permission listing endpoints ([56b5875](https://github.com/BioComputingUP/apicuron-cmp/commit/56b58759d8ebd303ec34e1b6c8a11b46ef16bbee))
* modify watch:app script to serve the application concurrently ([686ff50](https://github.com/BioComputingUP/apicuron-cmp/commit/686ff5089cf8b2a6fa92f02a4993128e968f8828))
* **nestjs-kurrent:** add projector ([6119262](https://github.com/BioComputingUP/apicuron-cmp/commit/61192625e368e02133dfc6196951bae030a0d710))
* **oauth-widget:** initial implementation and refactorings. With backend ([4a0f6e9](https://github.com/BioComputingUP/apicuron-cmp/commit/4a0f6e9e169b72f576a0119d7f6f63bfc65a4f40))
* setup inital dashbaord UI and login with tailwind ([fd5a813](https://github.com/BioComputingUP/apicuron-cmp/commit/fd5a813b2f47f3de71e398fd7b204462b6e31628))
* ship the API and dashboard as one server image, API under /api ([b4522d1](https://github.com/BioComputingUP/apicuron-cmp/commit/b4522d153f6d65b1320aaec9006d6c354873faa2))
* unify jwt auth mechanism for both admin and orcid users. ([6e9268e](https://github.com/BioComputingUP/apicuron-cmp/commit/6e9268e7e11239daca29bb32e8402fd1c3dd3d81))
* Update Apicuron Consent Widget integration ([dc39b04](https://github.com/BioComputingUP/apicuron-cmp/commit/dc39b049b7a3cae8651a5f99d7576149f916d03e))
* Widget triggers fetch consent state after user is set and prefills consent state ([539d5e6](https://github.com/BioComputingUP/apicuron-cmp/commit/539d5e675b3b607a9aedb92c758a6450ba705da1))


### Bug fixes

* add exports field to apicuron-consent package.json for styles ([686ff50](https://github.com/BioComputingUP/apicuron-cmp/commit/686ff5089cf8b2a6fa92f02a4993128e968f8828))
* **api:** honour DB_FILE_PATH when configuring the database ([6e058df](https://github.com/BioComputingUP/apicuron-cmp/commit/6e058dfca9009ac14f1422037067620931e667e2))
* **clause-projector:** handle duplicate consent decisions to avoid ([8501560](https://github.com/BioComputingUP/apicuron-cmp/commit/8501560ba46035de8bd7ca21d7767c050bb51e10))
* **clauses-page:** add timeout delay to wait for the catch-up ([c365708](https://github.com/BioComputingUP/apicuron-cmp/commit/c365708618a99789d0e775aab164f1a77fcd763d))
* **consent-lib:** installation and paths link to lib on tsconfig ([434ff9e](https://github.com/BioComputingUP/apicuron-cmp/commit/434ff9e4a14aab4a51002c16c1de42d695e1be35))
* **consent-lib:** installation and paths link to lib on tsconfig ([a98d96a](https://github.com/BioComputingUP/apicuron-cmp/commit/a98d96a2d3bb95786c9f122e96b03d7c32e0793e))
* **dashboard-auth:** isLoggedIn calls the backend instead of checking if ([7fd6587](https://github.com/BioComputingUP/apicuron-cmp/commit/7fd6587000369ab71e10d2858ebb1f43fba34fa8))
* Database schema remove unique constraints ([588d6de](https://github.com/BioComputingUP/apicuron-cmp/commit/588d6deb9d0d8324516804670445cc97ff44f11e))
* **orcid-input:** Prevent error caused by ngClass attempting to add a class to ng container, now replaced by a div ([028cbc9](https://github.com/BioComputingUP/apicuron-cmp/commit/028cbc9a589cea2c45d1018e299efb736c5e3873))
* Projection review and additional documentation ([bad17f8](https://github.com/BioComputingUP/apicuron-cmp/commit/bad17f84e870465b8b981c7c085061e7987ca41c))
* **scripts:** Update watch:app script to use npm start ([8d931eb](https://github.com/BioComputingUP/apicuron-cmp/commit/8d931eb24cb7592b73955d9a9bd4b4234bf849e4))
* serialization bug in getUserClauseDecisionStatus on the consent ([2a79dfc](https://github.com/BioComputingUP/apicuron-cmp/commit/2a79dfc5d53ba2ab7c7ed27d4c47c0db27f85fc5))
* **ubscription-manager:** refactor, extract stream-subscription class ([4133521](https://github.com/BioComputingUP/apicuron-cmp/commit/4133521123906eb79666c854f510ecf761fd6c1f))
* **upcaster:** minor change on typescript types on upcaster register ([41ce1f3](https://github.com/BioComputingUP/apicuron-cmp/commit/41ce1f3e0805a3a7d541592b13454a89720874fa))


### Documentation

* create initial version of documentation on README.md ([0825ac8](https://github.com/BioComputingUP/apicuron-cmp/commit/0825ac8a93b2f06455c6be6a660610dd204273c0))
