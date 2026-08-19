import { apiRequest } from '../services/httpClient'
import type {
  GridPreferenceKey,
  GridPreferenceResponse,
  GridPreferenceState,
} from './gridPreferenceContract'

// Authentication is not part of this POC. The backend replaces this header
// with request.user.id when real authentication is introduced.
const demoUserHeaders = { 'x-demo-user-id': 'demo-user' }

export const gridPreferenceApi = {
  get: (gridKey: GridPreferenceKey) => apiRequest<GridPreferenceResponse>(
    `/api/grid-preferences/${gridKey}`,
    { headers: demoUserHeaders },
  ),
  save: (gridKey: GridPreferenceKey, state: GridPreferenceState) => apiRequest<GridPreferenceResponse>(
    `/api/grid-preferences/${gridKey}`,
    {
      method: 'PUT',
      headers: demoUserHeaders,
      body: JSON.stringify({ schemaVersion: 1, state }),
    },
  ),
  remove: (gridKey: GridPreferenceKey) => apiRequest<void>(
    `/api/grid-preferences/${gridKey}`,
    { method: 'DELETE', headers: demoUserHeaders },
  ),
}
