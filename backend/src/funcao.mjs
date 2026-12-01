// Entrada da API no Neon Functions (declarada em neon.ts, na raiz do repositório).
//
// O Neon Functions espera um objeto com `fetch(request) => Response`. Em vez de reescrever as rotas,
// este adaptador sobe o mesmo servidor HTTP de src/server.js num endereço interno (127.0.0.1, porta
// livre) e repassa cada requisição para ele. O DATABASE_URL é injetado pelo Neon; JWT_SECRET vem do
// neon.ts. As migrações e os dados de demonstração não rodam aqui: são aplicados uma vez pela API
// local apontando para o banco do Neon (ver README, "API na nuvem").

import api from './server.js';

const { servidor } = api;

const porta = new Promise((resolve, reject) => {
  servidor.once('error', reject);
  servidor.listen(0, '127.0.0.1', () => resolve(servidor.address().port));
});

// Cabeçalhos que valem só para a conexão externa e não devem ser repassados.
const SALTO_A_SALTO = ['connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'host', 'content-length'];

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const cabecalhos = new Headers(request.headers);
    for (const nome of SALTO_A_SALTO) cabecalhos.delete(nome);

    const temCorpo = request.method !== 'GET' && request.method !== 'HEAD';
    const resposta = await fetch(`http://127.0.0.1:${await porta}${url.pathname}${url.search}`, {
      method: request.method,
      headers: cabecalhos,
      body: temCorpo ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
    });

    const saida = new Headers(resposta.headers);
    for (const nome of SALTO_A_SALTO) saida.delete(nome);
    return new Response(resposta.body, { status: resposta.status, headers: saida });
  },
};
