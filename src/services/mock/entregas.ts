import AsyncStorage from '@react-native-async-storage/async-storage';
import { waypoints } from '../../data/waypoints';
import type {
  CriarOcorrenciaInput,
  Entrega,
  EntregaStatus,
  Notificacao,
  Ocorrencia,
} from '../../features/entregas/types';
import { canTransitionStatus } from '../../features/entregas/statusMachine';

const STORAGE_KEY = 'compra-coletiva:entregas:v1';
export const DEMO_PIN = '4829';

const initialEntrega: Entrega = {
  id: 1,
  status: 'EM_ROTA',
  passoRotaSimulada: 2,
  origem: {
    nomeLocal: 'CD Atacado Poty',
    latitude: waypoints[0].latitude,
    longitude: waypoints[0].longitude,
  },
  destino: {
    nomeLocal: 'Mercadinho Central Bairro',
    enderecoCompleto: 'Av. Abel Cabral, 1200 — Nova Parnamirim, Parnamirim - RN',
    responsavelNome: 'Joana Silva (organizadora)',
    latitude: waypoints[7].latitude,
    longitude: waypoints[7].longitude,
  },
  posicaoAtual: {
    latitude: waypoints[2].latitude,
    longitude: waypoints[2].longitude,
  },
  resumoCarga: {
    produtoNome: 'Óleo de Soja',
    qtdTotal: 35,
    unidadeMedida: 'caixas',
    precoUnitario: 108,
    participantes: [
      { pedidoParticipanteId: 5, mercadinho: 'Mercadinho Central', bairro: 'Nova Parnamirim', qtd: 15 },
      { pedidoParticipanteId: 6, mercadinho: 'Mercadinho Dois Irmãos', bairro: 'Cohabinal', qtd: 10 },
      { pedidoParticipanteId: 7, mercadinho: 'Mercadinho da Praça', bairro: 'Nova Parnamirim', qtd: 10 },
    ],
  },
  historicoStatus: [
    { id: 'seed-route', status: 'EM_ROTA', observacao: 'Entrega saiu para o ponto único.', criadoEm: '2026-12-15T07:00:00.000Z' },
    { id: 'seed-pick', status: 'EM_SEPARACAO', observacao: 'Carga consolidada e conferida.', criadoEm: '2026-12-15T06:25:00.000Z' },
    { id: 'seed-pending', status: 'PENDENTE', observacao: 'Entrega atribuída ao entregador.', criadoEm: '2026-12-15T06:00:00.000Z' },
  ],
  ocorrencias: [],
};

let cache: Entrega[] | null = null;

function isEntregaArray(value: unknown): value is Entrega[] {
  return Array.isArray(value) && value.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as Entrega).id === 'number' &&
      typeof (item as Entrega).status === 'string',
  );
}

async function load(): Promise<Entrega[]> {
  if (cache) return cache;
  const saved = await AsyncStorage.getItem(STORAGE_KEY);
  if (saved === null) {
    cache = [initialEntrega];
    return cache;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(saved);
  } catch {
    throw new Error('Os dados locais da demo estão inválidos. Use “Resetar demo” para restaurá-los.');
  }
  if (!isEntregaArray(parsed)) {
    throw new Error('Os dados locais da demo estão inválidos. Use “Resetar demo” para restaurá-los.');
  }
  cache = parsed;
  return cache;
}

async function save(next: Entrega[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  cache = next;
}

async function pause(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 220));
}

function findEntrega(items: Entrega[], id: number): Entrega {
  const entrega = items.find((item) => item.id === id);
  if (!entrega) throw new Error('Entrega não encontrada.');
  return entrega;
}

export async function listarEntregasMock(): Promise<Entrega[]> {
  await pause();
  return (await load()).map((item) => ({ ...item }));
}

export async function obterEntregaMock(id: number): Promise<Entrega> {
  await pause();
  return { ...findEntrega(await load(), id) };
}

export async function listarOcorrenciasMock(id: number): Promise<Ocorrencia[]> {
  await pause();
  return [...findEntrega(await load(), id).ocorrencias];
}

export async function listarNotificacoesMock(): Promise<Notificacao[]> {
  await pause();
  return [];
}

export async function atualizarStatusMock(
  id: number,
  status: EntregaStatus,
  observacao: string,
): Promise<Entrega> {
  const items = await load();
  const current = findEntrega(items, id);
  if (!canTransitionStatus(current.status, status)) {
    throw new Error('Transição de status inválida para esta entrega.');
  }
  if (status === 'CHEGOU_NO_PONTO' && current.passoRotaSimulada < waypoints.length - 1) {
    throw new Error('Avance a rota até o destino antes de confirmar a chegada.');
  }
  const updated: Entrega = {
    ...current,
    status,
    historicoStatus: [
      {
        id: `${Date.now()}`,
        status,
        observacao,
        criadoEm: new Date().toISOString(),
      },
      ...current.historicoStatus,
    ],
  };
  const next = items.map((item) => (item.id === id ? updated : item));
  await save(next);
  return updated;
}

export async function atualizarPosicaoMock(
  id: number,
  passoRotaSimulada: number,
): Promise<Entrega> {
  const items = await load();
  const current = findEntrega(items, id);
  if (current.status !== 'EM_ROTA') {
    throw new Error('A posição só pode ser atualizada enquanto a entrega está em rota.');
  }
  const waypoint = waypoints[passoRotaSimulada];
  if (!waypoint) throw new Error('Etapa de rota inválida.');
  const updated = {
    ...current,
    passoRotaSimulada,
    posicaoAtual: { latitude: waypoint.latitude, longitude: waypoint.longitude },
  };
  const next = items.map((item) => (item.id === id ? updated : item));
  await save(next);
  return updated;
}

export async function confirmarPinMock(id: number, codigoPin: string): Promise<Entrega> {
  if (codigoPin !== DEMO_PIN) {
    throw new Error('PIN inválido. Confira o código de 4 dígitos com o organizador.');
  }
  const items = await load();
  const current = findEntrega(items, id);
  if (current.status !== 'CHEGOU_NO_PONTO') {
    throw new Error('Confirme a chegada ao ponto antes de validar o PIN.');
  }
  const updated: Entrega = {
    ...current,
    status: 'ENTREGUE_NO_PONTO',
    confirmadoPinEm: new Date().toISOString(),
    historicoStatus: [
      {
        id: `${Date.now()}`,
        status: 'ENTREGUE_NO_PONTO',
        observacao: 'Recebimento confirmado pelo PIN do organizador.',
        criadoEm: new Date().toISOString(),
      },
      ...current.historicoStatus,
    ],
  };
  const next = items.map((item) => (item.id === id ? updated : item));
  await save(next);
  return updated;
}

export async function registrarOcorrenciaMock(
  id: number,
  input: CriarOcorrenciaInput,
): Promise<Entrega> {
  const items = await load();
  const current = findEntrega(items, id);
  if (input.tipo === 'FALTA' || input.tipo === 'AVARIA') {
    const participante = current.resumoCarga.participantes.find(
      (item) => item.pedidoParticipanteId === input.pedidoParticipanteId,
    );
    if (!participante || !input.qtdAfetada || input.qtdAfetada > participante.qtd) {
      throw new Error('Confira o participante e a quantidade afetada.');
    }
  }

  const occurrence = {
    ...input,
    id: `${Date.now()}`,
    criadoEm: new Date().toISOString(),
  };
  const hasCreditOccurrence = input.tipo === 'FALTA' || input.tipo === 'AVARIA';
  const updated: Entrega = {
    ...current,
    ...(hasCreditOccurrence ? { status: 'ENTREGUE_COM_OCORRENCIA' as const } : {}),
    ocorrencias: [occurrence, ...current.ocorrencias],
    ...(hasCreditOccurrence
      ? {
          historicoStatus: [
            {
              id: `${Date.now()}-status`,
              status: 'ENTREGUE_COM_OCORRENCIA' as const,
              observacao: `Ocorrência de ${input.tipo.toLowerCase()} registrada.`,
              criadoEm: new Date().toISOString(),
            },
            ...current.historicoStatus,
          ],
        }
      : {}),
  };
  const next = items.map((item) => (item.id === id ? updated : item));
  await save(next);
  return updated;
}

export async function resetarDemoMock(): Promise<void> {
  await save([initialEntrega]);
}
