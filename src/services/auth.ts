import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBaseUrl } from './config';

const TOKEN_STORAGE_KEY = 'compra-coletiva:auth-token:v1';

export type ContaDemo = {
  id: number;
  nome: string;
  email: string;
  perfil?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function authRequest(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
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
    const detail =
      typeof payload === 'string'
        ? payload
        : isRecord(payload) && typeof payload.mensagem === 'string'
          ? payload.mensagem
          : isRecord(payload) && typeof payload.message === 'string'
            ? payload.message
            : '';
    const message =
      response.status === 401
        ? 'E-mail ou senha inválidos. Confira os dados e tente novamente.'
        : response.status === 403
          ? 'Esta conta não tem permissão para acessar o aplicativo.'
          : detail || `Não foi possível autenticar (${response.status}).`;
    throw new Error(message);
  }

  return payload;
}

export async function getAuthToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_STORAGE_KEY);
}

export async function clearAuthToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
}

export async function login(email: string, senha: string): Promise<string> {
  const payload = await authRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim(), senha }),
  });

  if (!isRecord(payload)) {
    throw new Error('A resposta de login da API não contém um token válido.');
  }
  const token =
    typeof payload.access_token === 'string'
      ? payload.access_token
      : typeof payload.token === 'string'
        ? payload.token
        : '';
  if (!token) throw new Error('A resposta de login da API não contém um token válido.');

  await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
  return token;
}

export async function listarContasDemo(): Promise<ContaDemo[]> {
  const payload = await authRequest('/auth/contas-demo');
  if (!isRecord(payload) || !Array.isArray(payload.itens)) {
    throw new Error('A resposta de contas demo deve conter a lista “itens”.');
  }
  return payload.itens.map((value) => {
    if (
      !isRecord(value) ||
      typeof value.id !== 'number' ||
      typeof value.nome !== 'string' ||
      typeof value.email !== 'string'
    ) {
      throw new Error('A API retornou uma conta demo com campos inválidos.');
    }
    return {
      id: value.id,
      nome: value.nome,
      email: value.email,
      ...(typeof value.perfil === 'string' ? { perfil: value.perfil } : {}),
    };
  });
}
