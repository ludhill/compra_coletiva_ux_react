import type {
  CriarOcorrenciaInput,
  Entrega,
  EntregaStatus,
  Notificacao,
  Ocorrencia,
} from '../features/entregas/types';
import { waypoints } from '../data/waypoints';
import {
  apiEntrega,
  apiItems,
  apiNotificacoes,
  apiOcorrencias,
  toApiOcorrencia,
  toApiPinPayload,
  toApiPositionPayload,
  toApiStatusPayload,
  type ApiEntrega,
} from '../features/entregas/apiAdapters';
import { USE_MOCK } from './config';
import { requestApi } from './http';
import {
  atualizarPosicaoMock,
  atualizarStatusMock,
  confirmarPinMock,
  listarNotificacoesMock,
  listarOcorrenciasMock,
  listarEntregasMock,
  obterEntregaMock,
  registrarOcorrenciaMock,
  resetarDemoMock,
} from './mock/entregas';

function jsonBody(value: unknown): string {
  return JSON.stringify(value);
}

function apiId(id: number): string {
  return encodeURIComponent(String(id));
}

export async function listarEntregas(): Promise<Entrega[]> {
  if (USE_MOCK) return listarEntregasMock();
  const payload = await requestApi('/entregas');
  return apiItems<ApiEntrega>(payload).map(apiEntrega);
}

export async function obterEntrega(id: number): Promise<Entrega> {
  if (USE_MOCK) return obterEntregaMock(id);
  return apiEntrega(await requestApi(`/entregas/${apiId(id)}`));
}

export async function obterRastreio(id: number): Promise<Entrega> {
  if (USE_MOCK) return obterEntregaMock(id);
  return apiEntrega(await requestApi(`/entregas/${apiId(id)}/rastreio`));
}

export async function atualizarStatus(
  id: number,
  status: EntregaStatus,
  observacao: string,
): Promise<Entrega> {
  if (USE_MOCK) return atualizarStatusMock(id, status, observacao);
  await requestApi(`/entregas/${apiId(id)}/status`, {
    method: 'POST',
    body: jsonBody(toApiStatusPayload(status, observacao)),
  });
  return obterEntrega(id);
}

export async function atualizarPosicao(id: number, passoRotaSimulada: number): Promise<Entrega> {
  if (USE_MOCK) return atualizarPosicaoMock(id, passoRotaSimulada);
  const position = waypointsForApi[passoRotaSimulada];
  if (!position) throw new Error('Etapa de rota inválida.');
  await requestApi(`/entregas/${apiId(id)}/posicao`, {
    method: 'PATCH',
    body: jsonBody(toApiPositionPayload(position, passoRotaSimulada)),
  });
  return obterEntrega(id);
}

export async function confirmarPin(id: number, codigoPin: string): Promise<Entrega> {
  if (USE_MOCK) return confirmarPinMock(id, codigoPin);
  await requestApi(`/entregas/${apiId(id)}/validar-pin`, {
    method: 'POST',
    body: jsonBody(toApiPinPayload(codigoPin)),
  });
  return obterEntrega(id);
}

export async function registrarOcorrencia(
  id: number,
  input: CriarOcorrenciaInput,
): Promise<Entrega> {
  if (USE_MOCK) return registrarOcorrenciaMock(id, input);
  await requestApi(`/entregas/${apiId(id)}/ocorrencias`, {
    method: 'POST',
    body: jsonBody(toApiOcorrencia(input)),
  });
  return obterEntrega(id);
}

export async function listarOcorrencias(id: number): Promise<Ocorrencia[]> {
  if (USE_MOCK) return listarOcorrenciasMock(id);
  return apiOcorrencias(await requestApi(`/entregas/${apiId(id)}/ocorrencias`));
}

export async function listarNotificacoes(): Promise<Notificacao[]> {
  if (USE_MOCK) return listarNotificacoesMock();
  return apiNotificacoes(await requestApi('/notificacoes'));
}

export async function resetarDemo(): Promise<void> {
  if (!USE_MOCK) throw new Error('Resetar demo está disponível apenas no modo mock.');
  await resetarDemoMock();
}

const waypointsForApi = waypoints.map(({ nome: _nome, ...coordinate }) => coordinate);
