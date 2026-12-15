import type {
  Coordenada,
  CriarOcorrenciaInput,
  Entrega,
  EntregaStatus,
  HistoricoStatus,
  Notificacao,
  Ocorrencia,
  OcorrenciaTipo,
  Participante,
} from './types';

export type ApiCollection<T> = { itens: T[] };

export type ApiOcorrencia = {
  id: string | number;
  tipo: OcorrenciaTipo;
  pedido_participante_id?: number;
  qtd_afetada?: number;
  descricao: string;
  foto_url?: string;
  criado_em: string;
};

export type ApiEntrega = {
  id: number;
  status: EntregaStatus;
  passo_rota_simulada?: number;
  origem: Coordenada & { nome_local: string };
  destino: Coordenada & {
    nome_local: string;
    endereco_completo: string;
    responsavel_nome: string;
  };
  posicao_atual: Coordenada;
  resumo_carga: {
    produto_nome: string;
    qtd_total: number;
    unidade_medida: string;
    preco_unitario: number;
    participantes: {
      pedido_participante_id: number;
      mercadinho: string;
      bairro: string;
      qtd: number;
    }[];
  };
  historico_status?: {
    id: string | number;
    status: EntregaStatus;
    observacao: string;
    criado_em: string;
  }[];
  ocorrencias?: ApiOcorrencia[];
  confirmado_pin_em?: string;
};

export type ApiNotificacao = {
  id: string | number;
  titulo: string;
  mensagem: string;
  lida: boolean;
  criado_em: string;
};

export function fromApiEntrega(api: ApiEntrega): Entrega {
  return {
    id: api.id,
    status: api.status,
    passoRotaSimulada: api.passo_rota_simulada ?? 0,
    origem: {
      latitude: api.origem.latitude,
      longitude: api.origem.longitude,
      nomeLocal: api.origem.nome_local,
    },
    destino: {
      latitude: api.destino.latitude,
      longitude: api.destino.longitude,
      nomeLocal: api.destino.nome_local,
      enderecoCompleto: api.destino.endereco_completo,
      responsavelNome: api.destino.responsavel_nome,
    },
    posicaoAtual: api.posicao_atual,
    resumoCarga: {
      produtoNome: api.resumo_carga.produto_nome,
      qtdTotal: api.resumo_carga.qtd_total,
      unidadeMedida: api.resumo_carga.unidade_medida,
      precoUnitario: api.resumo_carga.preco_unitario,
      participantes: api.resumo_carga.participantes.map(
        (participante): Participante => ({
          pedidoParticipanteId: participante.pedido_participante_id,
          mercadinho: participante.mercadinho,
          bairro: participante.bairro,
          qtd: participante.qtd,
        }),
      ),
    },
    historicoStatus: (api.historico_status ?? []).map(
      (evento): HistoricoStatus => ({
        id: String(evento.id),
        status: evento.status,
        observacao: evento.observacao,
        criadoEm: evento.criado_em,
      }),
    ),
    ocorrencias: (api.ocorrencias ?? []).map(fromApiOcorrencia),
    ...(api.confirmado_pin_em ? { confirmadoPinEm: api.confirmado_pin_em } : {}),
  };
}

export function fromApiOcorrencia(api: ApiOcorrencia): Ocorrencia {
  return {
    id: String(api.id),
    tipo: api.tipo,
    ...(api.pedido_participante_id !== undefined
      ? { pedidoParticipanteId: api.pedido_participante_id }
      : {}),
    ...(api.qtd_afetada !== undefined ? { qtdAfetada: api.qtd_afetada } : {}),
    descricao: api.descricao,
    ...(api.foto_url ? { fotoUrlMock: api.foto_url } : {}),
    criadoEm: api.criado_em,
  };
}

export function fromApiNotificacao(api: ApiNotificacao): Notificacao {
  return {
    id: String(api.id),
    titulo: api.titulo,
    mensagem: api.mensagem,
    lida: api.lida,
    criadoEm: api.criado_em,
  };
}

export function toApiOcorrencia(input: CriarOcorrenciaInput): Record<string, unknown> {
  return {
    tipo: input.tipo,
    ...(input.pedidoParticipanteId !== undefined
      ? { pedido_participante_id: input.pedidoParticipanteId }
      : {}),
    ...(input.qtdAfetada !== undefined ? { qtd_afetada: input.qtdAfetada } : {}),
    descricao: input.descricao,
    ...(input.fotoUrlMock ? { foto_url: input.fotoUrlMock } : {}),
  };
}

export function toApiStatusPayload(
  status: EntregaStatus,
  observacao: string,
): Record<string, unknown> {
  return { status, observacao };
}

export function toApiPositionPayload(
  position: Coordenada,
  passoRotaSimulada: number,
): Record<string, unknown> {
  return {
    ...position,
    passo_rota_simulada: passoRotaSimulada,
  };
}

export function toApiPinPayload(codigoPin: string): Record<string, unknown> {
  return { codigo_pin: codigoPin };
}

export function apiItems<T>(payload: unknown): T[] {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('itens' in payload) ||
    !Array.isArray(payload.itens)
  ) {
    throw new Error('A resposta da API deve conter uma lista encapsulada em “itens”.');
  }
  return payload.itens as T[];
}

export function apiEntrega(payload: unknown): Entrega {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('A API retornou uma entrega inválida.');
  }
  return fromApiEntrega(payload as ApiEntrega);
}

export function apiOcorrencias(payload: unknown): Ocorrencia[] {
  return apiItems<ApiOcorrencia>(payload).map(fromApiOcorrencia);
}

export function apiNotificacoes(payload: unknown): Notificacao[] {
  return apiItems<ApiNotificacao>(payload).map(fromApiNotificacao);
}
