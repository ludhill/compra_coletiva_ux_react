export const USE_MOCK = true;

export function getApiBaseUrl(): string {
  const baseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!baseUrl) {
    throw new Error('Defina EXPO_PUBLIC_API_URL para conectar à API.');
  }
  return baseUrl.replace(/\/+$/, '');
}
