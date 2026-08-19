# Grid architecture and upgrade boundary

This POC keeps MUI Data Grid and AG Grid replaceable without building a large generic grid framework.

## Library-first organization

- `src/grids/mui` contains the MUI client grid, server grid, and MUI-to-API query adapter.
- `src/grids/ag-grid` contains the AG client grid, server grid, and AG-to-API query adapter.
- `src/grids/shared` contains only domain metadata and library-neutral contracts used by both folders.
- `src/grids/clientGridRegistry.ts` and `src/grids/serverGridRegistry.ts` lazy-load the active demo adapter.
- `src/components/ClientGridActions.tsx` and `src/components/ServerGridActions.tsx` own library-independent bulk actions and CSV controls.

The UI follows the same hierarchy: choose **MUI Data Grid** or **AG Grid** first, then open that library's **Client-side** or **Server-side** implementation. A real project can copy one library folder instead of carrying both grid dependencies.

## Adapter-owned code

- `src/grids/mui/MuiClientEmployeeGrid.tsx` owns MUI client-side columns, selection, filtering, and pagination.
- `src/grids/mui/MuiServerEmployeeGrid.tsx` owns MUI controlled server pagination, sorting, filtering, and selection.
- `src/grids/ag-grid/AgClientEmployeeGrid.tsx` owns AG Grid's client-side configuration and Grid API synchronization.
- `src/grids/ag-grid/AgServerEmployeeGrid.tsx` owns AG Grid Community's Infinite Row Model datasource and selection behavior.
- `src/grids/ag-grid/AgGridViewToolbar.tsx` exposes Community-compatible column visibility, reset-column, and clear-filter controls in both AG views.

Library-specific event objects and APIs stay inside their adapter. Do not expose `GridApi`, `GridRowSelectionModel`, MUI filter models, or AG filter models to `App.tsx` or Express.

The client-side demo keeps separate selected-ID sets for MUI and AG Grid. Switching libraries does not make one library's selection appear in the other.

## Saved user views

Grid view preferences are stored separately from employee data:

- `src/grid-preferences` contains the typed API client, TanStack Query hook, debounced autosave, status/reset UI, and versioned preference envelope.
- `src/grids/mui/muiGridPreferenceAdapter.ts` keeps MUI's durable column, filter, sort, pagination, density, and scroll state.
- `src/grids/ag-grid/agGridPreferenceAdapter.ts` keeps AG's durable column, filter, sort, pagination, and side-panel state.
- `server/routes/grid-preference.routes.ts` exposes `GET`, `PUT`, and `DELETE /api/grid-preferences/:gridKey`.
- `server/models/grid-preference.model.ts` stores one record per user and grid key using a unique compound index.

Preferences autosave after a 750 ms debounce and are restored before the grid mounts. The payload is allowlisted by grid key, versioned, validated, and limited to 250 KB. **Reset view** deletes the MongoDB preference and remounts the adapter with defaults.

Row selections, employee rows, and loaded cache blocks are deliberately excluded. Selection may become unsafe after data changes, while grid caches must always be reconstructed from the current API data.

This POC uses an explicit `demo-user` request header because authentication is out of scope. Replace it with the authenticated `request.user.id` in a real application.

## Grid-neutral backend request

- `src/grids/shared/serverGridContract.ts` defines the request and include/exclude selection shapes understood by the frontend service layer.
- `src/grids/mui/muiServerQueryAdapter.ts` translates MUI models into that public request.
- `src/grids/ag-grid/agServerQueryAdapter.ts` translates AG models into the same request.
- `src/grids/shared/serverQueryAdapterUtils.ts` holds the domain-field allowlist and filter-value normalization shared by those translators.
- `server/schemas/grid-query.schema.ts` validates the neutral request before MongoDB query construction.

MUI calls `useQuery` declaratively. AG's Infinite Row Model requests blocks through `getRows` and calls the API service directly because AG Grid already owns the block cache. Both send the same payload shape to `POST /api/server-grids/employees/query`; Express does not import either grid library.

## Server selection and actions

- `src/hooks/useServerSelectionController.ts` owns the page/filtered/all header behavior without making HTTP calls.
- `src/components/ServerSelectionToolbar.tsx` renders the scope dropdown, selected count, and clear action.
- `src/components/ServerSelectionHeaderCheckbox.tsx` is reused by MUI and AG header adapters.
- `src/components/ServerGridActions.tsx` owns bulk status, page/selected export, CSV template/sample, and CSV upload controls.

Checkbox changes remain local. An action sends one request containing `selection` and the relevant neutral query:

- Current page uses `mode: "include"` with explicit selected IDs.
- Filtered results uses `mode: "exclude"`, the current backend query, and IDs manually excluded by the user.
- All records uses `mode: "exclude"`, an empty query, and IDs manually excluded by the user.

AG retains its standard row interaction: checkbox clicks are additive; an ordinary row click selects that row; Cmd/Ctrl/Shift provides desktop-style multi-row selection.

## Adding another grid library

1. Create a folder under `src/grids` containing separate client and server components.
2. Map `shared/employeeColumns.ts` to the library's native column types.
3. Translate its server filter/sort/pagination models to `ServerGridQuery` inside that folder.
4. Register the lazy components in the client and server registries.
5. Verify filtering, sorting, pagination, selection scopes, status actions, export, and CSV import.

Do not add optional server-mode flags to a client component. Client grids receive every row; server grids own request state and loaded blocks/pages.

## Version upgrade checklist

1. Upgrade one grid library and its required peer dependencies at a time.
2. Keep `package-lock.json` so the version is reproducible.
3. Run `npm run check`.
4. Verify client and server filtering, sorting, pagination, selection, and CSV actions for that library.
5. Keep compatibility changes inside the affected library folder unless the neutral domain contract genuinely changed.

If a major version changes its native selection or filter model, change its adapter—not the backend request contract.
