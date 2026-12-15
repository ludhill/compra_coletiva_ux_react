Salve o conteúdo abaixo como `README.md` na raiz do repositório (substituindo `<URL_DO_REPOSITORIO>` pelo link real do GitHub antes de fazer o *commit*):

```markdown
# App Mobile do Entregador — Compra Coletiva (Componente 4)

Aplicativo mobile desenvolvido em **React Native + Expo (SDK 58)** para a operação de entrega consolidada em pontos únicos de bairros, incluindo acompanhamento de rota em mapa, confirmação por PIN de 4 dígitos, rastreamento em tempo real e registro de ocorrências com cálculo de crédito proporcional.

---

## Pré-requisitos

Antes de iniciar, instale no seu ambiente:

1. **Node.js (LTS 18 ou 20+)** e **npm**
2. **Git**
3. **Aplicativo Expo Go** instalado no celular (**Android** ou **iOS**), conectado na mesma rede Wi-Fi do computador (não é necessário instalar Android Studio ou Xcode).

---

## Como baixar e executar (Modo Demonstração / Mock)

O projeto já vem configurado com `USE_MOCK = true`, permitindo testar todo o fluxo localmente sem depender do servidor backend ou de chaves pagas de mapas.

### 1. Clonar o repositório e acessar a branch

```bash
git clone <URL_DO_REPOSITORIO>
cd compra_coletiva
git checkout feat/app-entrega-mapa

```

### 2. Instalar as dependências

```bash
npm install

```

### 3. Iniciar o servidor do Expo

```bash
npx expo start -c

```

### 4. Abrir no celular

* Abra o aplicativo **Expo Go** no smartphone.
* Escaneie o **QR Code** exibido no terminal (no Android, use o leitor dentro do próprio Expo Go; no iOS, use a câmera nativa).

> **Dica de rede:** Caso o celular não conecte ao servidor local por bloqueio de firewall ou rede corporativa/acadêmica, inicie com túnel:
> ```bash
> npx expo start --tunnel
> 
> ```
> 
> 

---

## Roteiro rápido para testar as funcionalidades

1. **Lista de Entregas (`Minhas entregas`):** Visualize a **Entrega #1** atribuída ao entregador e toque em **Abrir entrega**.
2. **Simulação de Rota e Mapa:** No detalhe da entrega, toque em **Avançar etapa da rota (simular GPS)** para percorrer os waypoints (passos 0 a 7) até o destino e registrar a chegada (`CHEGOU_NO_PONTO`).
3. **Confirmação por PIN:** Após marcar a chegada no ponto, informe o **PIN de 4 dígitos** do organizador (exibido na dica de modo demo na tela ou definido em `src/services/mock/entregas.ts`) e toque em **Confirmar entrega com PIN**.
4. **Rastreamento (Visão do Organizador/Participante):** Toque em **Abrir tela de rastreamento** para acompanhar a posição no mapa e o histórico com atualização automática a cada 3 segundos.
5. **Registro de Ocorrências:** Toque em **Registrar ocorrência** para testar:
* `FALTA` ou `AVARIA`: seleção do mercadinho participante, validação da quantidade contra a cota e prévia automática de crédito (`quantidade × preço unitário`).
* `ATRASO` ou `PONTO_FECHADO`: registro operacional com descrição obrigatória e foto opcional (galeria ou imagem mock local).


6. **Resetar Demonstração:** Na tela inicial (`Minhas entregas`), toque em **Resetar demo** no canto superior direito para restaurar os dados fictícios ao estado inicial.

---

## Integração com a API REST (Quando o Backend estiver ativo)

Para conectar o aplicativo à API Jacynal em vez dos dados simulados:

1. A URL padrão já é `http://45.225.251.24:8095/api`. Para usar outra instância, defina `EXPO_PUBLIC_API_URL` em um arquivo `.env` na raiz:
```env
EXPO_PUBLIC_API_URL=http://<IP_DA_MAQUINA_BACKEND>:8095/api

```

2. Abra `src/services/config.ts` e altere:
```ts
export const USE_MOCK = false;

```

3. Reinicie o servidor Expo com `npx expo start -c`. No primeiro acesso, entre com sua conta. Para demonstração, use `entregador@jacynal.demo` e a senha `demo123`.

---

## Estrutura de Pastas

```text
src/
├── app/                          # Rotas e telas (Expo Router)
│   ├── _layout.tsx               # Configuração de navegação e Safe Area
│   ├── index.tsx                 # Lista de entregas do entregador
│   ├── entregas/
│   │   ├── [id].tsx              # Detalhe da entrega, mapa, rota e PIN
│   │   └── [id]/ocorrencia.tsx   # Formulário de registro de ocorrências
│   └── rastreio/
│       └── [id].tsx              # Tela de rastreamento (polling a cada 3s)
├── components/                   # Componentes reutilizáveis (mapa, timeline, cards, badges)
├── data/                         # Coordenadas e waypoints da rota simulada
├── features/entregas/            # Regras de domínio, tipos e transições de status
├── services/                     # Camada de dados (alternância Mock / API REST e storage)
└── theme/                        # Tokens visuais (cores, espaçamentos e tipografia)

```

---

## Governança de Dados e Uso de IA

* **Dados Fictícios (LGPD):** Todos os nomes, endereços, coordenadas, cargas e PINs utilizados no modo de demonstração são exclusivamente fictícios. Nenhuma credencial ou chave sensível é armazenada no repositório.
* **Transparência no Uso de IA:** Ferramentas de Inteligência Artificial generativa (GitHub Copilot e Gemini) foram utilizadas como apoio na estruturação de interface/UX, implementação em TypeScript/React Native e revisão da documentação técnica, com validação funcional realizada pela equipe no Expo Go.
