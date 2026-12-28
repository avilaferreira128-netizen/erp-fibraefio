/* Dados inventados para a demonstração. Nunca vão para a planilha. */
window.dadosDeExemplo = function () {
  const dia = k => { const d = new Date(); d.setDate(d.getDate() + k); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
  let s = 0; const reg = o => Object.assign({ id: 'ex' + (++s), versao: 1, atualizado: '' }, o);
  const d = window.Banco.vazio();
  const cfg = { valorHora: 15, margem: 30, diasEnvio: 2 };
  d.config.push({ id: 'config', versao: 1, dados: cfg });
  const mat = (nome, tipo, unidade, custo, minimo) => { const m = reg({ nome, tipo, unidade, custo, minimo, fornecedor: '', obs: '' }); d.materiais.push(m); return m; };
  const marsala = mat('Fio de malha marsala', 'Fio', 'kg', 32, 1), cru = mat('Fio de malha off-white', 'Fio', 'kg', 30, 1), pink = mat('Fio de malha pink', 'Fio', 'kg', 32, 1);
  const ping = mat('Pingente dourado', 'Aviamento', 'un', 1.8, 20), corrente = mat('Corrente dourada', 'Aviamento', 'm', 14, 3), plaq = mat('Plaquinha Fibra & Fio', 'Aviamento', 'un', 2.5, 10), caixa = mat('Caixa e papel de seda', 'Embalagem', 'un', 4.2, 10);
  [[marsala, 4, 128], [cru, 3, 90], [pink, 1.5, 48], [ping, 100, 180], [corrente, 12, 168], [plaq, 30, 75], [caixa, 20, 84]].forEach(([m, qtd, total], i) => d.compras.push(reg({ data: dia(-52 + i), material: m.id, nome: m.nome, qtd, total, fornecedor: 'Fornecedor de exemplo' })));
  const prod = (nome, cor, tom, sku, preco, fio, pingentes) => {
    const p = reg({ nome, cor, tom, sku, preco, horas: 3, minimo: 1, medidas: '24 x 16 x 9 cm', peso: 420, obs: '', arquivado: false, foto: '', ficha: [{ m: fio.id, q: 0.45 }, ...(pingentes ? [{ m: ping.id, q: pingentes }] : []), { m: corrente.id, q: 1.1 }, { m: plaq.id, q: 1 }, { m: caixa.id, q: 1 }] });
    d.produtos.push(p); return p;
  };
  const a = prod('Bolsa Maresia', 'Marsala', '#6d2233', 'MAR-01', 189, marsala, 6), b = prod('Bolsa Maresia', 'Off-white', '#e9dfcd', 'OFF-01', 189, cru, 6), c = prod('Bolsa Corrente', 'Pink', '#d8357c', 'PNK-01', 169, pink, 0);
  const custo = p => window.Calc.indices(d).custoProduto(p).total;
  const fazer = (p, qtd, status, k, quem) => d.producao.push(reg({ produto: p.id, nome: p.nome + ' ' + p.cor, qtd, status, responsavel: quem, prazo: dia(k), concluidaEm: status === 'Pronta' ? dia(k) : '', consumo: status === 'Pronta' ? p.ficha.map(f => ({ m: f.m, q: f.q * qtd })) : null, obs: '' }));
  fazer(a, 4, 'Pronta', -45, 'Pessoa 1'); fazer(b, 4, 'Pronta', -40, 'Pessoa 2'); fazer(c, 2, 'Pronta', -30, 'Pessoa 1'); fazer(a, 1, 'Fazendo', 1, 'Pessoa 2'); fazer(c, 2, 'Fila', 4, '');
  let num = 578000000000100000;
  const ped = (p, k, status, canal, cliente, extra) => {
    const tk = canal === 'TikTok Shop', itens = [{ p: p.id, nome: p.nome + ' ' + p.cor, q: 1, preco: p.preco, custo: custo(p) }], af = (extra || {}).afiliado || 0;
    const taxas = tk ? window.Calc.taxasTikTok(itens, 0, af, dia(k), window.Calc.indices(d).cfg).total : 0;
    const foi = ['Enviado', 'Entregue'].includes(status);
    d.pedidos.push(reg(Object.assign({ numero: tk ? String(num += 1357000) : 'FF-' + String(d.pedidos.length + 1).padStart(3, '0'), canal, data: dia(k), cliente, contato: '', resumo: '1x ' + itens[0].nome, itens, desconto: 0, frete: 0, envio: 0, afiliado: 0, taxas, taxaManual: false, imposto: 0, status, prazo: dia(k + 2), enviadoEm: foi ? dia(k + 1) : '', rastreio: foi ? 'BR000000' + (100 + d.pedidos.length) : '', recebidoEm: '', recebido: '', voltouEstoque: false, obs: '' }, extra)));
  };
  ped(a, -38, 'Entregue', 'Instagram', 'Cliente Ana', { recebidoEm: dia(-38), recebido: 189 }); ped(b, -33, 'Entregue', 'TikTok Shop', 'Cliente Bia', { recebidoEm: dia(-20), recebido: 160.32 });
  ped(b, -24, 'Entregue', 'TikTok Shop', 'Cliente Carla', { recebidoEm: dia(-11), recebido: 160.32 }); ped(c, -18, 'Entregue', 'TikTok Shop', 'Cliente Duda', { afiliado: 10 }); ped(a, -9, 'Entregue', 'TikTok Shop', 'Cliente Elis');
  ped(c, -4, 'Enviado', 'TikTok Shop', 'Cliente Fernanda'); ped(a, -3, 'A enviar', 'TikTok Shop', 'Cliente Gabi'); ped(b, 0, 'A enviar', 'Instagram', 'Cliente Helena');
  const lan = (k, tipo, categoria, descricao, valor, pago) => d.lancamentos.push(reg({ data: dia(k), tipo, categoria, descricao, valor, pago }));
  lan(-50, 'Entrada', 'Dinheiro colocado na loja', 'Começo da loja', 800, true); lan(-15, 'Saída', 'Divulgação', 'Impulsionamento de vídeo', 40, true); lan(3, 'Saída', 'Internet e telefone', 'Parte da internet', 35, false);
  return d;
};
