# Gestão Financeira de Projetos Científicos

Trabalho de faculdade: **Opção 1, Aplicativo de gestão financeira de projetos científicos**, do documento
[Requisitos para desenvolvimento de aplicativos Android](docs/referencias/Requisitos_Tres_Opcoes_Apps_Android.pdf).

O app Android deixa pesquisadores, coordenadores e equipes autorizadas consultar e registrar a execução
orçamentária de projetos de pesquisa, por rubricas e demonstrativos.

## Integrantes

- Alec Kniphoff da Cruz
- Gustavo Kardauke Bugs
- Pedro Henrique Hermes

## Tecnologia

| Item | Escolha |
|---|---|
| App | Android nativo em **Java** (Android Gradle Plugin 9.5, Gradle 9.8) |
| SDK | compileSdk/targetSdk 36, **minSdk 26 (Android 8.0)**, proposta a confirmar (ver [decisões](docs/decisoes.md)) |
| Rede | Retrofit 3 + OkHttp, JSON, **JWT** no cabeçalho `Authorization: Bearer` |
| UI | AppCompat + Material Components 3 |
| Credenciais | token cifrado com AES-GCM via Android Keystore; a senha nunca é salva |
| API | [`backend/`](backend/): Node.js 24 + **PostgreSQL** (driver `pg`), em Docker |
| Nuvem | API como **Neon Function** + banco **Neon Postgres** (padrão do app), ver [API na nuvem](#api-na-nuvem-neon) |
| Servidor | Alternativa: PC próprio com Docker: PostgreSQL + API + Caddy (HTTPS) + backup diário, ver [servidor próprio](docs/servidor-proprio.md) |

Pelas premissas do PDF, o app **não acessa banco de dados diretamente**: tudo passa pela API REST autenticada
(contrato em [docs/api-endpoints.md](docs/api-endpoints.md)). O enunciado trata o backend como **entrega separada**
do aplicativo; ele está neste repositório, na pasta `backend/`, para o app ter um servidor e um banco reais.

## Bibliotecas e ferramentas

### App Android (`android/`)

Versões em [`android/gradle/libs.versions.toml`](android/gradle/libs.versions.toml).

| Biblioteca | Versão | Para que serve |
|---|---|---|
| `androidx.appcompat:appcompat` | 1.8.0 | Activities, toolbar e tema compatíveis com Android 8.0+ |
| `com.google.android.material:material` | 1.14.0 | Componentes Material 3: campos, botões, diálogos, seletor de data (`MaterialDatePicker`), `Snackbar`, chips |
| `androidx.recyclerview:recyclerview` | 1.4.0 | Listas de projetos, lançamentos, rubricas e histórico |
| `androidx.swiperefreshlayout:swiperefreshlayout` | 1.2.0 | "Puxar para atualizar" nas listas e no dashboard |
| `com.squareup.retrofit2:retrofit` | 3.0.0 | Cliente da API REST (`ApiService`) |
| `com.squareup.retrofit2:converter-gson` | 3.0.0 | Conversão JSON ↔ objetos Java com Gson (vem junto) |
| `com.squareup.okhttp3:logging-interceptor` | 4.12.0 | Log das requisições, só no build debug e sem cabeçalhos; traz o OkHttp, que faz timeouts e o envio do JWT |
| `androidx.exifinterface:exifinterface` | 1.4.1 | Lê a orientação das fotos dos comprovantes para enviá-las na posição certa |

Recursos do próprio Android, sem biblioteca extra:

| Recurso | Uso |
|---|---|
| Android Keystore + `javax.crypto` (AES-256-GCM) | Guarda o token JWT cifrado (`SessionManager`) |
| `ActivityResultContracts` (`TakePicture`, `PickVisualMedia`, `OpenDocument`) | Foto, galeria e PDF dos comprovantes, sem pedir permissão de câmera ou armazenamento |
| `FileProvider` (AndroidX Core) | Abrir e compartilhar relatórios e comprovantes baixados da API |
| `Canvas` (view própria `GraficoParticipacaoView`) | Gráfico de rosca do dashboard, sem biblioteca de gráficos |

Testes:

| Biblioteca | Versão | Uso |
|---|---|---|
| `junit:junit` | 4.13.2 | Testes unitários na JVM |
| `androidx.test:core`, `runner`, `rules` / `androidx.test.ext:junit` | 1.6.1 / 1.6.2 / 1.2.1 | Execução dos testes instrumentados |
| `androidx.test.espresso:espresso-core` e `espresso-contrib` | 3.6.1 | Testes de interface (navegação, login, perfis, rede) |
| `com.squareup.okhttp3:mockwebserver` | 4.12.0 | API falsa para os testes Espresso não dependerem do backend |

Build: Android Gradle Plugin 9.5, Gradle 9.8, Java 17, R8 (minificação do release).

### API (`backend/`)

A API tem **uma única dependência externa**. O resto usa os módulos nativos do Node.js 24.

| Biblioteca / módulo | Versão | Para que serve |
|---|---|---|
| `pg` | 8.23.1 | Driver do PostgreSQL: pool de conexões, transações e migrações |
| `node:http` | nativo | Servidor HTTP e rotas da API REST (sem framework) |
| `node:crypto` | nativo | JWT HS256 (HMAC-SHA256), hash de senha com `scrypt` e comparação em tempo constante |
| `src/pdf.js` | código próprio | **Relatório em PDF (GP-08)**: gerador mínimo que escreve o PDF direto (A4, só texto, fontes padrão), sem biblioteca |
| `csvRelatorio` em `src/server.js` | código próprio | Exportação em planilha CSV separada por `;`, que abre no Excel |

O app não gera PDF: ele baixa o arquivo pronto da API e o abre ou compartilha com os apps do aparelho.

### Infraestrutura

| Ferramenta | Versão | Uso |
|---|---|---|
| Docker / Docker Compose | - | Sobe banco e API, no desenvolvimento e no servidor |
| `node:24-alpine` | 24 | Imagem base da API |
| `postgres:18-alpine` | 18 | Banco de dados; no servidor, também o backup diário com `pg_dump` |
| `caddy:2-alpine` | 2 | HTTPS e certificado (Let's Encrypt ou próprio) na frente da API, no servidor |
| Neon Functions + Neon Postgres | Node.js 24 / PostgreSQL 18 | API e banco na nuvem, usados pelo app por padrão |
| CLI `neon` + `@neon/config` | 9.x / 1.x | Declarar (`neon.ts`) e publicar (`neon deploy`) a infraestrutura no Neon |

## Estrutura

```
.
├── android/              Projeto Android Studio (app Java)
│   └── app/src/main/java/br/gestaofinanceira/app/
│       ├── data/remote/  Retrofit: ApiClient, ApiService, DTOs, tratamento de erros
│       ├── data/local/   SessionManager (token JWT cifrado)
│       └── ui/           login, projetos, dashboard, common
├── backend/              API REST (Node.js) + migrações do PostgreSQL + dados de demonstração
├── neon.ts               Infraestrutura na nuvem (Neon): banco + API como Neon Function
├── docker-compose.yml    PostgreSQL + API para desenvolver (HTTP, localhost:3000)
├── servidor/             Produção no PC servidor: compose com Caddy (HTTPS) e backup
├── docs/                 Requisitos, telas e fluxos, endpoints, permissões, testes, decisões
│   └── referencias/      PDF do enunciado e imagens de exemplo (planilha e painel)
└── scripts/rodar.sh      Sobe banco + API, o emulador e instala o app
```

## Como rodar

O app usa, por padrão, a **API na nuvem** (Neon Functions + Neon Postgres, em HTTPS). Basta o Android Studio:
não é preciso Docker nem configurar banco.

1. Abrir a pasta `android/` no Android Studio, criar ou escolher um emulador (ou ligar um celular) e clicar em *Run*.
   Pela linha de comando: `cd android && ./gradlew installDebug`.
2. Entrar com um dos usuários de teste abaixo.

URL da API na nuvem: `https://br-silent-lab-bbm1kjno-api.compute.c-15.us-east-1.aws.neon.tech/api/v1/`
(teste rápido: abra `.../api/v1/status` no navegador). Ela fica em `android/gradle.properties`.

**Rodar com a API local (opcional, para desenvolver o backend):**

1. Banco + API: `docker compose up -d --build` (API em `localhost:3000`, Postgres em `localhost:5432`).
2. Instalar o app apontando para ela: `cd android && ./gradlew installDebug -PapiUrlDebug=http://10.0.2.2:3000/api/v1/`
   (`10.0.2.2` é o computador visto de dentro do emulador). Em aparelho físico, rode `adb reverse tcp:3000 tcp:3000`
   e use `-PapiUrlDebug=http://localhost:3000/api/v1/`.
3. Ou tudo de uma vez: `./scripts/rodar.sh`.

Para usar o servidor próprio do grupo, veja [docs/servidor-proprio.md](docs/servidor-proprio.md#5-apontar-o-app-para-o-servidor).

**Usuários de teste** (senha `senha123`):

| E-mail | Perfil |
|---|---|
| `coordenador@exemplo.com` | coordenador nos projetos 1, 2 e 3 (pode criar projetos) |
| `gestor@exemplo.com` | gestor só no projeto 1 |
| `consulta@exemplo.com` | consulta (somente leitura) nos projetos 1, 2 e 3 |

O projeto 1 reproduz a planilha de orçamento do enunciado; o projeto 3, os valores do painel financeiro (CA-01).

Para testar o tratamento de falhas, suba a API com `MOCK_DELAY_MS=1500` (atraso) ou `MOCK_FAIL_RATE=0.3` (30% das
requisições falham com 503), ou pare a API (`docker compose stop api`), ou ative o modo avião no emulador.

## API na nuvem (Neon)

A mesma API de `backend/` roda como uma **Neon Function** (Node.js 24, HTTPS público), na mesma região do banco
**Neon Postgres** (`aws-us-east-1`). Tudo é declarado em [`neon.ts`](neon.ts):

- `backend/src/funcao.mjs` é a entrada da função: sobe o servidor de `src/server.js` num endereço interno e repassa as
  requisições. As rotas são as mesmas da API local.
- O Neon injeta `DATABASE_URL`; `JWT_SECRET` é um segredo da função, lido do `.env.local` no deploy.
- As migrações e os dados de demonstração **não** rodam na função. Para aplicá-los a um banco Neon novo, rode a API
  local uma vez apontando para ele: `DATABASE_URL=<url do neon> SEED_DEMO=true node backend/src/server.js`.

Publicar uma nova versão (precisa de acesso ao projeto no Neon):

```bash
npm i -g neon            # CLI do Neon
neon login
neon env pull            # grava DATABASE_URL e afins em .env.local (fora do git)
echo "JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")" >> .env.local  # só na 1ª vez
(cd backend && npm ci)   # o deploy empacota o driver pg junto com a função
neon deploy --env .env.local
```

Observação: algumas redes (como a de visitantes da universidade) bloqueiam a porta 5432 do PostgreSQL. Isso afeta só
conexões diretas ao banco (DBeaver, API local apontando para o Neon); o app não é afetado, porque fala com a API
pela porta 443 (HTTPS).

## Gerar APK e AAB

```bash
cd android
export JAVA_HOME=~/android-studio/jbr   # se o JDK do sistema não tiver javac (ex.: só o JRE 25)
./gradlew testDebugUnitTest  # testes unitários (JUnit)
./gradlew connectedDebugAndroidTest  # testes Espresso no emulador (ver docs/testes.md)
./gradlew assembleDebug      # APK de teste: app/build/outputs/apk/debug/app-debug.apk
./gradlew bundleRelease      # AAB: app/build/outputs/bundle/release/app-release.aab
```

O AAB é assinado quando existe `android/keystore.properties` (fora do git), apontando para o keystore:

```bash
keytool -genkeypair -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
# android/keystore.properties
storeFile=upload.jks
storePassword=...
keyAlias=upload
keyPassword=...
```

Guarde o keystore e as senhas em local seguro: sem eles não dá para publicar atualizações.

O build release só aceita **HTTPS** (`network_security_config`) e usa `apiUrlRelease` de `android/gradle.properties`.

## Situação dos requisitos

| Código | Requisito | Situação | Onde no app |
|---|---|---|---|
| GP-01 | Login, seleção de projeto e perfis | ✅ | Login → Projetos; ações de escrita escondidas conforme o perfil (`Permissoes`) |
| GP-02 | Cadastro e consulta de projetos | ✅ | Menu do dashboard → Projeto (detalhe/edição); "Novo projeto" na lista |
| GP-03 | Rubricas e subrubricas | ✅ | Menu do dashboard → Rubricas (criar, editar, ver lançamentos) |
| GP-04 | Lançamento de receitas e despesas | ✅ | Lançamentos → Novo lançamento / Editar / Cancelar |
| GP-05 | Comprovantes (foto ou arquivo) | ✅ | Detalhe do lançamento: câmera, galeria ou PDF; tocar abre o arquivo |
| GP-06 | Dashboard por projeto | ✅ | Cartões, previsto × executado, gráfico de participação, resumo financeiro |
| GP-07 | Filtros, detalhamento e histórico | ✅ | Filtros de período, rubrica, tipo, situação e busca; detalhe; Histórico |
| GP-08 | Relatórios PDF e planilha | ✅ | "Download do relatório" (dashboard) e menu da lista (com os filtros) |
| GP-09 | Validações, confirmação e autoria | ✅ | Validação local + erros 422 nos campos, diálogo de confirmação, autoria e histórico |
| GP-10 | Alertas de rubrica | ✅ | Dashboard, rubricas e aviso logo após salvar um lançamento |

Detalhes e critérios de aceite em [docs/requisitos.md](docs/requisitos.md). O que falta, e em que ordem, está em [docs/gaps-e-plano.md](docs/gaps-e-plano.md).

## Documentação

- [Requisitos e critérios de aceite](docs/requisitos.md)
- [**Gaps e plano de implementação**](docs/gaps-e-plano.md) (o que falta e em que ordem)
- [Arquitetura](docs/arquitetura.md)
- [Telas e fluxos de navegação](docs/telas-e-fluxos.md), com [capturas de tela](docs/telas-e-fluxos.md#capturas-de-tela)
- [Endpoints consumidos](docs/api-endpoints.md)
- [Servidor próprio: banco + API em produção](docs/servidor-proprio.md)
- [Perfis de acesso e permissões do dispositivo](docs/permissoes.md)
- [Plano de testes](docs/testes.md)
- [Decisões pendentes](docs/decisoes.md)
