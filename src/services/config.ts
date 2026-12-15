export const USE_MOCK = true;

const DEFAULT_API_URL = 'http://45.225.251.24:8095/api';

export function getApiBaseUrl(): string {
  const baseUrl = process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_API_URL;
  return baseUrl.replace(/\/+$/, '');
}
