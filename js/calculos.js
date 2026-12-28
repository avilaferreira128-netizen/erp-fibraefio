/* Contas do ERP. Nada aqui mexe na tela: recebe os dados e devolve números. */
(function (raiz) {
  const PADRAO = {
    limite: 50, pctBaixa: 10, fixaBaixa: 4, pctAlta: 6, fixaAlta: 6,
    freteGratis: true, fretePct: 6, freteTeto: 50,
    isencaoAte: '', imposto: 0, valorHora: 0, margem: 30, diasEnvio: 2
  };
  const FORA_DO_LUCRO = ['Retirada das sócias', 'Dinheiro colocado na loja'];
  const n = v => Number(v) || 0;
  const cent = v => Math.round((n(v) + Number.EPSILON) * 100) / 100;
  const soma = (l, f) => l.reduce((s, x) => s + n(f(x)), 0);
  const preenchido = v => v !== '' && v !== null && v !== undefined;

  /* Taxas do TikTok Shop. A faixa depende do preço de cada unidade já com o desconto da loja. */
  function taxasTikTok(itens, desconto, afiliado, data, cfg) {
    const bruto = soma(itens, i => n(i.q) * n(i.preco));
    const fator = bruto ? Math.max(0, bruto - n(desconto)) / bruto : 0;
    const isento = cfg.isencaoAte && data && data <= cfg.isencaoAte;
    const t = { comissao: 0, fixa: 0, frete: 0, afiliado: 0 };
    for (const i of itens) {
      const p = n(i.preco) * fator, q = n(i.q);
      if (!q || !p) continue;
      const alta = p >= n(cfg.limite);
      if (!isento) t.comissao += p * q * n(alta ? cfg.pctAlta : cfg.pctBaixa) / 100;
      t.fixa += q * n(alta ? cfg.fixaAlta : cfg.fixaBaixa);
      if (cfg.freteGratis) t.frete += q * Math.min(p * n(cfg.fretePct) / 100, n(cfg.freteTeto));
      t.afiliado += p * q * n(afiliado) / 100;
    }
    for (const k in t) t[k] = cent(t[k]);
    t.total = cent(t.comissao + t.fixa + t.frete + t.afiliado);
    return t;
  }

  /* Menor preço que deixa a margem pedida depois de todas as taxas. null = margem impossível. */
  function precoIdeal(custo, margem, afiliado, tiktok, cfg) {
    const base = 1 - (n(margem) + n(cfg.imposto) + (tiktok ? n(afiliado) : 0)) / 100;
    if (!tiktok) return base > 0 ? cent(n(custo) / base) : null;
    const frete = cfg.freteGratis ? n(cfg.fretePct) / 100 : 0;
    const db = base - n(cfg.pctBaixa) / 100 - frete;
    if (db > 0) {
      const p = (n(custo) + n(cfg.fixaBaixa)) / db;
      if (p < n(cfg.limite)) return cent(p);
    }
    const da = base - n(cfg.pctAlta) / 100;
    let p = da - frete > 0 ? (n(custo) + n(cfg.fixaAlta)) / (da - frete) : Infinity;
    if (frete && p * frete > n(cfg.freteTeto)) p = da > 0 ? (n(custo) + n(cfg.fixaAlta) + n(cfg.freteTeto)) / da : Infinity;
    return isFinite(p) ? cent(Math.max(p, n(cfg.limite))) : null;
  }

  /* Resultado de um pedido. Quando o valor recebido é informado, ele manda: a diferença é a taxa real. */
  function resultado(p) {
    if (p.status === 'Cancelado') return { bruto: 0, receita: 0, taxas: 0, custo: 0, imposto: 0, envio: n(p.envio), lucro: -n(p.envio) || 0 };
    const itens = p.itens || [];
    const devolvido = p.status === 'Devolvido';
    const bruto = cent(soma(itens, i => n(i.q) * n(i.preco)));
    const receita = devolvido ? 0 : cent(bruto - n(p.desconto) + n(p.frete));
    const custo = devolvido && p.voltouEstoque ? 0 : cent(soma(itens, i => n(i.q) * n(i.custo)));
    const taxas = !devolvido && p.recebidoEm && preenchido(p.recebido) ? cent(receita - n(p.recebido)) : n(p.taxas);
    const imposto = devolvido ? 0 : n(p.imposto);
    const envio = n(p.envio);
    return { bruto, receita, taxas, custo, imposto, envio, lucro: cent(receita - taxas - custo - imposto - envio) };
  }

  const aReceber = p => { const r = resultado(p); return cent(r.receita - n(p.taxas)); };

  /* Tudo que é estoque sai dos registros: cancelar ou editar um pedido acerta o saldo sozinho. */
  function indices(d) {
    const cfg = Object.assign({}, PADRAO, (d.config[0] || {}).dados || {});
    const produtos = new Map(d.produtos.map(p => [p.id, p]));
    const materiais = new Map(d.materiais.map(m => [m.id, m]));
    const estP = new Map(), estM = new Map(), ultimo = new Map();
    const mais = (m, k, v) => m.set(k, Math.round((n(m.get(k)) + v) * 1000) / 1000);
    for (const a of d.ajustes) mais(a.tipo === 'material' ? estM : estP, a.item, n(a.qtd));
    for (const c of d.compras) {
      mais(estM, c.material, n(c.qtd));
      const u = ultimo.get(c.material), k = (c.data || '') + (c.atualizado || '');
      if (n(c.qtd) > 0 && (!u || k >= u.k)) ultimo.set(c.material, { k, v: n(c.total) / n(c.qtd) });
    }
    for (const o of d.producao) if (o.status === 'Pronta') {
      mais(estP, o.produto, n(o.qtd));
      for (const c of o.consumo || []) mais(estM, c.m, -n(c.q));
    }
    for (const p of d.pedidos) {
      if (p.status === 'Cancelado' || (p.status === 'Devolvido' && p.voltouEstoque)) continue;
      for (const i of p.itens || []) if (i.p) mais(estP, i.p, -n(i.q));
    }
    const custoMaterial = id => ultimo.has(id) ? ultimo.get(id).v : n((materiais.get(id) || {}).custo);
    const custoProduto = p => {
      const material = soma(p.ficha || [], f => n(f.q) * custoMaterial(f.m));
      const trabalho = n(p.horas) * n(cfg.valorHora);
      return { material: cent(material), trabalho: cent(trabalho), total: cent(material + trabalho) };
    };
    return {
      cfg, produtos, materiais, custoMaterial, custoProduto,
      estoqueProduto: id => n(estP.get(id)), estoqueMaterial: id => n(estM.get(id))
    };
  }

  function mes(d, cfg, ym) {
    const r = { pedidos: 0, pecas: 0, receita: 0, taxas: 0, custo: 0, imposto: 0, envio: 0, despesas: 0, outras: 0, entrou: 0, saiu: 0 };
    const no = x => String(x || '').slice(0, 7) === ym;
    for (const p of d.pedidos) {
      if (no(p.data)) {
        const x = resultado(p);
        for (const k of ['receita', 'taxas', 'custo', 'imposto', 'envio']) r[k] += x[k];
        if (p.status !== 'Cancelado' && p.status !== 'Devolvido') { r.pedidos++; r.pecas += soma(p.itens || [], i => i.q); }
      }
      if (no(p.recebidoEm)) r.entrou += preenchido(p.recebido) ? n(p.recebido) : aReceber(p);
      if (n(p.envio) && no(p.enviadoEm || p.data)) r.saiu += n(p.envio);
    }
    for (const c of d.compras) if (no(c.data)) r.saiu += n(c.total);
    for (const l of d.lancamentos) if (no(l.data)) {
      const entrada = l.tipo === 'Entrada';
      if (l.pago) r[entrada ? 'entrou' : 'saiu'] += n(l.valor);
      const jaContado = l.categoria === 'Impostos' && n(cfg.imposto) > 0;
      if (!FORA_DO_LUCRO.includes(l.categoria) && !jaContado) r[entrada ? 'outras' : 'despesas'] += n(l.valor);
    }
    for (const k in r) r[k] = cent(r[k]);
    r.lucro = cent(r.receita + r.outras - r.taxas - r.custo - r.imposto - r.envio - r.despesas);
    r.caixa = cent(r.entrou - r.saiu);
    return r;
  }

  /* Aceita "1.234,56", "1234.56", "R$ 149,90" e "BRL 149.90". */
  function numero(v) {
    if (typeof v === 'number') return v;
    let s = String(v == null ? '' : v).replace(/[^\d.,-]/g, '');
    if (!s) return 0;
    const v1 = s.lastIndexOf(','), p1 = s.lastIndexOf('.');
    if (v1 >= 0 && p1 >= 0) s = v1 > p1 ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (v1 >= 0) s = s.replace(',', '.');
    else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return Number(s) || 0;
  }

  const Calc = { PADRAO, FORA_DO_LUCRO, n, cent, soma, taxasTikTok, precoIdeal, resultado, aReceber, indices, mes, numero, preenchido };
  if (typeof module !== 'undefined') module.exports = Calc; else raiz.Calc = Calc;
})(typeof window !== 'undefined' ? window : globalThis);
