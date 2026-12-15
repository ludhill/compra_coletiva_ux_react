import type { EntregaStatus } from './types';

const nextStatus: Partial<Record<EntregaStatus, EntregaStatus>> = {
  PENDENTE: 'EM_SEPARACAO',
  EM_SEPARACAO: 'EM_ROTA',
  EM_ROTA: 'CHEGOU_NO_PONTO',
};

export function getNextStatus(status: EntregaStatus): EntregaStatus | undefined {
  return nextStatus[status];
}

export function canTransitionStatus(current: EntregaStatus, next: EntregaStatus): boolean {
  return nextStatus[current] === next;
}
