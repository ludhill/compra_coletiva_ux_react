import { getAuthToken } from './auth';
import { getApiBaseUrl } from './config';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function errorDetail(payload: unknown): string {
  if (typeof payload === 'string') return payload;
  if (typeof payload !== 'object' || payload === null) return '';
  const record = payload as Record<string, unknown>;
  if (typeof record.mensagem === 'string') return record.mensagem;
  if (typeof record.message === 'string') return record.message;
  if (typeof record.detail === 'string') return record.detail;
  return '';
}

function statusMessage(status: number): string {
  switch (status) {
    case 401:
      return 'Sua sessão expirou ou é inválida. Entre novamente.';
    case 403:
      return 'Você não tem permissão para realizar esta ação.';
    case 404:
      return 'A entrega ou o recurso solicitado não foi encontrado.';
    case 409:
      return 'Esta ação não pode ser concluída porque o estado da entrega mudou.';
    default:
      return `A API respondeu com erro (${status}).`;
  }
}

export async function requestApi(path: string, init?: RequestInit): Promise<unknown> {
  const token = await getAuthToken();
  if (!token) {
    throw new ApiError('Entre com sua conta para acessar as entregas.', 401);
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
      Authorization: `Bearer ${token}`,
    },
  });
  const text = await response.text();
  let payload: unknown;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    const detail = errorDetail(payload);
    const message = statusMessage(response.status);
    throw new ApiError(detail ? `${message} ${detail}` : message, response.status);
  }
  if (text && typeof payload === 'string') {
    throw new Error('A API retornou uma resposta que não está em JSON válido.');
  }
  return payload;
}
