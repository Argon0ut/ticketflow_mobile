import type { ApiClient } from './client';
import { HttpApiClient } from './http';
import { MockApiClient } from './mock/MockApiClient';

export { ApiError, type ApiClient } from './client';
export type * from './types';

const baseUrl = process.env.EXPO_PUBLIC_API_URL;

// Unset EXPO_PUBLIC_API_URL → in-process mock backend.
export const api: ApiClient = baseUrl ? new HttpApiClient(baseUrl.replace(/\/$/, '')) : new MockApiClient();

export function demoCodes(eventId: string) {
  return api instanceof MockApiClient ? api.demoCodes(eventId) : [];
}
