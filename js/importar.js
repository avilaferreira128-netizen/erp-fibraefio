/* Lê o arquivo de pedidos exportado do Seller Center (.csv ou .xlsx), direto no navegador. */
(function (raiz) {
  const C = typeof require !== 'undefined' ? require('./calculos.js') : raiz.Calc;
  const limpo = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  const CAMPOS = {
    numero: ['order id', 'id do pedido', 'numero do pedido', 'n do pedido'],
    status: ['order status', 'status do pedido', 'status'],
    substatus: ['order substatus', 'substatus do pedido', 'subestado do pedido'],
    sku: ['seller sku', 'sku do vendedor'],
    nome: ['product name', 'nome do produto'],
    variacao: ['variation', 'variacao'],
    qtd: ['quantity', 'quantidade'],
    unitario: ['sku unit original price', 'preco unitario original do sku', 'preco original unitario do sku', 'preco unitario'],
    antes: ['sku subtotal before discount', 'subtotal do sku antes do desconto'],
    descLoja: ['sku seller discount', 'desconto do vendedor no sku', 'desconto do vendedor do sku', 'desconto do vendedor'],
    depois: ['sku subtotal after discount', 'subtotal do sku apos o desconto', 'subtotal do sku depois do desconto', 'subtotal do sku com desconto'],
    descPlataforma: ['sku platform discount', 'desconto da plataforma no sku', 'desconto da plataforma do sku', 'desconto da plataforma'],
    data: ['created time', 'data de criacao', 'hora de criacao', 'horario de criacao', 'criado em'],
    enviado: ['shipped time', 'hora de envio', 'horario de envio', 'data de envio', 'enviado em'],
    rastreio: ['tracking id', 'id de rastreamento', 'codigo de rastreio', 'numero de rastreamento'],
    cliente: ['recipient', 'destinatario', 'buyer username', 'nome de usuario do comprador']
  };

  function csv(texto) {
    texto = texto.replace(/^\uFEFF/, '');
    const topo = texto.slice(0, texto.search(/\r?\n|$/));
    const sep = [',', ';', '\t'].sort((a, b) => topo.split(b).length - topo.split(a).length)[0];
    const linhas = []; let l = [], c = '', dentro = false;
    for (let i = 0; i < texto.length; i++) {
      const x = texto[i];
      if (dentro) {
        if (x === '"') { if (texto[i + 1] === '"') { c += '"'; i++; } else dentro = false; } else c += x;
      } else if (x === '"') dentro = true;
      else if (x === sep) { l.push(c); c = ''; }
      else if (x === '\n') { l.push(c); linhas.push(l); l = []; c = ''; }
      else if (x !== '\r') c += x;
    }
    if (c || l.length) { l.push(c); linhas.push(l); }
    return linhas.filter(x => x.some(y => y.trim()));
  }

  /* .xlsx é um zip com XML dentro; o navegador já sabe abrir os dois. */
  async function xlsx(buffer) {
    const v = new DataView(buffer), u8 = new Uint8Array(buffer), nomes = {};
    let fim = u8.length - 22;
    while (fim >= 0 && v.getUint32(fim, true) !== 0x06054b50) fim--;
    if (fim < 0) throw new Error('Não consegui abrir este Excel.');
    let pos = v.getUint32(fim + 16, true);
    for (let i = v.getUint16(fim + 10, true); i > 0; i--) {
      const tn = v.getUint16(pos + 28, true);
      nomes[new TextDecoder().decode(u8.subarray(pos + 46, pos + 46 + tn))] = { m: v.getUint16(pos + 10, true), t: v.getUint32(pos + 20, true), o: v.getUint32(pos + 42, true) };
      pos += 46 + tn + v.getUint16(pos + 30, true) + v.getUint16(pos + 32, true);
    }
    const abrir = async nome => {
      const f = nomes[nome]; if (!f) return null;
      const ini = f.o + 30 + v.getUint16(f.o + 26, true) + v.getUint16(f.o + 28, true);
      const bytes = u8.subarray(ini, ini + f.t);
      const texto = f.m ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(bytes);
      return new DOMParser().parseFromString(texto, 'application/xml');
    };
    const tag = (el, t) => [...el.getElementsByTagNameNS('*', t)];
    const txt = el => tag(el, 't').map(t => t.textContent).join('');
    const comuns = await abrir('xl/sharedStrings.xml');
    const textos = comuns ? tag(comuns, 'si').map(txt) : [];
    const aba = Object.keys(nomes).filter(x => /^xl\/worksheets\/[^/]+\.xml$/.test(x)).sort((a, b) => a.length - b.length || (a < b ? -1 : 1))[0];
    if (!aba) throw new Error('Este Excel não tem nenhuma aba.');
    return tag(await abrir(aba), 'row').map(row => {
      const l = [];
      tag(row, 'c').forEach((c, i) => {
        const ref = (c.getAttribute('r') || '').replace(/\d/g, '');
        const col = ref ? [...ref].reduce((s, x) => s * 26 + x.charCodeAt(0) - 64, 0) - 1 : i;
        const t = c.getAttribute('t'), val = tag(c, 'v')[0];
        l[col] = t === 'inlineStr' ? txt(c) : t === 's' ? textos[+val.textContent] : val ? val.textContent : '';
      });
      return Array.from(l, x => x || '');
    }).filter(l => l.some(Boolean));
  }

  function colunas(cab) {
    const nomes = cab.map(limpo), achou = {};
    for (const k in CAMPOS) for (const apelido of CAMPOS[k]) {
      const i = nomes.indexOf(apelido);
      if (i >= 0) { achou[k] = i; break; }
    }
    return achou;
  }

  function leitorDeDatas(valores) {
    const partes = valores.map(x => /^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(x)).filter(Boolean);
    const mesPrimeiro = !partes.some(p => +p[1] > 12) && (partes.some(p => +p[2] > 12) || valores.some(x => /[ap]m\s*$/i.test(x)));
    return x => {
      let m = /^\s*(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})/.exec(x || '');
      if (m) return [m[1], m[2].padStart(2, '0'), m[3].padStart(2, '0')].join('-');
      m = /^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(x || '');
      if (m) return [m[3], m[mesPrimeiro ? 1 : 2].padStart(2, '0'), m[mesPrimeiro ? 2 : 1].padStart(2, '0')].join('-');
      if (/^\d{5}(\.\d+)?$/.test(x || '')) return new Date(Date.UTC(1899, 11, 30) + Math.floor(+x) * 86400000).toISOString().slice(0, 10);
      return '';
    };
  }

  /* null = pedido ainda não pago, que não deve entrar. */
  function status(s, sub) {
    const x = limpo(s), t = x + ' ' + limpo(sub);
    if (/unpaid|nao pago|aguardando pagamento|awaiting payment/.test(t)) return null;
    if (/cancel/.test(x)) return 'Cancelado';
    if (/complet|conclu|delivered|entregue/.test(t) && !/nao entregue|undelivered/.test(t)) return 'Entregue';
    if (/to ship|a enviar|para enviar|awaiting|aguardando|preparando|on hold|em espera/.test(t)) return 'A enviar';
    if (/shipped|transit|enviado|transito|a caminho/.test(t)) return 'Enviado';
    return undefined;
  }

  function pedidos(linhas) {
    if (!linhas.length) throw new Error('O arquivo está vazio.');
    const col = colunas(linhas[0]);
    const faltam = ['numero', 'status', 'nome', 'qtd'].filter(k => col[k] === undefined);
    if (col.antes === undefined && col.depois === undefined && col.unitario === undefined) faltam.push('preço');
    if (faltam.length) throw new Error('Não reconheci estas colunas: ' + faltam.join(', ') + '. Confira se é o arquivo de pedidos do Seller Center.');
    const v = (l, k) => col[k] === undefined ? '' : String(l[col[k]] == null ? '' : l[col[k]]).trim();
    const corpo = linhas.slice(1).filter(l => /\d{6,}/.test(v(l, 'numero')));
    const data = leitorDeDatas(corpo.flatMap(l => [v(l, 'data'), v(l, 'enviado')]));
    const mapa = new Map(), desconhecidos = new Set(); let naoPagos = 0;
    for (const l of corpo) {
      const numero = v(l, 'numero').replace(/\D/g, '');
      const st = status(v(l, 'status'), v(l, 'substatus'));
      if (st === null) { naoPagos++; continue; }
      if (st === undefined) desconhecidos.add(v(l, 'status'));
      const q = C.numero(v(l, 'qtd')) || 1;
      /* A taxa usa o preço com o desconto da loja; o desconto pago pelo TikTok não diminui a venda. */
      const total = col.antes !== undefined && col.descLoja !== undefined ? C.numero(v(l, 'antes')) - Math.abs(C.numero(v(l, 'descLoja')))
        : col.depois !== undefined ? C.numero(v(l, 'depois')) + Math.abs(C.numero(v(l, 'descPlataforma')))
          : C.numero(v(l, 'unitario')) * q;
      if (!mapa.has(numero)) mapa.set(numero, {
        numero, status: st || 'A enviar', data: data(v(l, 'data')), enviadoEm: data(v(l, 'enviado')),
        rastreio: v(l, 'rastreio'), cliente: v(l, 'cliente'), itens: []
      });
      const variacao = /^(default|padrao)$/.test(limpo(v(l, 'variacao'))) ? '' : v(l, 'variacao');
      const nome = [v(l, 'nome'), variacao].filter(Boolean).join(' · ');
      const sku = v(l, 'sku');
      mapa.get(numero).itens.push({ sku, nome, chave: limpo(sku || nome), q, preco: C.cent(total / q) });
    }
    return { pedidos: [...mapa.values()], naoPagos, desconhecidos: [...desconhecidos] };
  }

  async function arquivo(file) {
    if (/\.xls$/i.test(file.name)) throw new Error('Este é o Excel antigo (.xls). Exporte como .csv ou .xlsx.');
    return pedidos(/\.xlsx$/i.test(file.name) ? await xlsx(await file.arrayBuffer()) : csv(await file.text()));
  }

  const Importar = { arquivo, pedidos, csv, limpo };
  if (typeof module !== 'undefined') module.exports = Importar; else raiz.Importar = Importar;
})(typeof window !== 'undefined' ? window : globalThis);
