/* Telas do ERP. */
(function () {
  const C = window.Calc, B = window.Banco;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rs = v => (C.cent(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const qt = v => C.n(v).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  const paraCampo = v => C.preenchido(v) ? String(v).replace('.', ',') : '';
  const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  const hoje = () => iso(new Date());
  const somaDias = (s, k) => { const [a, m, d] = s.split('-').map(Number); return iso(new Date(a, m - 1, d + k)); };
  const dt = s => /^\d{4}-\d\d-\d\d/.test(s || '') ? s.slice(8, 10) + '/' + s.slice(5, 7) + (s.slice(0, 4) === hoje().slice(0, 4) ? '' : '/' + s.slice(2, 4)) : '';
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const nomeMes = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const maisMes = (ym, k) => iso(new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + k, 1)).slice(0, 7);
  const plural = (q, um, varios) => qt(q) + ' ' + (C.n(q) === 1 ? um : varios);

  const CANAIS = ['TikTok Shop', 'Instagram', 'WhatsApp', 'Venda direta'];
  const STATUS = ['A enviar', 'Enviado', 'Entregue', 'Devolvido', 'Cancelado'];
  const COR_STATUS = { 'A enviar': 'al', Enviado: 'in', Entregue: 'ok', Devolvido: 'er', Cancelado: '' };
  const CAT_SAIDA = ['Divulgação', 'Ferramentas', 'Frete e correio', 'Impostos', 'Contador', 'Internet e telefone', 'Retirada das sócias', 'Outros'];
  const CAT_ENTRADA = ['Dinheiro colocado na loja', 'Outros'];
  const IC = {
    painel: '<path d="M4 13h7V4H4zM13 20h7v-9h-7zM4 20h7v-4H4zM13 8h7V4h-7z"/>',
    pedidos: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
    bolsas: '<path d="M4 10h16l-1.500 10h-13zM8.500 10V8a3.500 3.500 0 0 1 7 0v2"/>',
    producao: '<circle cx="11" cy="12" r="7"/><path d="M5.500 9q6 1 9 8M8 5.800q6 2.200 8.500 9M18 16q2 2 3 5"/>',
    materiais: '<path d="M7 4h10v3H7zM7 17h10v3H7zM8.500 7v10M15.500 7v10M8.500 10h7M8.500 13.500h7"/>',
    financeiro: '<path d="M4 7h16v11H4zM4 11h16M15 15h2"/>',
    preco: '<path d="M4 12l8-8h8v8l-8 8zM16 8h.01"/>',
    ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    mais: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>', soma: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    sair: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>'
  };
  const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
  const desenhoBolsa = tom => `<svg viewBox="0 0 100 90" aria-hidden="true"><path d="M31 40V28a19 19 0 0 1 38 0v12" fill="none" stroke="${tom}" stroke-width="8" stroke-linecap="round"/><path d="M8 37h84l-7 44a6 6 0 0 1-6 5H21a6 6 0 0 1-6-5z" fill="${tom}"/><g fill="none" stroke="#0000002e" stroke-width="2">${[48, 58, 68, 78].map((y, i) => { const w = 9 - i * .25; return `<path d="M${50 - w * 4} ${y}${`q${w / 2} 6 ${w} 0`.repeat(8)}"/>`; }).join('')}</g><rect x="38" y="42" width="24" height="7" rx="2" fill="#d9b061"/></svg>`;

  const PAGINAS = { painel: 'Painel', pedidos: 'Pedidos', bolsas: 'Bolsas', producao: 'Produção', materiais: 'Materiais', financeiro: 'Financeiro', preco: 'Preço ideal', ajustes: 'Configurações' };
  const E = { d: null, x: null, url: '', lidoEm: 0, filtro: 'Todos', busca: '', mes: hoje().slice(0, 7), arquivadas: false, calc: { produto: '', custo: '', margem: null, afiliado: 0, preco: '' } };
  const pagina = () => PAGINAS[location.hash.slice(1)] ? location.hash.slice(1) : 'painel';
  const achar = (t, id) => E.d[t].find(r => r.id === id);
  const nomeBolsa = p => [p.nome, p.cor].filter(Boolean).join(' ');
  const materiaisOrdenados = () => [...E.d.materiais].sort((a, b) => a.nome.localeCompare(b.nome));
  const tomSeguro = t => /^#[0-9a-f]{6}$/i.test(t || '') ? t : '#8a2a40';

  /* ---------- avisos, gravação e leitura ---------- */
  let relogio;
  function avisar(texto, erro) {
    const a = $('#aviso'); a.textContent = texto; a.className = erro ? 'on er' : 'on';
    clearTimeout(relogio); relogio = setTimeout(() => { a.className = ''; }, erro ? 7000 : 3200);
  }
  function aplicar(linhas) {
    for (const { t, r } of linhas) {
      const l = E.d[t], i = l.findIndex(x => x.id === r.id);
      if (r.excluido) { if (i >= 0) l.splice(i, 1); } else if (i >= 0) l[i] = r; else l.push(r);
    }
    E.x = C.indices(E.d);
  }
  async function ler(silencioso) {
    try {
      const j = await B.carregar();
      E.d = j.dados; E.url = j.planilha; E.x = C.indices(E.d); E.lidoEm = Date.now();
      return true;
    } catch (e) {
      if (e.sessao) { B.sair(); telaEntrada('Sua sessão terminou. Entre de novo.'); return false; }
      if (!silencioso) throw e;
      return false;
    }
  }
  async function salvar(linhas, ok) {
    try {
      aplicar(await B.salvar(linhas.map(([t, r]) => ({ t, r }))));
    } catch (e) {
      if (e.sessao) { if (janela.open) janela.close(); B.sair(); telaEntrada('Sua sessão terminou. Entre de novo.'); }
      if (e.conflito || e.rede) {
        const leu = await ler(true);
        if (leu) desenhar();
        if (e.conflito) throw new Error('Este registro já foi salvo ou mudou em outro aparelho. Feche, confira a lista atualizada e abra de novo.');
        throw new Error(e.message + ' Antes de repetir, confira se o registro já entrou na lista.');
      }
      throw e;
    }
    desenhar();
    if (ok) avisar(ok);
  }
  /* Para botões de um toque, fora de formulário. */
  async function rapido(bt, linhas, ok) {
    if (bt) bt.disabled = true;
    avisar('Salvando…');
    try { await salvar(linhas, ok); } catch (e) { avisar(e.message, true); if (bt) bt.disabled = false; }
  }

  /* ---------- formulários ---------- */
  const janela = $('#janela');
  let atual = null;
  function campo(o) {
    const at = `name="${o.n}" id="c-${o.n}"${o.obrig ? ' required' : ''}`;
    let el;
    if (o.tipo === 'marcar') return `<label class="marcar"><input type="checkbox" name="${o.n}"${o.v ? ' checked' : ''}>${esc(o.l)}</label>`;
    if (o.op) el = `<select ${at}>${o.op.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}"${String(v) === String(o.v == null ? '' : o.v) ? ' selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
    else if (o.tipo === 'texto') el = `<textarea ${at} rows="2">${esc(o.v)}</textarea>`;
    else if (o.tipo === 'num') el = `<input ${at} inputmode="decimal" autocomplete="off" value="${esc(paraCampo(o.v))}">`;
    else el = `<input ${at} type="${o.tipo || 'text'}" value="${esc(o.v)}"${o.tipo === 'file' ? ` accept="${o.aceita}"` : ' autocomplete="off"'}>`;
    return `<label class="cp ${o.w || ''}"><span>${esc(o.l)}</span>${el}${o.dica ? `<small>${esc(o.dica)}</small>` : ''}</label>`;
  }
  function abrir(o) {
    atual = o;
    janela.innerHTML = `<form novalidate><div class="jtopo"><h2 id="janela-titulo">${esc(o.titulo)}</h2><button type="button" class="fechar" data-a="fechar" aria-label="Fechar">${ic('x')}</button></div>
      <div class="jcorpo">${o.corpo}</div>
      ${o.salvar ? `<div class="jpe">${o.excluir ? '<button type="button" class="bt per" data-a="excluir">Excluir</button>' : ''}<button class="bt pri">${esc(o.botao || 'Salvar')}</button></div>` : ''}</form>`;
    if (o.montar) o.montar($('form', janela));
    if (!janela.open) janela.showModal();
  }
  function lerForm(f) {
    const r = {};
    for (const el of f.elements) if (el.name) r[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'file' ? el.files[0] : el.inputMode === 'decimal' ? (el.value.trim() ? C.numero(el.value) : '') : el.value.trim();
    return r;
  }
  function erroForm(m) {
    const c = $('.jcorpo', janela); if (!c) return avisar(m, true);
    $$('.erro', c).forEach(x => x.remove());
    c.insertAdjacentHTML('afterbegin', `<p class="erro" role="alert">${esc(m)}</p>`); c.scrollTop = 0;
  }
  async function comTrava(f, fn) {
    const bts = $$('.jpe button', f), txt = bts.map(b => b.textContent);
    bts.forEach(b => { b.disabled = true; }); bts[bts.length - 1].textContent = 'Salvando…';
    try { await fn(); if (janela.open) janela.close(); }
    catch (e) { erroForm(e.message); bts.forEach((b, i) => { b.disabled = false; b.textContent = txt[i]; }); }
  }
  janela.addEventListener('submit', ev => {
    ev.preventDefault();
    const o = atual, f = ev.target, falta = $$('[required]', f).find(x => !x.value.trim());
    if (falta) { erroForm('Preencha o campo "' + falta.closest('.cp').querySelector('span').textContent + '".'); falta.focus(); return; }
    comTrava(f, () => o.salvar(lerForm(f), f));
  });
  function confirmar(titulo, texto, botao, fn) {
    abrir({ titulo, corpo: `<p class="cp">${esc(texto)}</p>`, botao, salvar: fn });
  }
  const excluir = (t, r, titulo, texto) => () => confirmar(titulo, texto, 'Excluir', () => salvar([[t, Object.assign({}, r, { excluido: true })]], 'Excluído.'));
  const exigir = (ok, m) => { if (!ok) throw new Error(m); };

  /* ---------- pedidos ---------- */
  const linhaItem = i => `<div class="item"><select aria-label="Bolsa" data-i="p"><option value="">Escolha a bolsa</option>${E.d.produtos.filter(p => !p.arquivado || p.id === i.p).map(p => `<option value="${esc(p.id)}"${p.id === i.p ? ' selected' : ''}>${esc(nomeBolsa(p))} (${qt(E.x.estoqueProduto(p.id))} em estoque)</option>`).join('')}${i.nome && !E.x.produtos.has(i.p) ? `<option value="${esc(i.p || '-')}" selected>${esc(i.nome)}</option>` : ''}</select><input aria-label="Quantidade" data-i="q" inputmode="numeric" value="${esc(paraCampo(i.q))}"><input aria-label="Preço de cada" data-i="preco" inputmode="decimal" placeholder="Preço" value="${esc(paraCampo(i.preco))}"><button type="button" data-a="tirar" aria-label="Tirar item">${ic('x')}</button></div>`;

  function formPedido(p) {
    const novo = !p;
    p = p || { id: novoId(), canal: 'TikTok Shop', data: hoje(), status: 'A enviar', itens: [{ q: 1 }], prazo: somaDias(hoje(), C.n(E.x.cfg.diasEnvio)) };
    const antigos = p.itens || [];
    const itensDe = f => $$('.item', f).map(l => {
      const v = k => $(`[data-i=${k}]`, l).value, id = v('p') === '-' ? '' : v('p');
      const velho = antigos.find(i => (i.p || '') === id && i.nome), prod = E.x.produtos.get(id);
      return { p: id, nome: velho ? velho.nome : prod ? nomeBolsa(prod) : '', q: C.numero(v('q')), preco: C.numero(v('preco')), custo: velho ? velho.custo : prod ? E.x.custoProduto(prod).total : 0 };
    });
    function montarPedido(v, f) {
      const itens = itensDe(f).filter(i => i.nome);
      const r = Object.assign({}, p, v, { itens, resumo: itens.map(i => qt(i.q) + 'x ' + i.nome).join(', ') });
      const t = v.canal === 'TikTok Shop' ? C.taxasTikTok(itens, v.desconto, v.afiliado, v.data, E.x.cfg) : { comissao: 0, fixa: 0, frete: 0, afiliado: 0, total: 0 };
      if (v.status === 'Devolvido') { t.comissao = t.fixa = t.afiliado = 0; t.total = t.frete; }
      if (!v.taxaManual) r.taxas = t.total;
      r.imposto = C.cent((C.soma(itens, i => i.q * i.preco) - C.n(v.desconto)) * C.n(E.x.cfg.imposto) / 100);
      if (!novo && p.data === r.data && JSON.stringify(p.itens) === JSON.stringify(itens) && C.n(p.desconto) === C.n(v.desconto)) r.imposto = C.n(p.imposto);
      return { r, t };
    }
    function atualizar(f) {
      const v = lerForm(f), tk = v.canal === 'TikTok Shop', { r, t } = montarPedido(v, f), x = C.resultado(r);
      $('#c-afiliado', f).closest('.cp').hidden = !tk;
      $('#c-taxas', f).closest('.cp').hidden = !v.taxaManual;
      $('[name=voltouEstoque]', f).closest('label').hidden = v.status !== 'Devolvido';
      $('#c-recebido', f).closest('.cp').hidden = !v.recebidoEm;
      const taxa = tk && !v.taxaManual && !(v.recebidoEm && C.preenchido(v.recebido)) ? `Taxas do TikTok (${[['comissão', t.comissao], ['por item', t.fixa], ['frete grátis', t.frete], ['afiliado', t.afiliado]].filter(a => a[1]).map(a => a[0] + ' ' + rs(a[1])).join(', ') || 'nenhuma'})` : 'Taxas';
      $('.resumo', f).innerHTML = `<div class="conta-l"><div class="par"><span>Venda</span><b>${rs(x.receita)}</b></div><div class="par"><span>${taxa}</span><b>− ${rs(x.taxas)}</b></div><div class="par"><span>Custo das bolsas</span><b>− ${rs(x.custo)}</b></div>${x.imposto + x.envio ? `<div class="par"><span>Imposto e envio</span><b>− ${rs(x.imposto + x.envio)}</b></div>` : ''}<div class="par tot"><span>Lucro do pedido</span><b class="${x.lucro < 0 ? 'neg' : ''}">${rs(x.lucro)}</b></div></div>`;
    }
    abrir({
      titulo: novo ? 'Novo pedido' : 'Pedido ' + (p.numero || ''),
      corpo: campo({ n: 'canal', l: 'Onde vendeu', op: CANAIS, v: p.canal, w: 't' }) + campo({ n: 'data', l: 'Data', tipo: 'date', v: p.data, w: 't', obrig: 1 }) + campo({ n: 'status', l: 'Situação', op: STATUS, v: p.status, w: 't' })
        + `<div class="itens"><b>Bolsas</b>${antigos.map(linhaItem).join('')}<button type="button" class="bt mini" data-a="mais-item" style="justify-self:start">${ic('soma')}Outra bolsa</button></div>`
        + campo({ n: 'cliente', l: 'Cliente', v: p.cliente, w: 'm' }) + campo({ n: 'numero', l: 'Número do pedido', v: p.numero, w: 'm', dica: novo ? 'Em branco, o ERP numera.' : '' })
        + campo({ n: 'desconto', l: 'Desconto seu (R$)', tipo: 'num', v: p.desconto || '', w: 't' }) + campo({ n: 'frete', l: 'Frete cobrado (R$)', tipo: 'num', v: p.frete || '', w: 't' }) + campo({ n: 'envio', l: 'Envio que você pagou (R$)', tipo: 'num', v: p.envio || '', w: 't' })
        + campo({ n: 'afiliado', l: 'Comissão de afiliado (%)', tipo: 'num', v: p.afiliado || '', w: 't' }) + campo({ n: 'prazo', l: 'Enviar até', tipo: 'date', v: p.prazo, w: 't' }) + campo({ n: 'rastreio', l: 'Rastreio', v: p.rastreio, w: 't' })
        + campo({ n: 'recebidoEm', l: 'Dinheiro caiu em', tipo: 'date', v: p.recebidoEm, w: 't' }) + campo({ n: 'recebido', l: 'Valor que caiu (R$)', tipo: 'num', v: p.recebido, w: 't', dica: 'Com ele, o lucro usa a taxa real.' })
        + campo({ n: 'voltouEstoque', l: 'A bolsa voltou em bom estado para o estoque', tipo: 'marcar', v: p.voltouEstoque })
        + campo({ n: 'contato', l: 'Contato e endereço', tipo: 'texto', v: p.contato, w: 'm' }) + campo({ n: 'obs', l: 'Observações', tipo: 'texto', v: p.obs, w: 'm' })
        + campo({ n: 'taxaManual', l: 'Digitar as taxas em vez de calcular', tipo: 'marcar', v: p.taxaManual }) + campo({ n: 'taxas', l: 'Taxas (R$)', tipo: 'num', v: p.taxas || '', w: 't' })
        + '<div class="resumo"></div>',
      montar(f) {
        f.addEventListener('input', ev => {
          if (ev.target.dataset.i === 'p') { const pr = E.x.produtos.get(ev.target.value), pc = $('[data-i=preco]', ev.target.closest('.item')); if (pr && pr.preco) pc.value = paraCampo(pr.preco); }
          if (ev.target.name === 'data' && novo && ev.target.value) $('#c-prazo', f).value = somaDias(ev.target.value, C.n(E.x.cfg.diasEnvio));
          atualizar(f);
        });
        atual.atualizar = () => atualizar(f); atualizar(f);
      },
      excluir: novo ? null : excluir('pedidos', p, 'Excluir pedido?', 'O pedido sai das contas e as bolsas voltam para o estoque. Se a venda foi desfeita, prefira mudar a situação para Cancelado.'),
      async salvar(v, f) {
        const { r } = montarPedido(v, f);
        exigir(r.itens.length, 'Escolha pelo menos uma bolsa. Se a lista está vazia, cadastre a bolsa primeiro.');
        exigir(r.itens.every(i => i.q > 0 && Number.isInteger(i.q)), 'A quantidade precisa ser um número inteiro.');
        exigir(r.itens.every(i => i.preco > 0), 'Coloque o preço de cada bolsa.');
        if (!r.numero) r.numero = 'FF-' + String(1 + Math.max(0, ...E.d.pedidos.map(x => +(/^FF-(\d+)$/.exec(x.numero) || [])[1] || 0))).padStart(3, '0');
        exigir(!E.d.pedidos.some(x => x.id !== r.id && String(x.numero) === r.numero && x.canal === r.canal), 'Já existe um pedido com esse número.');
        if (['Enviado', 'Entregue'].includes(r.status) && !r.enviadoEm) r.enviadoEm = hoje();
        if (!r.recebidoEm) r.recebido = '';
        await salvar([['pedidos', r]], 'Pedido salvo.');
        const falta = r.status === 'A enviar' && r.itens.find(i => E.x.estoqueProduto(i.p) < 0);
        if (falta) avisar('Pedido salvo. Falta bolsa no estoque: ' + falta.nome + '. Coloque na produção.');
      }
    });
  }
  function formEnviar(p) {
    abrir({ titulo: 'Marcar como enviado', botao: 'Marcar enviado', corpo: campo({ n: 'enviadoEm', l: 'Enviado em', tipo: 'date', v: hoje(), w: 'm', obrig: 1 }) + campo({ n: 'rastreio', l: 'Rastreio', v: p.rastreio, w: 'm' }) + campo({ n: 'envio', l: 'Quanto você pagou de envio (R$)', tipo: 'num', v: p.envio || '', w: 'm', dica: 'Deixe em branco se a etiqueta é do TikTok.' }), salvar: v => salvar([['pedidos', Object.assign({}, p, v, { envio: C.n(v.envio), status: 'Enviado' })]], 'Pedido enviado.') });
  }
  function formReceber(p) {
    abrir({ titulo: 'O dinheiro caiu', botao: 'Confirmar', corpo: campo({ n: 'recebidoEm', l: 'Caiu em', tipo: 'date', v: hoje(), w: 'm', obrig: 1 }) + campo({ n: 'recebido', l: 'Valor que caiu (R$)', tipo: 'num', v: C.aReceber(p), w: 'm', obrig: 1, dica: 'Está com a estimativa. Troque pelo valor exato do repasse.' }), salvar: v => salvar([['pedidos', Object.assign({}, p, v)]], 'Recebimento registrado.') });
  }

  /* ---------- importação ---------- */
  function formImportar() {
    let lido = null;
    abrir({
      titulo: 'Importar pedidos do TikTok Shop', botao: 'Importar',
      corpo: `<p class="cp">No Seller Center, abra Pedidos, exporte a lista e escolha o arquivo aqui. Pedidos que já estão no ERP só atualizam a situação e o rastreio.</p>` + campo({ n: 'arq', l: 'Arquivo .xlsx ou .csv', tipo: 'file', aceita: '.csv,.xlsx' }) + '<div class="itens" id="previa"></div>',
      montar(f) {
        $('#c-arq', f).addEventListener('change', async ev => {
          lido = null; $$('.erro', f).forEach(x => x.remove()); $('#previa', f).innerHTML = '';
          try {
            const r = await window.Importar.arquivo(ev.target.files[0]);
            exigir(r.pedidos.length, 'Não achei pedidos pagos neste arquivo.');
            lido = r;
            const chaves = new Map(); r.pedidos.forEach(p => p.itens.forEach(i => chaves.set(i.chave, i)));
            const prod = E.d.produtos.filter(p => !p.arquivado);
            const palpite = i => (prod.find(p => p.sku && window.Importar.limpo(p.sku) === window.Importar.limpo(i.sku)) || prod.find(p => window.Importar.limpo(nomeBolsa(p)) === window.Importar.limpo(i.nome)) || {}).id || '';
            const ja = r.pedidos.filter(p => E.d.pedidos.some(x => x.canal === 'TikTok Shop' && String(x.numero) === p.numero)).length;
            $('#previa', f).innerHTML = `<p><b>${plural(r.pedidos.length - ja, 'pedido novo', 'pedidos novos')}</b>, ${plural(ja, 'já cadastrado', 'já cadastrados')}${r.naoPagos ? `, ${qt(r.naoPagos)} sem pagamento (não entra)` : ''}.</p>${r.desconhecidos.length ? `<p class="fraco">Não reconheci a situação "${esc(r.desconhecidos.join('", "'))}". Pedidos novos entram como A enviar; confira depois.</p>` : ''}<b>Qual bolsa do ERP é cada produto?</b>${[...chaves].map(([k, i]) => `<label class="cp"><span>${esc(i.nome)}${i.sku ? ' (' + esc(i.sku) + ')' : ''}</span><select data-chave="${esc(k)}"><option value="">Escolha a bolsa</option>${prod.map(p => `<option value="${esc(p.id)}"${p.id === palpite(i) ? ' selected' : ''}>${esc(nomeBolsa(p))}</option>`).join('')}</select></label>`).join('')}`;
          } catch (e) { erroForm(e.message); }
        });
      },
      async salvar(v, f) {
        exigir(lido, 'Escolha o arquivo de pedidos.');
        const de = Object.fromEntries($$('[data-chave]', f).map(s => [s.dataset.chave, s.value]));
        const cfg = E.x.cfg, linhas = []; let mudaram = 0;
        for (const p of lido.pedidos) {
          const ja = E.d.pedidos.find(x => x.canal === 'TikTok Shop' && String(x.numero) === p.numero);
          if (ja) {
            const ordem = { 'A enviar': 0, Enviado: 1, Entregue: 2, Cancelado: 3, Devolvido: 4 };
            const n = Object.assign({}, ja, { status: ordem[p.status] > ordem[ja.status] ? p.status : ja.status, rastreio: p.rastreio || ja.rastreio, enviadoEm: ja.enviadoEm || p.enviadoEm });
            if (n.status !== ja.status || n.rastreio !== ja.rastreio || n.enviadoEm !== ja.enviadoEm) { linhas.push(['pedidos', n]); mudaram++; }
            continue;
          }
          const itens = p.itens.map(i => {
            const pr = E.x.produtos.get(de[i.chave]);
            exigir(pr, 'Escolha qual bolsa do ERP é "' + i.nome + '". Se ela não existe, cadastre em Bolsas antes de importar.');
            return { p: pr.id, nome: nomeBolsa(pr), q: i.q, preco: i.preco, custo: E.x.custoProduto(pr).total };
          });
          const data = p.data || hoje();
          linhas.push(['pedidos', { id: novoId(), numero: p.numero, canal: 'TikTok Shop', data, cliente: p.cliente, contato: '', resumo: itens.map(i => qt(i.q) + 'x ' + i.nome).join(', '), itens, desconto: 0, frete: 0, envio: 0, afiliado: 0, taxas: C.taxasTikTok(itens, 0, 0, data, cfg).total, taxaManual: false, imposto: C.cent(C.soma(itens, i => i.q * i.preco) * C.n(cfg.imposto) / 100), status: p.status, prazo: somaDias(data, C.n(cfg.diasEnvio)), enviadoEm: p.enviadoEm, rastreio: p.rastreio, recebidoEm: '', recebido: '', voltouEstoque: false, obs: '' }]);
        }
        exigir(linhas.length, 'Está tudo em dia: nenhum pedido novo ou mudança neste arquivo.');
        const total = linhas.length;
        while (linhas.length) await salvar(linhas.splice(0, 200));
        avisar(`${plural(total - mudaram, 'pedido novo', 'pedidos novos')}, ${plural(mudaram, 'atualizado', 'atualizados')}.`);
      }
    });
  }

  /* ---------- bolsas ---------- */
  const linhaFicha = i => `<div class="item dois"><select aria-label="Material" data-i="m"><option value="">Escolha o material</option>${materiaisOrdenados().map(m => `<option value="${esc(m.id)}"${m.id === i.m ? ' selected' : ''}>${esc(m.nome)} (${esc(m.unidade)})</option>`).join('')}</select><input aria-label="Quanto usa" data-i="q" inputmode="decimal" placeholder="Quanto usa" value="${esc(paraCampo(i.q))}"><button type="button" data-a="tirar" aria-label="Tirar material">${ic('x')}</button></div>`;
  async function reduzirFoto(arq) {
    let img;
    try { img = await createImageBitmap(arq); } catch { throw new Error('Não consegui abrir a foto. Use JPG ou PNG.'); }
    for (const [lado, q] of [[420, .72], [320, .65], [240, .6]]) {
      const k = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const s = c.toDataURL('image/jpeg', q); if (s.length < 45000) return s;
    }
    throw new Error('A foto ficou grande demais. Tente outra.');
  }
  function formBolsa(p, copia) {
    const novo = !p || copia;
    p = Object.assign({ nome: '', cor: '', tom: '#8a2a40', ficha: [], minimo: 0 }, p, novo ? { id: novoId(), versao: 0 } : {});
    if (copia) Object.assign(p, { cor: '', sku: '', foto: '' });
    const ficha = f => $$('.item', f).map(l => ({ m: $('[data-i=m]', l).value, q: C.numero($('[data-i=q]', l).value) })).filter(i => i.m);
    function atualizar(f) {
      const v = lerForm(f), c = E.x.custoProduto({ ficha: ficha(f), horas: v.horas }), t = C.taxasTikTok([{ q: 1, preco: v.preco }], 0, 0, hoje(), E.x.cfg).total, lucro = C.n(v.preco) - t - c.total - C.n(v.preco) * C.n(E.x.cfg.imposto) / 100;
      $('.resumo', f).innerHTML = `<div class="conta-l"><div class="par"><span>Material</span><b>${rs(c.material)}</b></div><div class="par"><span>Seu trabalho (${rs(E.x.cfg.valorHora)} por hora)</span><b>${rs(c.trabalho)}</b></div><div class="par tot"><span>Custo da bolsa</span><b>${rs(c.total)}</b></div>${v.preco ? `<div class="par"><span>Lucro vendendo no TikTok Shop</span><b class="${lucro < 0 ? 'neg' : 'pos'}">${rs(lucro)}</b></div>` : ''}</div>`;
    }
    abrir({
      titulo: copia ? 'Copiar em outra cor' : novo ? 'Nova bolsa' : 'Editar bolsa',
      corpo: campo({ n: 'nome', l: 'Nome', v: p.nome, w: 'm', obrig: 1 }) + campo({ n: 'cor', l: 'Cor', v: p.cor, w: 't' }) + campo({ n: 'tom', l: 'Tom', tipo: 'color', v: tomSeguro(p.tom), w: 'um' })
        + campo({ n: 'preco', l: 'Preço (R$)', tipo: 'num', v: p.preco || '', w: 't' }) + campo({ n: 'horas', l: 'Horas para fazer', tipo: 'num', v: p.horas || '', w: 't' }) + campo({ n: 'sku', l: 'SKU', v: p.sku, w: 't', dica: 'Use o mesmo no TikTok Shop.' })
        + (novo ? campo({ n: 'inicial', l: 'Prontas agora', tipo: 'num', v: '', w: 't' }) : '') + campo({ n: 'minimo', l: 'Avisar com menos de', tipo: 'num', v: p.minimo || '', w: 't' }) + campo({ n: 'medidas', l: 'Medidas', v: p.medidas, w: 't' }) + campo({ n: 'peso', l: 'Peso com embalagem (g)', tipo: 'num', v: p.peso || '', w: 't' })
        + `<div class="itens"><b>Materiais de uma bolsa</b>${E.d.materiais.length ? '' : '<p class="fraco">Cadastre os fios, pingentes e a embalagem em Materiais para o ERP calcular o custo.</p>'}${(p.ficha || []).map(linhaFicha).join('')}<button type="button" class="bt mini" data-a="mais-material" style="justify-self:start"${E.d.materiais.length ? '' : ' disabled'}>${ic('soma')}Material</button></div>`
        + campo({ n: 'arq', l: p.foto ? 'Trocar foto' : 'Foto', tipo: 'file', aceita: 'image/*', w: 'm' }) + campo({ n: 'obs', l: 'Observações', tipo: 'texto', v: p.obs, w: 'm' })
        + (novo ? '' : campo({ n: 'arquivado', l: 'Arquivar (não vendo mais este modelo)', tipo: 'marcar', v: p.arquivado })) + '<div class="resumo"></div>',
      montar(f) { atual.atualizar = () => atualizar(f); f.addEventListener('input', atual.atualizar); atualizar(f); },
      excluir: novo ? null : excluir('produtos', p, 'Excluir bolsa?', 'Os pedidos antigos continuam com o nome dela. Se você só parou de vender, prefira arquivar.'),
      async salvar(v, f) {
        const fi = ficha(f);
        exigir(fi.every(i => i.q > 0), 'Coloque quanto usa de cada material.');
        exigir(!v.sku || !E.d.produtos.some(x => x.id !== p.id && x.sku && x.sku.toLowerCase() === v.sku.toLowerCase()), 'Outra bolsa já usa esse SKU.');
        const foto = v.arq ? await reduzirFoto(v.arq) : p.foto || '', r = Object.assign({}, p, v, { ficha: fi, foto });
        const inicial = C.n(v.inicial); delete r.arq; delete r.inicial;
        const linhas = [['produtos', r]];
        if (inicial > 0) linhas.push(['ajustes', { id: novoId(), data: hoje(), tipo: 'produto', item: r.id, nome: nomeBolsa(r), qtd: inicial, motivo: 'Estoque inicial' }]);
        await salvar(linhas, 'Bolsa salva.');
      }
    });
  }
  function formAcerto(tipo, r) {
    const mat = tipo === 'material', tem = mat ? E.x.estoqueMaterial(r.id) : E.x.estoqueProduto(r.id), nome = mat ? r.nome : nomeBolsa(r);
    abrir({
      titulo: 'Acertar estoque: ' + nome,
      corpo: `<p class="cp">O ERP conta <b>${qt(tem)}${mat ? ' ' + esc(r.unidade) : ''}</b>. Conte o que você tem de verdade e coloque aqui.</p>` + campo({ n: 'real', l: 'Tenho agora', tipo: 'num', v: '', w: 'm', obrig: 1 }) + campo({ n: 'motivo', l: 'Motivo', op: ['Contagem', 'Perda ou defeito', 'Uso próprio ou presente', 'Outro'], v: 'Contagem', w: 'm' }),
      async salvar(v) {
        const dif = Math.round((C.n(v.real) - tem) * 1000) / 1000; exigir(dif, 'O estoque já está com esse número.');
        await salvar([['ajustes', { id: novoId(), data: hoje(), tipo, item: r.id, nome, qtd: dif, motivo: v.motivo }]], 'Estoque acertado.');
      }
    });
  }

  /* ---------- materiais ---------- */
  function formMaterial(m) {
    const novo = !m; m = m || { id: novoId(), tipo: 'Fio', unidade: 'kg' };
    abrir({
      titulo: novo ? 'Novo material' : 'Editar material',
      corpo: campo({ n: 'nome', l: 'Nome', v: m.nome, obrig: 1 }) + campo({ n: 'tipo', l: 'Tipo', op: ['Fio', 'Aviamento', 'Forro', 'Embalagem', 'Outro'], v: m.tipo, w: 't' }) + campo({ n: 'unidade', l: 'Unidade', op: [['kg', 'quilo (kg)'], ['g', 'grama (g)'], ['m', 'metro (m)'], ['un', 'unidade (un)'], ['novelo', 'novelo']], v: m.unidade, w: 't' }) + campo({ n: 'custo', l: 'Custo por unidade (R$)', tipo: 'num', v: m.custo || '', w: 't', dica: 'Depois da primeira compra, vale o preço da última.' })
        + (novo ? campo({ n: 'inicial', l: 'Tenho agora', tipo: 'num', v: '', w: 't' }) : '') + campo({ n: 'minimo', l: 'Avisar com menos de', tipo: 'num', v: m.minimo || '', w: 't' }) + campo({ n: 'fornecedor', l: 'Fornecedor', v: m.fornecedor, w: 't' }) + campo({ n: 'obs', l: 'Observações', tipo: 'texto', v: m.obs }),
      excluir: novo || E.d.produtos.some(p => (p.ficha || []).some(f => f.m === m.id)) ? null : excluir('materiais', m, 'Excluir material?', 'As compras dele continuam no financeiro.'),
      async salvar(v) {
        const inicial = C.n(v.inicial), r = Object.assign({}, m, v); delete r.inicial;
        const l = [['materiais', r]];
        if (inicial > 0) l.push(['ajustes', { id: novoId(), data: hoje(), tipo: 'material', item: r.id, nome: r.nome, qtd: inicial, motivo: 'Estoque inicial' }]);
        await salvar(l, 'Material salvo.');
      }
    });
  }
  function formCompra(id, c) {
    const novo = !c; c = c || { id: novoId(), data: hoje(), material: id };
    exigir(E.d.materiais.length, 'Cadastre o material primeiro.');
    abrir({
      titulo: novo ? 'Registrar compra' : 'Editar compra',
      corpo: campo({ n: 'material', l: 'Material', op: [['', 'Escolha'], ...materiaisOrdenados().map(m => [m.id, m.nome + ' (' + m.unidade + ')'])], v: c.material, w: 'm', obrig: 1 }) + campo({ n: 'data', l: 'Data', tipo: 'date', v: c.data, w: 'm', obrig: 1 }) + campo({ n: 'qtd', l: 'Quantidade', tipo: 'num', v: c.qtd, w: 't', obrig: 1 }) + campo({ n: 'total', l: 'Total pago (R$)', tipo: 'num', v: c.total, w: 't', obrig: 1, dica: 'Com o frete, se teve.' }) + campo({ n: 'fornecedor', l: 'Fornecedor', v: c.fornecedor || (E.x.materiais.get(id) || {}).fornecedor, w: 't' }),
      excluir: novo ? null : excluir('compras', c, 'Excluir compra?', 'O material sai do estoque e o valor sai do caixa.'),
      async salvar(v) { exigir(v.qtd > 0 && v.total >= 0, 'Confira a quantidade e o valor.'); await salvar([['compras', Object.assign({}, c, v, { nome: E.x.materiais.get(v.material).nome })]], 'Compra registrada: estoque e caixa atualizados.'); }
    });
  }

  /* ---------- produção ---------- */
  function formProducao(o, idProduto, qtd) {
    const novo = !o; o = o || { id: novoId(), status: 'Fila', qtd: qtd || 1, produto: idProduto, consumo: null, concluidaEm: '' };
    const trancada = o.status === 'Pronta';
    abrir({
      titulo: novo ? 'Colocar na produção' : 'Produção: ' + o.nome,
      corpo: (trancada ? '<p class="cp">Esta produção já entrou no estoque. Para corrigir, exclua e registre de novo.</p>' : campo({ n: 'produto', l: 'Bolsa', op: [['', 'Escolha'], ...E.d.produtos.filter(p => !p.arquivado || p.id === o.produto).map(p => [p.id, nomeBolsa(p)])], v: o.produto, w: 'm', obrig: 1 }) + campo({ n: 'qtd', l: 'Quantas', tipo: 'num', v: o.qtd, w: 'm', obrig: 1 })) + campo({ n: 'responsavel', l: 'Quem vai fazer', v: o.responsavel, w: 'm' }) + campo({ n: 'prazo', l: 'Terminar até', tipo: 'date', v: o.prazo, w: 'm' }) + campo({ n: 'obs', l: 'Observações', tipo: 'texto', v: o.obs }),
      excluir: novo ? null : excluir('producao', o, 'Excluir produção?', trancada ? 'As bolsas saem do estoque e os materiais voltam.' : 'Ela sai da fila.'),
      async salvar(v) {
        const r = Object.assign({}, o, v);
        exigir(r.qtd > 0 && Number.isInteger(r.qtd), 'A quantidade precisa ser um número inteiro.');
        const p = E.x.produtos.get(r.produto); if (p) r.nome = nomeBolsa(p);
        await salvar([['producao', r]], 'Produção salva.');
      }
    });
  }
  function concluir(o, bt) {
    const p = E.x.produtos.get(o.produto); if (!p) return avisar('A bolsa desta produção foi excluída.', true);
    const consumo = (p.ficha || []).map(f => ({ m: f.m, q: Math.round(f.q * o.qtd * 1000) / 1000 })).filter(f => E.x.materiais.has(f.m));
    const faltam = consumo.filter(c => E.x.estoqueMaterial(c.m) < c.q).map(c => E.x.materiais.get(c.m).nome);
    const linha = ['producao', Object.assign({}, o, { status: 'Pronta', concluidaEm: hoje(), consumo })];
    const fim = plural(o.qtd, 'bolsa entrou', 'bolsas entraram') + ' no estoque.';
    if (faltam.length) confirmar('Falta material no estoque', 'Pelo ERP, não tem o suficiente de: ' + faltam.join(', ') + '. Se a bolsa está pronta, provavelmente falta registrar uma compra. Concluir mesmo assim?', 'Concluir', () => salvar([linha], fim));
    else rapido(bt, [linha], fim);
  }

  /* ---------- financeiro ---------- */
  function formLancamento(l) {
    const novo = !l; l = l || { id: novoId(), data: hoje(), tipo: 'Saída', pago: true };
    const ops = t => (t === 'Entrada' ? CAT_ENTRADA : CAT_SAIDA).map(c => `<option${c === l.categoria ? ' selected' : ''}>${c}</option>`).join('');
    abrir({
      titulo: novo ? 'Novo lançamento' : 'Editar lançamento',
      corpo: '<p class="cp fraco">Vendas e compras de material já entram sozinhas. Lance aqui só o resto.</p>' + campo({ n: 'tipo', l: 'Tipo', op: ['Saída', 'Entrada'], v: l.tipo, w: 'm' }) + campo({ n: 'categoria', l: 'Categoria', op: [], w: 'm' }) + campo({ n: 'descricao', l: 'Descrição', v: l.descricao, obrig: 1 }) + campo({ n: 'valor', l: 'Valor (R$)', tipo: 'num', v: l.valor, w: 'm', obrig: 1 }) + campo({ n: 'data', l: 'Data ou vencimento', tipo: 'date', v: l.data, w: 'm', obrig: 1 }) + campo({ n: 'pago', l: 'Já foi pago ou recebido', tipo: 'marcar', v: l.pago }),
      montar(f) { const c = $('#c-categoria', f), t = $('#c-tipo', f), m = () => { c.innerHTML = ops(t.value); }; t.addEventListener('change', m); m(); },
      excluir: novo ? null : excluir('lancamentos', l, 'Excluir lançamento?', 'O valor sai das contas do mês.'),
      async salvar(v) { exigir(v.valor > 0, 'O valor precisa ser maior que zero.'); await salvar([['lancamentos', Object.assign({}, l, v)]], 'Lançamento salvo.'); }
    });
  }

  /* ---------- telas ---------- */
  const tabela = (cols, linhas) => `<table class="tb"><thead><tr>${cols.map(c => `<th${c[1] ? ` class="${c[1]}"` : ''}>${c[0]}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map((v, i) => `<td data-l="${cols[i][0]}"${cols[i][1] ? ` class="${cols[i][1]}"` : ''}>${v === '' ? '' : `<span>${v}</span>`}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const vazio = (t, a, b) => `<div class="vazio"><p>${t}</p>${a ? `<button class="bt pri" data-a="${a}">${b}</button>` : ''}</div>`;
  const bt = (a, t, id, extra) => `<button class="bt ${extra || ''}" data-a="${a}"${id ? ` data-id="${esc(id)}"` : ''}>${t}</button>`;
  const abre = (a, id, t) => `<button class="link" data-a="${a}" data-id="${esc(id)}">${esc(t)}</button>`;
  const topo = (t, b) => `<div class="topo"><h1>${t}</h1>${b || ''}</div>`;
  function prazo(s) {
    if (!s) return '';
    const h = hoje();
    return s < h ? `<span class="selo er">Atrasado, era ${dt(s)}</span>` : s === h ? '<span class="selo al">Hoje</span>' : `<span class="selo">Até ${dt(s)}</span>`;
  }

  const T = {};
  T.painel = () => {
    const d = E.d, x = E.x, m = C.mes(d, x.cfg, hoje().slice(0, 7)), tarefas = [];
    d.pedidos.filter(p => p.status === 'A enviar').sort((a, b) => (a.prazo || '9') < (b.prazo || '9') ? -1 : 1).forEach(p => tarefas.push([`${abre('pedido', p.id, 'Enviar para ' + (p.cliente || p.numero))}<div class="fraco">${esc(p.resumo)}, ${esc(p.canal)}</div>`, prazo(p.prazo), bt('enviar', 'Enviei', p.id, 'mini')]));
    d.produtos.filter(p => !p.arquivado && x.estoqueProduto(p.id) < 0).forEach(p => { const f = -x.estoqueProduto(p.id), fazendo = C.soma(d.producao.filter(o => o.produto === p.id && o.status !== 'Pronta'), o => o.qtd); if (fazendo < f) tarefas.push([`<b>Fazer ${qt(f - fazendo)} ${esc(nomeBolsa(p))}</b><div class="fraco">Foi vendida e não tem no estoque</div>`, '', bt('produzir', 'Pôr na fila', p.id, 'mini')]); });
    d.producao.filter(o => o.status !== 'Pronta' && o.prazo && o.prazo <= somaDias(hoje(), 1)).forEach(o => tarefas.push([`${abre('ordem', o.id, 'Terminar ' + qt(o.qtd) + 'x ' + o.nome)}<div class="fraco">${o.responsavel ? 'Com ' + esc(o.responsavel) : 'Sem responsável'}</div>`, prazo(o.prazo), bt('concluir', 'Ficou pronta', o.id, 'mini')]));
    d.lancamentos.filter(l => !l.pago && l.data <= somaDias(hoje(), 3)).forEach(l => tarefas.push([`${abre('lancamento', l.id, (l.tipo === 'Entrada' ? 'Receber: ' : 'Pagar: ') + l.descricao)}<div class="fraco">${rs(l.valor)}</div>`, prazo(l.data), bt('pagar', l.tipo === 'Entrada' ? 'Recebi' : 'Paguei', l.id, 'mini')]));
    const baixos = [...d.materiais.filter(k => C.n(k.minimo) && x.estoqueMaterial(k.id) < C.n(k.minimo)).map(k => [k.nome, qt(x.estoqueMaterial(k.id)) + ' ' + k.unidade, bt('comprar', 'Comprei', k.id, 'mini')]), ...d.produtos.filter(p => !p.arquivado && C.n(p.minimo) && x.estoqueProduto(p.id) >= 0 && x.estoqueProduto(p.id) < C.n(p.minimo)).map(p => [nomeBolsa(p), plural(x.estoqueProduto(p.id), 'pronta', 'prontas'), bt('produzir', 'Pôr na fila', p.id, 'mini')])];
    const receber = d.pedidos.filter(p => !p.recebidoEm && ['A enviar', 'Enviado', 'Entregue'].includes(p.status));
    const passos = [[C.n(x.cfg.valorHora) > 0, 'Diga quanto vale a sua hora', 'Para o custo contar o seu trabalho.', 'ajustes'], [d.materiais.length, 'Cadastre os materiais', 'Fio, pingente, corrente, embalagem.', 'materiais'], [d.produtos.length, 'Cadastre as bolsas', 'Com o que cada uma gasta de material.', 'bolsas'], [d.pedidos.length, 'Registre o primeiro pedido', 'Na mão ou pelo arquivo do TikTok Shop.', 'pedidos']];
    const falta = passos.filter(p => !p[0]);
    return topo('Painel', bt('novo-pedido', ic('soma') + 'Novo pedido', '', 'pri')) + `<div class="grade">
      ${falta.length ? `<section class="bloco c12"><h2>Para começar</h2><ul class="lista passos">${falta.map(p => `<li><div class="cresce"><b>${p[1]}</b><span class="fraco">${p[2]}</span></div><a class="bt mini" href="#${p[3]}">Abrir</a></li>`).join('')}</ul></section>` : ''}
      <section class="nums c12" aria-label="Números do mês"><div class="dest"><small>Lucro em ${nomeMes(hoje().slice(0, 7)).split(' ')[0]}</small><b>${rs(m.lucro)}</b></div><div><small>Vendas</small><b>${rs(m.receita)}</b><small>${plural(m.pedidos, 'pedido', 'pedidos')}, ${plural(m.pecas, 'bolsa', 'bolsas')}</small></div><div><small>Taxas do TikTok e outras</small><b>${rs(m.taxas)}</b></div><div><small>A receber</small><b>${rs(C.soma(receber, C.aReceber))}</b><small>de ${plural(receber.length, 'pedido', 'pedidos')}</small></div></section>
      <section class="bloco c7"><h2>Fazer agora</h2>${tarefas.length ? `<ul class="lista">${tarefas.map(t => `<li><div class="cresce">${t[0]}</div>${t[1]}${t[2]}</li>`).join('')}</ul>` : '<p class="fraco">Nada pendente. Nenhum pedido para enviar e nenhuma conta vencendo.</p>'}</section>
      <section class="bloco c5"><h2>Acabando</h2>${baixos.length ? `<ul class="lista">${baixos.map(b => `<li><div class="cresce"><b>${esc(b[0])}</b><div class="fraco">${esc(b[1])}</div></div>${b[2]}</li>`).join('')}</ul>` : '<p class="fraco">Nenhum material ou bolsa abaixo do mínimo.</p>'}</section>
      <section class="bloco c12"><h2>Vendas e lucro por mês</h2><div class="legenda"><span><i style="background:#b9822a"></i>Vendas</span><span><i style="background:#8a2a40"></i>Lucro</span></div><div class="grafico" id="grafico"></div></section></div>`;
  };
  T.pedidos = () => {
    const q = window.Importar.limpo(E.busca), l = E.d.pedidos.filter(p => (E.filtro === 'Todos' || (E.filtro === 'A receber' ? p.status === 'Entregue' && !p.recebidoEm : p.status === E.filtro)) && (!q || window.Importar.limpo([p.numero, p.cliente, p.resumo, p.rastreio, p.canal].join(' ')).includes(q))).sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : String(b.atualizado).localeCompare(String(a.atualizado)));
    return topo('Pedidos', bt('importar', 'Importar do TikTok') + bt('novo-pedido', ic('soma') + 'Novo pedido', '', 'pri'))
      + `<div class="filtros"><input id="busca" type="search" placeholder="Buscar cliente, número ou bolsa" aria-label="Buscar pedidos" value="${esc(E.busca)}">${['Todos', ...STATUS.slice(0, 3), 'A receber', ...STATUS.slice(3)].map(s => `<button class="chip" data-a="filtro" data-id="${s}" aria-pressed="${E.filtro === s}">${s}</button>`).join('')}</div>
      <section class="bloco">${l.length ? tabela([['Pedido'], ['Data'], ['Situação'], ['Venda', 'num'], ['Lucro', 'num'], ['', 'acoes']], l.slice(0, 300).map(p => {
        const r = C.resultado(p);
        const acao = p.status === 'A enviar' ? bt('enviar', 'Enviei', p.id, 'mini') : p.status === 'Enviado' ? bt('entregue', 'Entregue', p.id, 'mini') : p.status === 'Entregue' && !p.recebidoEm ? bt('receber', 'Caiu na conta', p.id, 'mini') : '';
        return [`${abre('pedido', p.id, p.cliente || 'Pedido ' + p.numero)}<div class="fraco">${esc(p.resumo)}<br>${esc(p.canal)}, ${esc(p.numero)}</div>`, dt(p.data), `<span class="selo ${COR_STATUS[p.status] || ''}">${esc(p.status)}</span>${p.status === 'A enviar' && p.prazo ? ' ' + prazo(p.prazo) : ''}`, rs(r.receita), `<span class="${r.lucro < 0 ? 'neg' : ''}">${rs(r.lucro)}</span>`, acao];
      })) : vazio(E.d.pedidos.length ? 'Nenhum pedido com esse filtro.' : 'Os pedidos aparecem aqui, com o lucro de cada um.', E.d.pedidos.length ? '' : 'novo-pedido', 'Registrar pedido')}${l.length > 300 ? '<p class="fraco">Mostrando os 300 mais recentes. Use a busca para achar os outros.</p>' : ''}</section>`;
  };
  T.bolsas = () => {
    const l = E.d.produtos.filter(p => !!p.arquivado === E.arquivadas).sort((a, b) => nomeBolsa(a).localeCompare(nomeBolsa(b))), arq = E.d.produtos.some(p => p.arquivado);
    return topo('Bolsas', (arq || E.arquivadas ? bt('arquivadas', E.arquivadas ? 'Ver à venda' : 'Ver arquivadas') : '') + bt('nova-bolsa', ic('soma') + 'Nova bolsa', '', 'pri'))
      + (l.length ? `<p class="fraco" style="margin:-10px 0 14px">Lucro de cada uma vendendo pelo TikTok Shop, já sem as taxas.</p><div class="bolsas">${l.map(p => {
        const c = E.x.custoProduto(p), n = E.x.estoqueProduto(p.id), t = C.taxasTikTok([{ q: 1, preco: p.preco }], 0, 0, hoje(), E.x.cfg).total, lu = C.n(p.preco) - t - c.total - C.n(p.preco) * C.n(E.x.cfg.imposto) / 100;
        return `<article class="bolsa"><button class="foto" data-a="bolsa" data-id="${esc(p.id)}" aria-label="Editar ${esc(nomeBolsa(p))}">${/^data:image\/jpeg;base64,/.test(p.foto) ? `<img src="${esc(p.foto)}" alt="">` : desenhoBolsa(tomSeguro(p.tom))}</button><div class="txt"><div><h3>${esc(p.nome)}</h3><span class="fraco">${esc([p.cor, p.sku].filter(Boolean).join(', '))}</span></div><div>${n < 0 ? `<span class="selo er">Faltam ${qt(-n)}</span>` : `<span class="selo ${n ? 'ok' : ''}">${n ? plural(n, 'pronta', 'prontas') : 'Sem estoque'}</span>`}</div><div class="par"><span class="fraco">Preço</span><b>${rs(p.preco)}</b></div><div class="par"><span class="fraco">Custo</span><b>${rs(c.total)}</b></div><div class="par"><span class="fraco">Lucro</span><b class="${lu < 0 ? 'neg' : 'pos'}">${rs(lu)}</b></div><div class="fila">${bt('acertar-bolsa', 'Acertar', p.id, 'mini')}${bt('copiar', 'Copiar', p.id, 'mini')}</div></div></article>`;
      }).join('')}</div>` : `<section class="bloco">${vazio(E.arquivadas ? 'Nenhuma bolsa arquivada.' : 'Cadastre a primeira bolsa para ver custo, lucro e estoque.', E.arquivadas ? '' : 'nova-bolsa', 'Cadastrar bolsa')}</section>`);
  };
  T.producao = () => {
    const col = (st, titulo) => {
      const l = E.d.producao.filter(o => o.status === st && (st !== 'Pronta' || String(o.concluidaEm).slice(0, 7) === hoje().slice(0, 7))).sort((a, b) => st === 'Pronta' ? (a.concluidaEm < b.concluidaEm ? 1 : -1) : ((a.prazo || '9') < (b.prazo || '9') ? -1 : 1));
      return `<section><h2>${titulo}<span>${qt(C.soma(l, o => o.qtd))}</span></h2>${l.map(o => `<div class="ficha"><div>${abre('ordem', o.id, qt(o.qtd) + 'x ' + o.nome)}<div class="fraco">${o.responsavel ? 'Com ' + esc(o.responsavel) : 'Sem responsável'}${st === 'Pronta' ? ', pronta em ' + dt(o.concluidaEm) : ''}</div></div>${st === 'Pronta' ? '' : `<div class="fila">${prazo(o.prazo)}${st === 'Fila' ? bt('comecar', 'Comecei', o.id, 'mini') : bt('concluir', 'Ficou pronta', o.id, 'mini')}</div>`}</div>`).join('') || '<p class="fraco">Nada aqui.</p>'}</section>`;
    };
    const precisa = new Map();
    E.d.producao.filter(o => o.status !== 'Pronta').forEach(o => ((E.x.produtos.get(o.produto) || {}).ficha || []).forEach(f => precisa.set(f.m, C.n(precisa.get(f.m)) + f.q * o.qtd)));
    const falta = [...precisa].map(([id, q]) => [E.x.materiais.get(id), Math.round((q - E.x.estoqueMaterial(id)) * 1000) / 1000]).filter(f => f[0] && f[1] > 0);
    return topo('Produção', bt('nova-ordem', ic('soma') + 'Pôr na fila', '', 'pri')) + (falta.length ? `<section class="bloco" style="margin-bottom:16px"><h2>Comprar para dar conta da fila</h2><ul class="lista">${falta.map(([m, q]) => `<li><div class="cresce"><b>${esc(m.nome)}</b><div class="fraco">Faltam ${qt(q)} ${esc(m.unidade)}</div></div>${bt('comprar', 'Comprei', m.id, 'mini')}</li>`).join('')}</ul></section>` : '') + `<div class="colunas">${col('Fila', 'Na fila')}${col('Fazendo', 'Fazendo')}${col('Pronta', 'Prontas em ' + nomeMes(hoje().slice(0, 7)).split(' ')[0])}</div>`;
  };
  T.materiais = () => {
    const l = materiaisOrdenados(), comp = [...E.d.compras].sort((a, b) => a.data < b.data ? 1 : -1).slice(0, 20);
    return topo('Materiais', bt('comprar', 'Registrar compra') + bt('novo-material', ic('soma') + 'Novo material', '', 'pri')) + `<div class="grade"><section class="bloco c12">${l.length ? tabela([['Material'], ['Tenho', 'num'], ['Custo', 'num'], ['Parado em estoque', 'num'], ['', 'acoes']], l.map(m => { const q = E.x.estoqueMaterial(m.id), c = E.x.custoMaterial(m.id), baixo = C.n(m.minimo) && q < C.n(m.minimo); return [`${abre('material', m.id, m.nome)}<div class="fraco">${esc([m.tipo, m.fornecedor].filter(Boolean).join(', '))}</div>`, `${baixo ? '<span class="selo al">Acabando</span> ' : ''}<span class="${q < 0 ? 'neg' : ''}">${qt(q)} ${esc(m.unidade)}</span>`, `${rs(c)} / ${esc(m.unidade)}`, rs(Math.max(0, q) * c), `${bt('comprar', 'Comprei', m.id, 'mini')} ${bt('acertar-material', 'Acertar', m.id, 'mini')}`]; })) : vazio('Cadastre fios, pingentes, correntes e embalagens. O ERP desconta sozinho quando uma bolsa fica pronta.', 'novo-material', 'Cadastrar material')}</section>${comp.length ? `<section class="bloco c12"><h2>Últimas compras</h2>${tabela([['Material'], ['Data'], ['Quantidade', 'num'], ['Total', 'num']], comp.map(c => [abre('compra', c.id, c.nome), dt(c.data), qt(c.qtd), rs(c.total)]))}</section>` : ''}</div>`;
  };
  T.financeiro = () => {
    const m = C.mes(E.d, E.x.cfg, E.mes), no = s => String(s || '').slice(0, 7) === E.mes;
    const linha = (t, v, s) => `<div class="par"><span>${t}</span><b>${s === '-' ? '− ' : ''}${rs(v)}</b></div>`;
    const mov = [
      ...E.d.pedidos.filter(p => no(p.recebidoEm)).map(p => [p.recebidoEm, abre('pedido', p.id, 'Venda para ' + (p.cliente || p.numero)), p.canal, C.preenchido(p.recebido) ? C.n(p.recebido) : C.aReceber(p), true]),
      ...E.d.pedidos.filter(p => C.n(p.envio) && no(p.enviadoEm || p.data)).map(p => [p.enviadoEm || p.data, abre('pedido', p.id, 'Envio para ' + (p.cliente || p.numero)), 'Envio', -p.envio, true]),
      ...E.d.compras.filter(c => no(c.data)).map(c => [c.data, abre('compra', c.id, c.nome), 'Compra de material', -c.total, true]),
      ...E.d.lancamentos.filter(l => no(l.data)).map(l => [l.data, abre('lancamento', l.id, l.descricao), l.categoria, l.tipo === 'Entrada' ? l.valor : -l.valor, l.pago, l])
    ].sort((a, b) => a[0] < b[0] ? 1 : -1);
    const meses = [...Array(6)].map((_, i) => maisMes(hoje().slice(0, 7), -i)).map(k => [k, C.mes(E.d, E.x.cfg, k)]);
    return topo('Financeiro', `<div class="fila">${bt('mes', '‹', '-1').replace('<button', '<button aria-label="Mês anterior"')}<b style="min-width:9.500em;text-align:center">${nomeMes(E.mes)}</b>${bt('mes', '›', '1').replace('<button', '<button aria-label="Próximo mês"')}</div>` + bt('novo-lancamento', ic('soma') + 'Lançamento', '', 'pri')) + `<div class="grade">
      <section class="bloco vinho c6"><h2>Lucro do mês</h2><div class="conta-l">${linha('Vendas', m.receita)}${linha('Taxas', m.taxas, '-')}${linha('Custo das bolsas vendidas', m.custo, '-')}${linha('Envio pago por você', m.envio, '-')}${m.imposto ? linha('Imposto estimado', m.imposto, '-') : ''}${linha('Despesas', m.despesas, '-')}${m.outras ? linha('Outras entradas', m.outras) : ''}<div class="par tot"><span>Lucro</span><b>${rs(m.lucro)}</b></div></div><p class="fraco" style="margin-top:10px">O custo inclui material e o valor das suas horas.</p></section>
      <section class="bloco c6"><h2>Caixa do mês</h2><div class="conta-l">${linha('Entrou', m.entrou)}${linha('Saiu', m.saiu, '-')}<div class="par tot"><span>Sobrou no caixa</span><b class="${m.caixa < 0 ? 'neg' : ''}">${rs(m.caixa)}</b></div></div><p class="fraco" style="margin-top:10px">Só o dinheiro que se moveu de verdade: repasses que caíram, compras e contas pagas. Por isso difere do lucro.</p></section>
      <section class="bloco c12"><h2>Movimentos</h2>${mov.length ? tabela([['O que foi'], ['Data'], ['Valor', 'num'], ['', 'acoes']], mov.map(v => [`${v[1]}<div class="fraco">${esc(v[2])}</div>`, dt(v[0]), `<span class="${v[3] < 0 ? '' : 'pos'}">${v[3] < 0 ? '− ' + rs(-v[3]) : rs(v[3])}</span>`, v[4] ? '' : `<span class="selo al">Em aberto</span> ${bt('pagar', v[5].tipo === 'Entrada' ? 'Recebi' : 'Paguei', v[5].id, 'mini')}`])) : vazio('Nenhum dinheiro entrou ou saiu neste mês.')}</section>
      <section class="bloco c12"><h2>Últimos seis meses</h2>${tabela([['Mês'], ['Bolsas', 'num'], ['Vendas', 'num'], ['Lucro', 'num'], ['Caixa', 'num']], meses.map(([k, r]) => [abre('ir-mes', k, nomeMes(k)), qt(r.pecas), rs(r.receita), `<span class="${r.lucro < 0 ? 'neg' : ''}">${rs(r.lucro)}</span>`, `<span class="${r.caixa < 0 ? 'neg' : ''}">${rs(r.caixa)}</span>`]))}</section></div>`;
  };
  T.preco = () => {
    const k = E.calc; if (k.margem === null) k.margem = E.x.cfg.margem;
    return topo('Preço ideal') + `<div class="grade"><section class="bloco c5"><form id="calc" style="display:grid;gap:14px">${campo({ n: 'produto', l: 'Bolsa', op: [['', 'Digitar o custo'], ...E.d.produtos.filter(p => !p.arquivado).map(p => [p.id, nomeBolsa(p)])], v: k.produto })}${campo({ n: 'custo', l: 'Custo total (R$)', tipo: 'num', v: k.custo, dica: 'Material, embalagem e o seu trabalho.' })}${campo({ n: 'margem', l: 'Quero de lucro (% do preço)', tipo: 'num', v: k.margem })}${campo({ n: 'afiliado', l: 'Comissão de afiliado (%)', tipo: 'num', v: k.afiliado || '' })}${campo({ n: 'preco', l: 'Ou teste um preço (R$)', tipo: 'num', v: k.preco })}</form></section><section class="bloco vinho c7" id="calc-r"></section></div>`;
  };
  function calcular() {
    const f = $('#calc'); if (!f) return;
    const v = lerForm(f), cfg = E.x.cfg, p = E.x.produtos.get(v.produto);
    if (p) { v.custo = E.x.custoProduto(p).total; f.elements.custo.value = paraCampo(v.custo); }
    f.elements.custo.disabled = !!p; Object.assign(E.calc, v);
    const custo = C.n(v.custo), r = $('#calc-r');
    if (!custo) { r.innerHTML = '<h2>Quanto cobrar</h2><p class="fraco">Escolha uma bolsa ou digite o custo.</p>'; return; }
    const ideal = C.precoIdeal(custo, v.margem, v.afiliado, true, cfg), direto = C.precoIdeal(custo, v.margem, 0, false, cfg), preco = C.n(v.preco) || ideal;
    if (!preco) { r.innerHTML = '<h2>Quanto cobrar</h2><p>Com essa margem e essas taxas, nenhum preço fecha a conta. Diminua o lucro ou a comissão de afiliado.</p>'; return; }
    const t = C.taxasTikTok([{ q: 1, preco }], 0, v.afiliado, hoje(), cfg), imp = C.cent(preco * C.n(cfg.imposto) / 100), lucro = C.cent(preco - t.total - custo - imp), l = (a, b) => b ? `<div class="par"><span>${a}</span><b>− ${rs(b)}</b></div>` : '';
    r.innerHTML = `<h2>${v.preco ? 'Vendendo por este preço' : 'Cobre no TikTok Shop'}</h2><div class="preco">${rs(preco)}</div><div class="conta-l" style="margin:22px 0 14px">${l('Custo da bolsa', custo)}${l('Comissão do TikTok', t.comissao)}${l('Taxa por item', t.fixa)}${l('Programa de frete grátis', t.frete)}${l('Afiliado', t.afiliado)}${l('Imposto', imp)}<div class="par tot"><span>Sobra para a loja</span><b>${rs(lucro)} (${qt(Math.round(lucro / preco * 1000) / 10)}%)</b></div></div><p class="fraco">${v.preco ? (ideal ? 'Para sobrar ' + qt(v.margem) + '%, o preço no TikTok seria ' + rs(ideal) + '.' : 'Com essa margem e essas taxas, nenhum preço fecha a conta.') : (direto ? 'No Instagram, sem as taxas do TikTok, a mesma margem sai por ' + rs(direto) + '.' : '')}</p>`;
  }
  T.ajustes = () => {
    const c = E.x.cfg, demo = B.emDemo();
    return topo('Configurações') + `<div class="grade"><form class="bloco c7" id="cfg"><h2>Contas da loja</h2><div class="jcorpo" style="padding:0">${campo({ n: 'valorHora', l: 'Sua hora vale (R$)', tipo: 'num', v: c.valorHora || '', w: 't' })}${campo({ n: 'margem', l: 'Lucro desejado (%)', tipo: 'num', v: c.margem, w: 't' })}${campo({ n: 'diasEnvio', l: 'Dias para enviar', tipo: 'num', v: c.diasEnvio, w: 't' })}${campo({ n: 'imposto', l: 'Imposto sobre a venda (%)', tipo: 'num', v: c.imposto || '', w: 'm', dica: 'Pergunte ao contador. Em branco, não desconta.' })}${campo({ n: 'isencaoAte', l: 'Comissão zero até', tipo: 'date', v: c.isencaoAte, w: 'm', dica: 'Só se você resgatou a missão de vendedor novo.' })}
      <h3 class="cp" style="margin-top:8px">Taxas do TikTok Shop</h3>${campo({ n: 'limite', l: 'Muda de faixa em (R$)', tipo: 'num', v: c.limite })}${campo({ n: 'pctBaixa', l: 'Abaixo: comissão (%)', tipo: 'num', v: c.pctBaixa, w: 'm' })}${campo({ n: 'fixaBaixa', l: 'Abaixo: por item (R$)', tipo: 'num', v: c.fixaBaixa, w: 'm' })}${campo({ n: 'pctAlta', l: 'Acima: comissão (%)', tipo: 'num', v: c.pctAlta, w: 'm' })}${campo({ n: 'fixaAlta', l: 'Acima: por item (R$)', tipo: 'num', v: c.fixaAlta, w: 'm' })}${campo({ n: 'freteGratis', l: 'Estou no programa de frete grátis', tipo: 'marcar', v: c.freteGratis })}${campo({ n: 'fretePct', l: 'Frete grátis (%)', tipo: 'num', v: c.fretePct, w: 'm' })}${campo({ n: 'freteTeto', l: 'Máximo por item (R$)', tipo: 'num', v: c.freteTeto, w: 'm' })}
      <p class="cp fraco">Valores divulgados em dezembro de 2026. O TikTok muda essas taxas, então confira no Seller Center. Pedidos já salvos não mudam.</p></div><div style="margin-top:16px"><button class="bt pri">Salvar</button></div></form>
      <section class="bloco c5"><h2>Dados e acesso</h2><ul class="lista">${demo ? '<li><div class="cresce">Você está na demonstração. Nada é guardado.</div></li>' : `<li><div class="cresce"><b>Planilha no seu Drive</b><div class="fraco">Todos os dados ficam nela. Para voltar atrás, use Arquivo &gt; Histórico de versões.</div></div><a class="bt mini" href="${esc(/^https:\/\/docs\.google\.com\//.test(E.url) ? E.url : 'https://sheets.google.com')}" target="_blank" rel="noopener">Abrir</a></li><li><div class="cresce"><b>Senha</b><div class="fraco">Trocar a senha desconecta os outros aparelhos.</div></div>${bt('senha', 'Trocar', '', 'mini')}</li>`}<li><div class="cresce"><b>${demo ? 'Fechar demonstração' : 'Sair deste aparelho'}</b></div>${bt('sair', 'Sair', '', 'mini')}</li></ul></section></div>`;
  };

  function grafico() {
    const el = $('#grafico'); if (!el) return;
    const base = hoje().slice(0, 7), dados = [...Array(6)].map((_, i) => maisMes(base, i - 5)).map(k => ({ k, r: C.mes(E.d, E.x.cfg, k) }));
    const L = Math.max(280, el.clientWidth), A = 230, esq = 58, pe = 28, cima = 12;
    const vals = dados.flatMap(d => [d.r.receita, d.r.lucro]), bruto = Math.max(100, ...vals), menor = Math.min(0, ...vals);
    const passo = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 50000, 100000].find(p => (bruto - menor) / p <= 5) || 200000;
    const max = Math.ceil(bruto / passo) * passo, min = Math.floor(menor / passo) * passo, y = v => cima + (max - v) / (max - min) * (A - cima - pe);
    const larg = (L - esq) / 6, b = Math.min(28, larg / 3);
    const barra = (x, v, cor) => { const h = Math.abs(y(v) - y(0)); if (h < .5) return ''; const r = Math.min(4, h), s = v > 0 ? 1 : -1, y0 = y(0), y1 = y(v); return `<path fill="${cor}" d="M${x} ${y0}V${y1 + r * s}Q${x} ${y1} ${x + r} ${y1}H${x + b - r}Q${x + b} ${y1} ${x + b} ${y1 + r * s}V${y0}z"/>`; };
    let grade = ''; for (let v = min; v <= max; v += passo) grade += `<line x1="${esq}" x2="${L}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? '#efe6da' : '#bfae9c'}"/><text x="${esq - 8}" y="${y(v) + 4}" text-anchor="end">${v.toLocaleString('pt-BR')}</text>`;
    el.innerHTML = `<svg viewBox="0 0 ${L} ${A}" role="img" aria-label="${esc(dados.map(d => nomeMes(d.k) + ': vendas ' + rs(d.r.receita) + ', lucro ' + rs(d.r.lucro)).join('; '))}">${grade}${dados.map((d, i) => { const cx = esq + larg * (i + .5); return barra(cx - b - 1, d.r.receita, '#b9822a') + barra(cx + 1, d.r.lucro, '#8a2a40') + `<text x="${cx}" y="${A - 8}" text-anchor="middle">${nomeMes(d.k).slice(0, 3)}</text><rect data-m="${i}" x="${cx - larg / 2}" y="0" width="${larg}" height="${A}" fill="transparent"/>`; }).join('')}</svg><div class="dica" hidden></div>`;
    const dica = $('.dica', el);
    el.onpointerover = ev => { const i = ev.target.dataset && ev.target.dataset.m; if (i === undefined) return; const d = dados[i]; dica.innerHTML = `${esc(nomeMes(d.k))}<br>Vendas ${rs(d.r.receita)}<br>Lucro ${rs(d.r.lucro)}`; dica.hidden = false; dica.style.left = Math.max(0, Math.min(L - dica.offsetWidth, esq + larg * (+i + .5) - dica.offsetWidth / 2)) + 'px'; };
    el.onpointerleave = () => { dica.hidden = true; };
  }

  /* ---------- estrutura ---------- */
  function desenhar() {
    if (!E.d) return;
    const pg = pagina(), env = E.d.pedidos.filter(p => p.status === 'A enviar').length, atualiza = k => k === pg ? ' aria-current="page"' : '';
    const link = k => `<a href="#${k}"${atualiza(k)}>${ic(k)}<span>${PAGINAS[k]}</span>${k === 'pedidos' && env ? `<span class="conta" aria-label="${env} para enviar">${env}</span>` : ''}</a>`;
    const foco = document.activeElement && document.activeElement.id === 'busca' ? document.activeElement.selectionStart : null;
    $('#app').innerHTML = `<div class="casca"><nav class="lado" aria-label="Menu"><div class="marca">Fibra &amp; Fio</div>${Object.keys(PAGINAS).map(link).join('')}<button class="fim" data-a="sair">${ic('sair')}Sair</button></nav><div>${B.emDemo() ? `<div class="faixa"><span>Demonstração com dados inventados. Mexa à vontade: nada é guardado.</span>${(window.ERP_CONFIG || {}).soDemo ? '' : '<button data-a="sair">Entrar na loja</button>'}</div>` : ''}<main>${T[pg]()}</main></div>
      <nav class="base" aria-label="Menu">${['painel', 'pedidos', 'bolsas', 'producao'].map(k => `<a href="#${k}"${atualiza(k)}>${ic(k)}${PAGINAS[k]}</a>`).join('')}<button data-a="menu"${['materiais', 'financeiro', 'preco', 'ajustes'].includes(pg) ? ' data-on' : ''}>${ic('mais')}Mais</button></nav></div>`;
    document.title = PAGINAS[pg] + ' · Fibra & Fio';
    if (foco !== null) { const b = $('#busca'); if (b) { b.focus(); b.setSelectionRange(foco, foco); } }
    grafico(); calcular();
  }
  function telaEntrada(msg) {
    E.d = null; document.title = 'Fibra & Fio ERP';
    $('#app').innerHTML = `<div class="entrada"><section class="arte"><span class="marca" style="padding:0">Fibra &amp; Fio</span><p>Da agulha até o dinheiro na conta.</p>${desenhoBolsa('#8a2a40')}</section><form id="entrar"><h1>Entrar</h1>${msg ? `<p class="erro" role="alert">${esc(msg)}</p>` : ''}${B.urlFixa() ? '' : campo({ n: 'url', l: 'Endereço da planilha', v: B.url(), dica: 'O link do app da Web que o Apps Script gerou. Termina em /exec.' })}${campo({ n: 'senha', l: 'Senha', tipo: 'password' }).replace('autocomplete="off"', 'autocomplete="current-password"')}<button class="bt pri">Entrar</button><button type="button" class="bt" data-a="demo">Ver demonstração</button></form></div>`;
  }
  async function iniciar() {
    if ((window.ERP_CONFIG || {}).soDemo) B.abrirDemo();
    if (!B.logado() && !B.emDemo()) return telaEntrada();
    $('#app').innerHTML = '<div class="carregando"><p role="status">Abrindo a loja…</p></div>';
    try { if (await ler()) desenhar(); } catch (e) { $('#app').innerHTML = `<div class="carregando"><div class="vazio"><p>${esc(e.message)}</p>${bt('tentar', 'Tentar de novo', '', 'pri')} ${bt('sair', 'Voltar para a entrada')}</div></div>`; }
  }

  /* ---------- eventos ---------- */
  const A = {
    fechar: () => janela.close(), excluir: () => atual.excluir(), tentar: iniciar,
    tirar: (id, b) => { b.closest('.item').remove(); atual.atualizar(); },
    'mais-item': (id, b) => b.insertAdjacentHTML('beforebegin', linhaItem({ q: 1 })),
    'mais-material': (id, b) => b.insertAdjacentHTML('beforebegin', linhaFicha({})),
    menu: () => abrir({ titulo: 'Mais', corpo: `<div class="itens">${['materiais', 'financeiro', 'preco', 'ajustes'].map(k => `<a class="bt" style="justify-content:flex-start" href="#${k}">${ic(k)}${PAGINAS[k]}</a>`).join('')}</div>` }),
    demo: () => { B.abrirDemo(); iniciar(); },
    sair: () => { if (janela.open) janela.close(); B.sair(); if ((window.ERP_CONFIG || {}).soDemo) iniciar(); else telaEntrada(); },
    'novo-pedido': () => formPedido(), pedido: id => formPedido(achar('pedidos', id)), importar: formImportar,
    enviar: id => formEnviar(achar('pedidos', id)), receber: id => formReceber(achar('pedidos', id)),
    entregue: (id, b) => rapido(b, [['pedidos', Object.assign({}, achar('pedidos', id), { status: 'Entregue' })]], 'Pedido entregue.'),
    filtro: id => { E.filtro = id; desenhar(); },
    'nova-bolsa': () => formBolsa(), bolsa: id => formBolsa(achar('produtos', id)), copiar: id => formBolsa(achar('produtos', id), true),
    arquivadas: () => { E.arquivadas = !E.arquivadas; desenhar(); }, 'acertar-bolsa': id => formAcerto('produto', achar('produtos', id)),
    'novo-material': () => formMaterial(), material: id => formMaterial(achar('materiais', id)), 'acertar-material': id => formAcerto('material', achar('materiais', id)),
    comprar: id => formCompra(id || ''), compra: id => formCompra('', achar('compras', id)),
    'nova-ordem': () => formProducao(), ordem: id => formProducao(achar('producao', id)),
    produzir: id => formProducao(null, id, Math.max(1, -E.x.estoqueProduto(id))),
    comecar: (id, b) => rapido(b, [['producao', Object.assign({}, achar('producao', id), { status: 'Fazendo' })]], 'Mãos à obra.'),
    concluir: (id, b) => concluir(achar('producao', id), b),
    'novo-lancamento': () => formLancamento(), lancamento: id => formLancamento(achar('lancamentos', id)),
    pagar: (id, b) => rapido(b, [['lancamentos', Object.assign({}, achar('lancamentos', id), { pago: true, data: hoje() })]], 'Registrado no caixa de hoje.'),
    mes: id => { E.mes = maisMes(E.mes, +id); desenhar(); }, 'ir-mes': id => { E.mes = id; desenhar(); scrollTo(0, 0); },
    senha: () => abrir({ titulo: 'Trocar senha', corpo: campo({ n: 'antiga', l: 'Senha atual', tipo: 'password', obrig: 1 }) + campo({ n: 'nova', l: 'Senha nova', tipo: 'password', obrig: 1, dica: 'Pelo menos 10 caracteres. Não use uma senha de outro site.' }), async salvar(v) { await B.trocarSenha(v.antiga, v.nova); avisar('Senha trocada.'); } })
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-a]');
    if (b && !b.disabled) { ev.preventDefault(); try { A[b.dataset.a](b.dataset.id || '', b); } catch (e) { avisar(e.message, true); } }
    else if (ev.target.closest('#janela a[href^="#"]')) janela.close();
  });
  document.addEventListener('submit', async ev => {
    if (janela.contains(ev.target)) return;
    ev.preventDefault();
    const f = ev.target, v = lerForm(f), b = $('button.pri', f);
    if (f.id === 'entrar') {
      const url = B.urlFixa() ? B.url() : v.url;
      if (!B.urlValida(url)) return telaEntrada('O endereço precisa começar com https://script.google.com e terminar em /exec.');
      b.disabled = true; b.textContent = 'Entrando…';
      try { await B.entrar(url, v.senha); await iniciar(); } catch (e) { $$('.erro', f).forEach(x => x.remove()); $('h1', f).insertAdjacentHTML('afterend', `<p class="erro" role="alert">${esc(e.message)}</p>`); b.disabled = false; b.textContent = 'Entrar'; }
    } else if (f.id === 'cfg') {
      const velho = E.d.config[0] || { id: 'config' };
      ['valorHora', 'imposto'].forEach(k => { v[k] = C.n(v[k]); });
      for (const k in C.PADRAO) if (v[k] === '' && typeof C.PADRAO[k] === 'number') v[k] = C.PADRAO[k];
      rapido(b, [['config', Object.assign({}, velho, { id: 'config', dados: v })]], 'Configurações salvas.');
    }
  });
  document.addEventListener('input', ev => {
    if (ev.target.id === 'busca') { E.busca = ev.target.value; desenhar(); }
    if (ev.target.closest('#calc')) calcular();
  });
  addEventListener('hashchange', () => { if (E.d) { desenhar(); scrollTo(0, 0); } });
  let larguraAntes = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== larguraAntes) { larguraAntes = innerWidth; if (E.d) grafico(); } });
  /* Ao voltar para a aba, busca o que a outra pessoa mudou. Não mexe se você está digitando. */
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !E.d || B.emDemo() || janela.open || Date.now() - E.lidoEm < 60000) return;
    const digitando = () => janela.open || ($('#cfg') && $('#cfg').contains(document.activeElement));
    if (!digitando() && await ler(true) && !digitando()) desenhar();
  });
  iniciar();
})();
