import type {
  CriarOcorrenciaInput,
  Entrega,
  EntregaStatus,
} from '../features/entregas/types';
import { waypoints } from '../data/waypoints';
import { USE_MOCK, getApiBaseUrl } from './config';
import {
  atualizarPosicaoMock,
  atualizarStatusMock,
  confirmarPinMock,
  listarEntregasMock,
  obterEntregaMock,
  registrarOcorrenciaMock,
  resetarDemoMock,
} from './mock/entregas';

async function request(path: string, init?: RequestInit): Promise<void> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `A API respondeu com erro (${response.status}).`);
  }
}

function jsonBody(value: unknown): string {
  return JSON.stringify(value);
}

function apiId(id: number): string {
  return encodeURIComponent(String(id));
}

export async function listarEntregas(): Promise<Entrega[]> {
  if (USE_MOCK) return listarEntregasMock();
  const response = await fetch(`${getApiBaseUrl()}/api/entregas`);
  if (!response.ok) throw new Error(`Não foi possível carregar entregas (${response.status}).`);
  return (await response.json()) as Entrega[];
}

export async function obterEntrega(id: number): Promise<Entrega> {
  if (USE_MOCK) return obterEntregaMock(id);
  const response = await fetch(`${getApiBaseUrl()}/api/entregas/${apiId(id)}`);
  if (!response.ok) throw new Error(`Não foi possível carregar a entrega (${response.status}).`);
  return (await response.json()) as Entrega;
}

export async function atualizarStatus(
  id: number,
  status: EntregaStatus,
  observacao: string,
): Promise<Entrega> {
  if (USE_MOCK) return atualizarStatusMock(id, status, observacao);
  await request(`/api/entregas/${apiId(id)}/status`, {
    method: 'PATCH',
    body: jsonBody({ status, observacao }),
  });
  return obterEntrega(id);
}

export async function atualizarPosicao(id: number, passoRotaSimulada: number): Promise<Entrega> {
  if (USE_MOCK) return atualizarPosicaoMock(id, passoRotaSimulada);
  const position = waypointsForApi[passoRotaSimulada];
  if (!position) throw new Error('Etapa de rota inválida.');
  await request(`/api/entregas/${apiId(id)}/posicao`, {
    method: 'PATCH',
    body: jsonBody({ ...position, passoRotaSimulada }),
  });
  return obterEntrega(id);
}

export async function confirmarPin(id: number, codigoPin: string): Promise<Entrega> {
  if (USE_MOCK) return confirmarPinMock(id, codigoPin);
  await request(`/api/entregas/${apiId(id)}/confirmar-pin`, {
    method: 'POST',
    body: jsonBody({ codigoPin }),
  });
  return obterEntrega(id);
}

export async function registrarOcorrencia(
  id: number,
  input: CriarOcorrenciaInput,
): Promise<Entrega> {
  if (USE_MOCK) return registrarOcorrenciaMock(id, input);
  await request(`/api/entregas/${apiId(id)}/ocorrencias`, {
    method: 'POST',
    body: jsonBody(input),
  });
  return obterEntrega(id);
}

export async function resetarDemo(): Promise<void> {
  if (!USE_MOCK) throw new Error('Resetar demo está disponível apenas no modo mock.');
  await resetarDemoMock();
}

const waypointsForApi = waypoints.map(({ nome: _nome, ...coordinate }) => coordinate);
