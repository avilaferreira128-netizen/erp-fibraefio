/**
 * Fibra & Fio ERP: a parte que roda dentro da Planilha Google.
 *
 * 1. Cole este arquivo em Extensões > Apps Script.
 * 2. Rode a função "configurar" e copie a senha que aparece no registro de execução.
 * 3. Implante como app da Web (Executar como: Eu. Quem pode acessar: Qualquer pessoa).
 *
 * "Qualquer pessoa" só deixa o site chegar até aqui. Sem a senha, nenhum dado sai.
 */

var TABELAS = {
  produtos: ['id', 'versao', 'nome', 'cor', 'tom', 'sku', 'preco', 'horas', 'minimo', 'medidas', 'peso', 'ficha', 'obs', 'arquivado', 'foto', 'atualizado', 'excluido'],
  materiais: ['id', 'versao', 'nome', 'tipo', 'unidade', 'custo', 'minimo', 'fornecedor', 'obs', 'atualizado', 'excluido'],
  compras: ['id', 'versao', 'data', 'material', 'nome', 'qtd', 'total', 'fornecedor', 'atualizado', 'excluido'],
  ajustes: ['id', 'versao', 'data', 'tipo', 'item', 'nome', 'qtd', 'motivo', 'atualizado', 'excluido'],
  pedidos: ['id', 'versao', 'numero', 'canal', 'data', 'cliente', 'contato', 'resumo', 'itens', 'desconto', 'frete', 'envio', 'afiliado', 'taxas', 'taxaManual', 'imposto', 'status', 'prazo', 'enviadoEm', 'rastreio', 'recebidoEm', 'recebido', 'voltouEstoque', 'obs', 'atualizado', 'excluido'],
  producao: ['id', 'versao', 'produto', 'nome', 'qtd', 'status', 'responsavel', 'prazo', 'concluidaEm', 'consumo', 'obs', 'atualizado', 'excluido'],
  lancamentos: ['id', 'versao', 'data', 'tipo', 'categoria', 'descricao', 'valor', 'pago', 'atualizado', 'excluido'],
  config: ['id', 'versao', 'dados', 'atualizado', 'excluido']
};
var COLUNAS_JSON = { ficha: 1, itens: 1, consumo: 1, dados: 1 };
var DIAS_LOGADO = 30;
var MAX_ERROS = 8;

/** Rode uma vez, na instalação. Rodar de novo não apaga nada nem troca a senha. */
function configurar() {
  var props = PropertiesService.getScriptProperties();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Abra este script pela planilha: Extensões > Apps Script.');
  props.setProperty('planilha', ss.getId());
  Object.keys(TABELAS).forEach(function (t) { aba_(ss, t); });
  if (props.getProperty('senha')) {
    Logger.log('Tudo pronto. A senha continua a mesma. Se esqueceu, rode a função novaSenha.');
  } else {
    novaSenha();
  }
}

/** Esqueceu a senha? Rode esta função. Todos os aparelhos precisam entrar de novo. */
function novaSenha() {
  var letras = 'abcdefghjkmnpqrstuvwxyz23456789';
  var bruto = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var senha = '';
  for (var i = 0; i < 12; i++) {
    senha += letras.charAt(parseInt(bruto.substr(i * 4, 4), 16) % letras.length);
    if (i === 3 || i === 7) senha += '-';
  }
  gravarSenha_(senha);
  Logger.log('SENHA DO ERP: ' + senha);
}

function doGet() {
  return json_({ ok: true, mensagem: 'ERP Fibra & Fio no ar. Abra pelo site.' });
}

function doPost(e) {
  try {
    var p = JSON.parse(e.postData.contents);
    if (p.acao === 'entrar') return json_(entrar_(p));
    if (!tokenValido_(p.token)) return json_({ ok: false, erro: 'sessao' });
    if (p.acao === 'carregar') return json_(carregar_());
    if (p.acao === 'salvar') return json_(salvar_(p.linhas));
    if (p.acao === 'trocarSenha') return json_(trocarSenha_(p));
    return json_({ ok: false, erro: 'Ação desconhecida.' });
  } catch (err) {
    return json_({ ok: false, erro: 'Erro na planilha: ' + (err && err.message ? err.message : err) });
  }
}

/* ---------- acesso ---------- */

function entrar_(p) {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('senha')) return { ok: false, erro: 'Rode a função "configurar" no Apps Script antes de entrar.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var erros = JSON.parse(props.getProperty('erros') || '{"n":0,"ate":0}');
    if (erros.ate > Date.now()) return { ok: false, erro: 'Muitas tentativas. Espere 15 minutos e tente de novo.' };
    if (!senhaConfere_(p.senha)) {
      erros.n++;
      if (erros.n >= MAX_ERROS) erros = { n: 0, ate: Date.now() + 15 * 60000 };
      props.setProperty('erros', JSON.stringify(erros));
      return { ok: false, erro: 'Senha incorreta.' };
    }
    props.deleteProperty('erros');
  } finally {
    lock.releaseLock();
  }
  return { ok: true, token: novoToken_() };
}

function trocarSenha_(p) {
  if (!senhaConfere_(p.atual)) return { ok: false, erro: 'A senha atual não confere.' };
  if (String(p.nova || '').length < 10) return { ok: false, erro: 'Use pelo menos 10 caracteres.' };
  gravarSenha_(String(p.nova));
  return { ok: true, token: novoToken_() };
}

function gravarSenha_(senha) {
  var props = PropertiesService.getScriptProperties();
  var sal = Utilities.getUuid();
  props.setProperties({
    sal: sal,
    senha: resumo_(senha, sal),
    segredo: Utilities.getUuid() + Utilities.getUuid()
  });
  props.deleteProperty('erros');
}

function senhaConfere_(senha) {
  var props = PropertiesService.getScriptProperties();
  return iguais_(resumo_(String(senha || '').trim(), props.getProperty('sal')), props.getProperty('senha'));
}

function resumo_(senha, sal) {
  var h = sal + senha;
  for (var i = 0; i < 200; i++) {
    h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + h, Utilities.Charset.UTF_8));
  }
  return h;
}

function assinar_(texto) {
  var segredo = PropertiesService.getScriptProperties().getProperty('segredo');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(texto, segredo));
}

function novoToken_() {
  var fim = String(Date.now() + DIAS_LOGADO * 86400000);
  return fim + '.' + assinar_(fim);
}

function tokenValido_(token) {
  var partes = String(token || '').split('.');
  if (partes.length !== 2 || !(Number(partes[0]) > Date.now())) return false;
  return iguais_(partes[1], assinar_(partes[0]));
}

function iguais_(a, b) {
  a = String(a); b = String(b);
  var dif = a.length ^ b.length;
  for (var i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1));
  return dif === 0;
}

/* ---------- dados ---------- */

function planilha_() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('planilha'));
}

/** Devolve a aba, criando a aba e as colunas que faltarem. */
function aba_(ss, t) {
  var aba = ss.getSheetByName(t) || ss.insertSheet(t);
  var largura = aba.getLastColumn();
  var cab = largura ? aba.getRange(1, 1, 1, largura).getValues()[0].map(String) : [];
  var faltam = TABELAS[t].filter(function (c) { return cab.indexOf(c) < 0; });
  if (faltam.length) {
    var sobra = largura + faltam.length - aba.getMaxColumns();
    if (sobra > 0) aba.insertColumnsAfter(aba.getMaxColumns(), sobra);
    aba.getRange(1, largura + 1, 1, faltam.length).setValues([faltam]);
    aba.setFrozenRows(1);
    cab = cab.concat(faltam);
  }
  return { aba: aba, cab: cab };
}

function ler_(ss, t) {
  var a = aba_(ss, t);
  var n = a.aba.getLastRow() - 1;
  var fuso = ss.getSpreadsheetTimeZone();
  var linhas = n > 0 ? a.aba.getRange(2, 1, n, a.cab.length).getValues() : [];
  a.brutas = linhas;
  a.linhas = linhas.map(function (valores) {
    var r = {};
    a.cab.forEach(function (c, i) {
      if (TABELAS[t].indexOf(c) >= 0) r[c] = deCelula_(c, valores[i], fuso);
    });
    return r;
  });
  return a;
}

function deCelula_(coluna, v, fuso) {
  if (v instanceof Date) return Utilities.formatDate(v, fuso, 'yyyy-MM-dd');
  if (typeof v === 'string' && v.charAt(0) === "'") v = v.slice(1);
  if (COLUNAS_JSON[coluna]) {
    if (!v) return null;
    try { return JSON.parse(v); } catch (e) { return null; }
  }
  return v;
}

/** O apóstrofo faz o Google guardar como texto: nada vira fórmula nem data trocada. */
function paraCelula_(coluna, v) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number' && isFinite(v)) return v;
  if (typeof v === 'boolean') return v;
  var s = COLUNAS_JSON[coluna] ? JSON.stringify(v) : String(v);
  if (s.length > 49000) throw new Error('O campo "' + coluna + '" ficou grande demais.');
  return "'" + s;
}

function carregar_() {
  var ss = planilha_();
  var dados = {};
  Object.keys(TABELAS).forEach(function (t) {
    dados[t] = ler_(ss, t).linhas.filter(function (r) { return r.id && r.excluido !== true; });
  });
  return { ok: true, dados: dados, planilha: ss.getUrl() };
}

/**
 * Grava várias linhas de uma vez. Se outra pessoa mudou alguma delas antes,
 * nada é gravado e o site avisa.
 */
function salvar_(linhas) {
  if (!Array.isArray(linhas) || !linhas.length || linhas.length > 500) return { ok: false, erro: 'Nada para salvar.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = planilha_();
    var abas = {};
    var agora = new Date().toISOString();
    var prontas = linhas.map(function (l) {
      if (!Object.prototype.hasOwnProperty.call(TABELAS, l.t) || !l.r || !l.r.id) throw new Error('Registro inválido.');
      var a = abas[l.t] || (abas[l.t] = ler_(ss, l.t));
      var pos = -1;
      for (var i = 0; i < a.linhas.length; i++) if (String(a.linhas[i].id) === String(l.r.id)) { pos = i; break; }
      var atual = pos < 0 ? 0 : Number(a.linhas[pos].versao) || 0;
      if (atual !== (Number(l.r.versao) || 0)) return null;
      var r = {};
      TABELAS[l.t].forEach(function (c) { if (l.r[c] !== undefined) r[c] = l.r[c]; });
      r.versao = atual + 1;
      r.atualizado = agora;
      /* Colunas que você criar na planilha, à direita das do ERP, ficam como estão. */
      var fim = 0;
      a.cab.forEach(function (c, k) { if (TABELAS[l.t].indexOf(c) >= 0) fim = k + 1; });
      var cels = a.cab.slice(0, fim).map(function (c, k) {
        if (TABELAS[l.t].indexOf(c) >= 0) return paraCelula_(c, r[c]);
        return pos < 0 ? '' : a.brutas[pos][k];
      });
      return { t: l.t, a: a, pos: pos, r: r, cels: cels };
    });
    if (prontas.indexOf(null) >= 0) return { ok: false, erro: 'conflito' };
    prontas.forEach(function (p) {
      var linha = p.pos < 0 ? p.a.aba.getLastRow() + 1 : p.pos + 2;
      if (linha > p.a.aba.getMaxRows()) p.a.aba.insertRowsAfter(p.a.aba.getMaxRows(), 50);
      p.a.aba.getRange(linha, 1, 1, p.cels.length).setValues([p.cels]);
    });
    SpreadsheetApp.flush();
    return { ok: true, linhas: prontas.map(function (p) { return { t: p.t, r: p.r }; }) };
  } finally {
    lock.releaseLock();
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
