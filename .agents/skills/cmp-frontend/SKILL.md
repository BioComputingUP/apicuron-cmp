---
name: cmp-frontend
description: Development guidelines for the apicuron-cmp Angular 14 frontend, consent widget component library, and Web Component target.
---

# CMP Frontend Development Guidelines

This skill provides guidelines for working on the `frontend` directory of the APICURON Consent Management Platform (apicuron-cmp).

## 1. Node Version Requirement
**Always** ensure you are using the correct Node.js version before running any scripts.
- The required Node version is `lts/gallium` (Node.js 16).
- It is specified in `/frontend/.nvmrc`. Use `nvm use` when operating in this directory.

## 2. Technology Stack
- **Framework:** Angular 14.2
- **Styling:** Tailwind CSS
- **Structure:**
  - `apicuron-consent`: The core Angular component library.
  - `apicuron-consent-wc`: A Web Component (Custom Element) wrapper built using `@angular/elements`.
  - `src/app`: The demo application demonstrating usage of the library.

## 3. Testing (Ignored)
- Frontend tests are **not yet written**. Do not generate or address frontend test coverage at this time.

## 4. Scripts & Build
There are specific package.json scripts tailored for the library vs. the Web Component:
- **Build Library:** `npm run build:lib` (Runs ng build and tailwind compiler)
- **Build Web Component:** `npm run build:wc` (Builds the library, then the web component, and runs node build script)
- **Watch Library:** `npm run watch:lib`
- **Watch App (Demo):** `npm run watch:app`

## 5. Development Flow
When making changes to the UI or consent logic, ensure changes are correctly reflected in both the standard Angular library and the Web Component target. The UI must effectively allow users to explicitly offer or withdraw consent.
