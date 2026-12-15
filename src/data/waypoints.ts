import type { Coordenada } from '../features/entregas/types';

export type Waypoint = Coordenada & { nome: string };

export const waypoints: Waypoint[] = [
  { nome: 'CD Atacado Poty', latitude: -5.9158, longitude: -35.2624 },
  { nome: 'BR-101 / Acesso Sul', latitude: -5.911, longitude: -35.2542 },
  { nome: 'Viaduto Nova Parnamirim', latitude: -5.9062, longitude: -35.246 },
  { nome: 'Av. Maria Lacerda Trecho 1', latitude: -5.8998, longitude: -35.2351 },
  { nome: 'Av. Maria Lacerda Trecho 2', latitude: -5.895, longitude: -35.2268 },
  { nome: 'Acesso Av. Abel Cabral', latitude: -5.8912, longitude: -35.2195 },
  { nome: 'Próximo ao Ponto do Grupo', latitude: -5.8888, longitude: -35.2148 },
  { nome: 'Mercadinho Central Bairro', latitude: -5.8872, longitude: -35.2115 },
];
