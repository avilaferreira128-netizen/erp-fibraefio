/* Conversa com a planilha (modo normal) ou guarda no navegador (modo demonstração). */
(function () {
  const TABELAS = ['produtos', 'materiais', 'compras', 'ajustes', 'pedidos', 'producao', 'lancamentos', 'config'];
  const guarda = {
    ler(k) { try { return localStorage.getItem('fibraefio.' + k) || ''; } catch { return ''; } },
    gravar(k, v) { try { v ? localStorage.setItem('fibraefio.' + k, v) : localStorage.removeItem('fibraefio.' + k); } catch { /* navegador sem armazenamento */ } }
  };
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const urlValida = u => /^https:\/\/script\.google\.com\/(a\/)?macros\/.+\/exec$/.test(u) || (local && /^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(u));
  const url = () => (window.ERP_CONFIG && window.ERP_CONFIG.url) || guarda.ler('url');

  async function chamar(corpo, endereco) {
    let r;
    /* text/plain evita a checagem prévia do navegador, que o Apps Script não responde. */
    try { r = await fetch(endereco || url(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) }); }
    catch { throw Object.assign(new Error('Sem conexão com a planilha. Confira a internet e o endereço.'), { rede: true }); }
    let j;
    try { j = await r.json(); } catch { throw Object.assign(new Error('A planilha não respondeu como esperado. Confira se a implantação está com acesso para "Qualquer pessoa".'), { rede: true }); }
    if (!j.ok) throw Object.assign(new Error(j.erro), { sessao: j.erro === 'sessao', conflito: j.erro === 'conflito' });
    return j;
  }

  const vazio = () => Object.fromEntries(TABELAS.map(t => [t, []]));
  let demo = null;

  window.Banco = {
    TABELAS, vazio, urlValida, url,
    urlFixa: () => !!(window.ERP_CONFIG && window.ERP_CONFIG.url),
    logado: () => !!(guarda.ler('token') && url()),
    emDemo: () => !!demo,
    async entrar(endereco, senha) {
      const j = await chamar({ acao: 'entrar', senha }, endereco);
      if (!this.urlFixa()) guarda.gravar('url', endereco);
      guarda.gravar('token', j.token);
      demo = null;
    },
    sair() { guarda.gravar('token', ''); demo = null; },
    abrirDemo() { demo = window.dadosDeExemplo(); },
    async carregar() {
      if (demo) return { dados: JSON.parse(JSON.stringify(demo)), planilha: '' };
      const j = await chamar({ acao: 'carregar', token: guarda.ler('token') });
      return { dados: Object.assign(vazio(), j.dados), planilha: j.planilha };
    },
    async salvar(linhas) {
      if (!demo) return (await chamar({ acao: 'salvar', token: guarda.ler('token'), linhas })).linhas;
      return linhas.map(({ t, r }) => {
        r = JSON.parse(JSON.stringify(Object.assign({}, r, { versao: (r.versao || 0) + 1, atualizado: new Date().toISOString() })));
        const i = demo[t].findIndex(x => x.id === r.id);
        if (r.excluido) { if (i >= 0) demo[t].splice(i, 1); } else if (i >= 0) demo[t][i] = r; else demo[t].push(r);
        return { t, r };
      });
    },
    async trocarSenha(atual, nova) {
      const j = await chamar({ acao: 'trocarSenha', token: guarda.ler('token'), atual, nova });
      guarda.gravar('token', j.token);
    }
  };
})();
