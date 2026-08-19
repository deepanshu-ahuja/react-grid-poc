# React Grid Lab

React grid POC with a Vite client and an Express + MongoDB API. The UI is organized by library: choose MUI Data Grid or AG Grid Community first, then open that library's client-side or server-side implementation.

For complete installation and startup instructions, see [LOCAL_SETUP.md](./LOCAL_SETUP.md).

For the grid adapter boundary and version-upgrade approach, see [GRID_ARCHITECTURE.md](./GRID_ARCHITECTURE.md).

## Current POC data flow

- **Client-side grids** call `useEmployees()` and fetch all employees once from `GET /api/client-grids/employees`. Filtering, sorting, and pagination then happen in the browser.
- **MUI server grid** uses MUI's `paginationMode="server"`, `sortingMode="server"`, and `filterMode="server"`. Its controlled models are translated and fetched with TanStack Query.
- **AG infinite grid** uses AG Grid Community's Infinite Row Model. Its block callback translates AG sort/filter models and calls the API service directly; AG Grid owns the block cache.
- Both server adapters call `POST /api/server-grids/employees/query`; Express validates a library-neutral request and MongoDB performs search, filters, sort, count, skip, and limit.
- Server-grid row checkboxes remain native. A dropdown changes the header checkbox between **Current page**, **Filtered results**, and **All records**. Filtered/all scopes use include/exclude state so unloaded pages are represented correctly.
- Checkbox changes are local React state and do not make API requests. **Apply status** sends one request containing the selection state and relevant backend query.
- Server grids can export the loaded page locally, export selected unloaded rows through Express, download a CSV template or ready-to-upload sample, and upload validated CSV rows through the existing bulk-import API.
- The original `src/data/employees.json` remains available. Set `VITE_GRID_DATA_SOURCE=json` in `.env` to use it instead of the API.
- The **Backend CRUD** button uses real HTTP requests to the Express API for create, lookup, update, and delete operations.
- The CRUD hooks use separate detail keys and invalidate the API-backed grid after mutations. The JSON-backed cache remains independent.
- Each of the four grid views automatically restores and debounces saves for global search, supported column layout, filters, sorting, pagination, and other durable view settings. Selections and row caches are never persisted.

The API namespaces are intentionally separate:

| Purpose | Route namespace | Behavior |
| --- | --- | --- |
| Client-side grids | `/api/client-grids` | Fetch all rows once |
| Server-side grids | `/api/server-grids` | Query one filtered/sorted page or block at a time |
| CRUD operations | `/api/employees` | Create, read, update, and delete records |
| Grid preferences | `/api/grid-preferences` | Save, load, or reset one versioned view per user/grid |

```bash
npm install
npm run dev
```

## Choose how to run MongoDB

Docker is optional. It was included only because it starts an isolated local MongoDB without installing MongoDB directly on the computer.

### Option 1: MongoDB installed locally

Start your local MongoDB service, then use the default connection:

```text
mongodb://localhost:27017/grid-lab
```

### Option 2: MongoDB Atlas

Create `.env` and add the Atlas connection string:

```env
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@YOUR_CLUSTER/grid-lab
```

Keep `.env` private; it is excluded by `.gitignore`.

### Option 3: Docker

```bash
docker compose up -d
```

After MongoDB is available using any option, seed it and start Express:

```bash
npm run db:seed
npm run dev:server
```

The API runs at `http://localhost:4000`; the Vite UI runs separately with `npm run dev`. Copy `.env.example` to `.env` only when you need to override the defaults.

Useful commands:

- `npm run build` — compile the client and server
- `npm run dev:server` — run the API with file watching
- `npm run start:server` — run the compiled API
- `npm run db:seed` — replace employee data with the sample dataset
- `npm run lint` — lint client and server code

## Grid query API

For the current fetch-once/client-side grid:

```bash
curl http://localhost:4000/api/client-grids/employees
```

This returns `{ "rows": [...], "total": 24 }`.

For both server-side grid implementations:

`POST /api/server-grids/employees/query`

```json
{
  "page": 0,
  "pageSize": 10,
  "search": "engineer",
  "sort": [
    { "field": "salary", "direction": "desc" }
  ],
  "filters": [
    { "field": "status", "operator": "equals", "value": "Active" },
    { "field": "salary", "operator": "greaterThanOrEqual", "value": 90000 }
  ],
  "filterGroups": []
}
```

Response:

```json
{
  "rows": [],
  "total": 12,
  "page": 0,
  "pageSize": 10,
  "pageCount": 2
}
```

Supported operators are `equals`, `notEqual`, `contains`, `notContains`, `startsWith`, `endsWith`, `greaterThan`, `greaterThanOrEqual`, `lessThan`, `lessThanOrEqual`, `between`, `in`, `isEmpty`, and `isNotEmpty`. `filterGroups` preserve AND/OR compound filters. Request fields and operators are allowlisted and validated before a Mongo query is built.

## CRUD API

### Create an employee

`POST /api/employees`

```json
{
  "name": "Sam Taylor",
  "email": "sam@gridlab.dev",
  "department": "Engineering",
  "role": "Platform Engineer",
  "location": "Bengaluru",
  "salary": 115000,
  "startDate": "2026-08-18",
  "status": "Active"
}
```

The server generates the numeric `id`. A duplicate email returns HTTP `409`.

### Get one employee

```http
GET /api/employees/25
```

### Replace the complete employee

`PUT /api/employees/25` expects every employee field, using the same body as `POST`. Use this only when replacing the full resource.

### Update selected fields

`PATCH /api/employees/25`

```json
{
  "salary": 125000,
  "status": "On leave"
}
```

### Delete an employee

```http
DELETE /api/employees/25
```

A successful deletion returns HTTP `204`. Updating, reading, or deleting a missing ID returns HTTP `404`. Every create and update body is validated before it reaches Mongoose.

## Cross-page selection API

`POST /api/server-grids/employees/selection/resolve`

An `include` selection means only the supplied IDs are selected. An `exclude` selection means every row matching the current query is selected except the supplied IDs. This supports “select all matching results,” even when most matching records are not loaded in the browser.

This resolver is retained as an optional validation/debug endpoint. The grid UI does not call it after checkbox changes. Production bulk endpoints should accept the same selection and query in the single request that performs the actual operation.

```json
{
  "mode": "exclude",
  "ids": [4, 7],
  "query": {
    "search": "",
    "sort": [],
    "filters": [
      { "field": "department", "operator": "equals", "value": "Engineering" }
    ],
    "filterGroups": []
  }
}
```

## Server-grid selection actions

Checkbox clicks do not call these routes. They are called only after the user requests an operation.

### Change status for the selection

`PATCH /api/server-grids/employees/selection/status`

```json
{
  "selection": { "mode": "exclude", "ids": [7, 12] },
  "query": {
    "search": "engineer",
    "sort": [],
    "filters": [
      { "field": "status", "operator": "equals", "value": "Active" }
    ],
    "filterGroups": []
  },
  "status": "On leave"
}
```

This updates every filtered employee except IDs 7 and 12. Current-page selection uses `mode: "include"` with explicit IDs. All-record selection uses `mode: "exclude"` with an empty query.

### Export the selection

`POST /api/server-grids/employees/selection/export` accepts the same `selection` and `query` fields and returns a CSV attachment. The server resolves the selection because filtered/all rows may not be loaded in the browser. This POC limits a selected export to 10,000 employees.

Other server-grid actions:

- **Export page** creates CSV from the currently loaded page; no API call is required.
- **CSV template** downloads `public/employee-import-template.csv`.
- **Sample CSV** downloads `public/employee-import-sample.csv`, containing three employees ready for a bulk-create test.
- **Upload CSV** calls `POST /api/employees/bulk`, validates every row, inserts it into MongoDB, and refreshes both server grids.

## Community versus enterprise

This POC does not install or use AG Grid Enterprise. AG Grid Community's Infinite Row Model requests row blocks from the API and supports backend search, filters, sorting, and pagination. Enterprise later adds its differently named Server-Side Row Model and advanced grouping/pivoting, but the backend's library-neutral query contract can remain the same. MUI Data Grid Community uses its server pagination, sorting, and filtering modes.

## Saved grid preferences

The UI automatically saves each grid independently under one of these keys:

- `employees-mui-client`
- `employees-mui-server`
- `employees-ag-client`
- `employees-ag-server`

`GET /api/grid-preferences/:gridKey` restores a view, `PUT` saves it, and `DELETE` powers **Reset view**. MongoDB stores a versioned and size-limited state envelope for the current user. The POC sends `x-demo-user-id: demo-user`; production authentication should supply the user identity instead.

Persisted state includes global search and each free grid library's supported column layout, filters, sorting, pagination, and related durable UI state. Row selections, employee data, and AG row-block caches are intentionally excluded.

Both AG views include a Community-compatible toolbar with **Columns**, **Reset columns**, and **Clear filters**. Column visibility changes, header drag order, resizing, pinning, sorting, filtering, and pagination feed AG's Grid State and are autosaved. MUI's built-in toolbar exposes its supported Columns, Filters, Density, and Export controls; those durable view settings are also autosaved.

## Structure

- `src/data` — fake JSON data
- `src/services` — async API boundary
- `src/hooks` — TanStack Query hooks and keys
- `src/grids/mui` — MUI client grid, server grid, and query translator
- `src/grids/ag-grid` — AG client grid, server grid, and query translator
- `src/grids/shared` — grid-neutral contracts, selection helpers, and employee column metadata
- `src/grid-preferences` — preference contracts, API calls, autosave hook, and reset/status UI
- `src/pages` — separate client-grid and server-grid workspaces
- `src/components` — shared UI
- `src/types` — domain types
- `server/controllers` — HTTP request handlers
- `server/schemas` — validated, library-neutral grid contracts
- `server/services` — safe Mongo query and selection logic
- `server/models` — Mongoose models and indexes
