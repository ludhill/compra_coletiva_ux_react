export type EntregaStatus =
  | 'PENDENTE'
  | 'EM_SEPARACAO'
  | 'EM_ROTA'
  | 'CHEGOU_NO_PONTO'
  | 'ENTREGUE_NO_PONTO'
  | 'ENTREGUE_COM_OCORRENCIA';

export type OcorrenciaTipo = 'FALTA' | 'AVARIA' | 'ATRASO' | 'PONTO_FECHADO';

export type Coordenada = {
  latitude: number;
  longitude: number;
};

export type Participante = {
  pedidoParticipanteId: number;
  mercadinho: string;
  bairro: string;
  qtd: number;
};

export type HistoricoStatus = {
  id: string;
  status: EntregaStatus;
  observacao: string;
  criadoEm: string;
};

export type Ocorrencia = {
  id: string;
  tipo: OcorrenciaTipo;
  pedidoParticipanteId?: number;
  qtdAfetada?: number;
  descricao: string;
  fotoUrlMock?: string;
  criadoEm: string;
};

export type Entrega = {
  id: number;
  status: EntregaStatus;
  passoRotaSimulada: number;
  origem: Coordenada & { nomeLocal: string };
  destino: Coordenada & {
    nomeLocal: string;
    enderecoCompleto: string;
    responsavelNome: string;
  };
  posicaoAtual: Coordenada;
  resumoCarga: {
    produtoNome: string;
    qtdTotal: number;
    unidadeMedida: string;
    precoUnitario: number;
    participantes: Participante[];
  };
  historicoStatus: HistoricoStatus[];
  ocorrencias: Ocorrencia[];
  confirmadoPinEm?: string;
};

export type Notificacao = {
  id: string;
  titulo: string;
  mensagem: string;
  lida: boolean;
  criadoEm: string;
};

export type CriarOcorrenciaInput = {
  tipo: OcorrenciaTipo;
  pedidoParticipanteId?: number;
  qtdAfetada?: number;
  descricao: string;
  fotoUrlMock?: string;
};
