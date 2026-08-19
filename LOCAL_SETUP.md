# Local development setup

This guide explains how to run MongoDB, the Express API, and the Vite frontend locally on macOS.

## 1. Install project dependencies

From the project directory:

```bash
npm install
```

## 2. Install MongoDB locally

MongoDB must be running before seeding the database or starting the backend.

First check whether MongoDB is already installed:

```bash
mongod --version
brew list --versions | grep mongodb
brew services list | grep mongodb
```

If MongoDB 4.2 or newer is already installed, it is technically compatible with this project's Mongoose 8 dependency. However, compatibility does not mean the server release is still supported. MongoDB 5.0 reached end of life on October 31, 2024 and should be upgraded for ongoing use.

For a temporary local POC, an existing MongoDB 5.0 installation can be started with its installed formula name:

```bash
brew services start mongodb-community@5.0
```

If `brew services list` shows that MongoDB is already `started`, do not start it again. Continue to the seed step.

Do not point MongoDB 8 binaries directly at a MongoDB 5 data directory. MongoDB requires sequential in-place major upgrades: 5.0 to 6.0, then 6.0 to 7.0, then 7.0 to 8.0. If the old local databases are disposable, a clean MongoDB 8 installation is simpler. If they contain important data, back them up and follow the official upgrade procedures before replacing the old installation.

### Clean replacement of an old disposable MongoDB installation

If the old local databases are not needed, first inspect the service name:

```bash
brew services list | grep mongodb
```

Stop the old service using the exact name shown, for example:

```bash
brew services stop mongodb-community@5.0
```

Trust and install MongoDB 8:

```bash
brew trust --formula mongodb/brew/mongodb-community@8.0
brew trust --formula mongodb/brew/mongodb-community
brew trust --formula mongodb/brew/mongodb-database-tools
brew trust --formula mongodb/brew/mongodb-enterprise
brew install mongodb-community@8.0
```

Find the active Homebrew prefix:

```bash
brew --prefix
```

The architecture shown by an old `mongod --version` command may describe only that old binary. Use `brew --prefix`, not the old binary architecture, to identify the active Homebrew installation.

Do not automatically move the active Homebrew MongoDB directory after installing MongoDB 8. Homebrew's installation creates a fresh directory when needed. First try starting MongoDB 8. Only if its log explicitly reports an incompatible old data directory should that confirmed old directory be moved aside.

For an Intel Homebrew installation whose prefix is `/usr/local`, an old directory can be preserved with:

```bash
mv /usr/local/var/mongodb /usr/local/var/mongodb-v5-backup
mkdir -p /usr/local/var/mongodb
```

For an Apple Silicon Homebrew installation whose prefix is `/opt/homebrew`, the equivalent directory is `/opt/homebrew/var/mongodb`. Do not move either path unless it is confirmed to contain the old MongoDB 5 files and MongoDB 8 fails because of their storage format.

Start and verify MongoDB 8:

```bash
brew services start mongodb-community@8.0
mongod --version
mongosh --eval 'db.runCommand({ ping: 1 })'
```

### Fix Homebrew service error 78 after an old MongoDB installation

If `brew services list` shows MongoDB 8 with `error 78`, inspect `/opt/homebrew/var/log/mongodb/mongo.log`. When `/opt/homebrew/var/mongodb` contains old WiredTiger files from MongoDB 4 or 5 and that data is disposable, preserve it and create a clean directory:

```bash
brew services stop mongodb-community@8.0
mv /opt/homebrew/var/mongodb /opt/homebrew/var/mongodb-legacy-backup
mkdir -p /opt/homebrew/var/mongodb
brew services start mongodb-community@8.0
```

Then verify:

```bash
brew services list | grep mongodb
mongosh --eval 'db.runCommand({ ping: 1 })'
```

Do not use this reset procedure when the old databases contain information that must be retained; use MongoDB's supported sequential upgrade or backup/restore process instead.

After MongoDB 8 is working and you are certain the old databases are unnecessary, the renamed `mongodb-v5-backup` directory can be removed manually.

### New MongoDB installation

Install MongoDB Community Edition with Homebrew:

```bash
brew tap mongodb/brew
brew trust --formula mongodb/brew/mongodb-community@8.0
brew trust --formula mongodb/brew/mongodb-community
brew trust --formula mongodb/brew/mongodb-database-tools
brew trust --formula mongodb/brew/mongodb-enterprise
brew update
brew install mongodb-community@8.0
```

Recent Homebrew versions require explicit trust for non-Homebrew taps. The commands above trust MongoDB Community 8.0, the unversioned Community formula it cross-references, its required Database Tools dependency, and the Enterprise formula that Homebrew evaluates for conflict detection. Trusting the Enterprise formula does not install it. This remains narrower than trusting every current and future formula in the MongoDB tap.

This installation is required only once.

Official instructions: https://www.mongodb.com/docs/v8.0/tutorial/install-mongodb-on-os-x/

## 3. Start MongoDB

Start MongoDB as a background service:

```bash
brew services start mongodb-community@8.0
```

Verify that MongoDB is available:

```bash
mongosh
```

Exit the Mongo shell with:

```text
exit
```

The project uses this connection by default:

```env
MONGODB_URI=mongodb://localhost:27017/grid-lab
```

You do not need to create the `grid-lab` database manually. MongoDB creates it when the seed script inserts the initial records.

## 4. Seed the database

```bash
npm run db:seed
```

The seed command:

- connects to MongoDB;
- replaces the existing employee records;
- inserts the sample employees from `src/data/employees.json`;
- resets the numeric employee ID counter.

Warning: running the seed command removes existing employees in the configured database. Do not run it against production data.

## 5. Start the Express backend

```bash
npm run dev:server
```

The backend runs at:

```text
http://localhost:4000
```

Verify it in another terminal:

```bash
curl http://localhost:4000/api/health
```

Expected response:

```json
{"status":"ok"}
```

## 6. Start the Vite frontend

Open another terminal and run:

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

Use the **Backend CRUD** button in the page header to exercise the real Express and MongoDB create, lookup, update, and delete endpoints.

The **Client-side grids** screen fetches all employees once from `GET /api/client-grids/employees`, then works in the browser. The separate **Server-side grids** screen requests only the required MUI page or AG infinite block through `POST /api/server-grids/employees/query`; MongoDB handles its search, filters, sorting, and pagination. Checkbox state stays in React until **Apply status** or **Export selected** submits one selection-aware request. CSV upload uses `POST /api/employees/bulk`. CRUD remains under `/api/employees`.

Grid views are automatically stored in MongoDB through `/api/grid-preferences`. Change a filter, sort, page size, global search, or supported column setting; after the **View saved** indicator appears, reload or switch away and back to verify restoration. **Reset view** removes the saved preference. This POC uses the fixed `demo-user` identity until authentication is added.

To use the retained JSON fixture for only the client-side screen, add this to `.env` and restart Vite:

```env
VITE_GRID_DATA_SOURCE=json
```

## Optional: install MongoDB Compass

MongoDB Compass is an optional graphical database browser. It is separate from the MongoDB server and `mongosh`. Install the macOS application through Homebrew:

```bash
brew install --cask mongodb-compass
```

The `install_compass` script bundled with some MongoDB Server builds may fail on Apple Silicon because it expects a `python` executable or reports that only Intel is supported. The Homebrew cask avoids that legacy script.

Open Compass with:

```bash
open -a "MongoDB Compass"
```

After installation, connect Compass with:

```text
mongodb://localhost:27017
```

The application database is named `grid-lab`, and its employee collection appears after running `npm run db:seed`.

## Normal startup after initial installation

After MongoDB and the npm dependencies have been installed once, the normal startup sequence is:

```bash
brew services start mongodb-community@8.0
npm run dev:server
```

Then, in another terminal:

```bash
npm run dev
```

You only need to run `npm run db:seed` when the database is empty or you intentionally want to reset the sample data.

## Stop MongoDB

```bash
brew services stop mongodb-community@8.0
```

Use `Control+C` in the frontend and backend terminals to stop their development servers.

## MongoDB Atlas alternative

You can use MongoDB Atlas instead of installing MongoDB locally. Create a `.env` file in the project root:

```env
PORT=4000
CLIENT_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@YOUR_CLUSTER/grid-lab
```

Replace the placeholders with the Atlas credentials. The `.env` file is ignored by Git and must not be committed.

When using Atlas, you do not run the Homebrew MongoDB commands. Run only:

```bash
npm run db:seed
npm run dev:server
```

Then start the frontend in another terminal with `npm run dev`.

## Build and lint checks

```bash
npm run build
npm run lint
```

`npm run build` compiles both the Vite frontend and Express backend.
