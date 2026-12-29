# ShopAlpha — Updated E-Commerce Store (v2.1)

A local full-stack e-commerce demo built with Node.js, Express, SQLite, and vanilla JavaScript.

## What's updated
- Replaced the eight cartoon SVG product illustrations with bundled, realistic-looking studio product photos (JPG).
- Updated the product seed data to use the JPG assets.
- Added a startup migration that also updates image paths in an existing `store.db`.
- Adjusted product cards and the product-detail view to display the photographs without cropping.
- Kept the existing catalogue, search, category filters, cart, account login/registration, checkout, stock updates, and order history.

## Requirements
- **Node.js 22 LTS** (recommended for this project because `better-sqlite3` uses a native binary).
- npm (installed with Node.js).

## Run on Windows PowerShell
1. Extract the ZIP.
2. Open PowerShell in the `CodeAlpha_EcommerceStore-v2` folder (the same folder that contains `package.json`).
3. Check Node and npm:
   ```powershell
   node -v
   npm.cmd -v
   ```
   If `npm.cmd` is not found but Node.js is installed in the default location, run:
   ```powershell
   $env:Path += ";C:\Program Files\nodejs"
   ```
4. Install dependencies:
   ```powershell
   npm.cmd install
   ```
5. Start the server:
   ```powershell
   npm.cmd start
   ```
6. Open **http://localhost:3001** in your browser.

If PowerShell blocks `npm.ps1`, use `npm.cmd` exactly as shown above. Do not type the `>>` prompt characters.

## Notes
- Product photos are AI-generated illustrative demo assets, not photographs of a specific retail SKU or a guarantee of the product's exact specifications.
- The app is a learning/demo project. It does not process real payments.
- SQLite creates `store.db` on first run. The database is local and should not be included in a source-code submission.
- If a server is already using port 3001, close that process or start with `$env:PORT = "3004"` and visit `http://localhost:3004`.
- Avoid `npm audit fix --force` unless you have reviewed potential breaking dependency changes.
