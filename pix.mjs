// Presente em Pix (05/12/2026, pedido de Will): folha logo depois da lista de presentes, para quem prefere
// transferir direto para o noivo em vez de escolher um item. Ver docs/V2-PRESENTES.md (D49).
//
// - Código "Pix Copia e Cola" (BR Code estático, padrão EMV do Banco Central) montado aqui a partir de config.mjs → pix.
// - O QR Code é gerado ANTES, no projeto (scripts/gerar-pix-qr.mjs, biblioteca qrcode local), e fica em pix-qr.mjs como
//   um desenho SVG: nada é baixado nem calculado no aparelho do convidado. Se o QR gravado não corresponder ao código
//   atual (chave trocada sem regenerar), o QR some e ficam só os botões de copiar: nunca mostrar QR desatualizado.
// - Sem valor fixo: o convidado digita o valor no app do banco. Nada de innerHTML: tudo por textContent/atributos.

/** Campo EMV: id (2 dígitos) + tamanho (2 dígitos) + valor. */
function campo(id, valor) {
  const v = String(valor);
  if (v.length > 99) throw new Error(`Campo Pix ${id} longo demais.`);
  return id + String(v.length).padStart(2, '0') + v;
}

/** CRC16-CCITT-FALSE (polinômio 0x1021, início 0xFFFF), como exige o BR Code. Devolve 4 hex maiúsculos. */
export function crc16(texto) {
  let crc = 0xffff;
  for (const ch of texto) {
    crc ^= ch.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Tira acentos e o que não é ASCII simples (nome e cidade do BR Code), com limite de tamanho. */
function ascii(s, max) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .-]/g, '').trim().slice(0, max);
}

/** Chave de celular no formato do Pix: +55 + DDD + número (aceita DDD + número com ou sem +55, espaços e traços). */
export function chaveCelular(chave) {
  let d = String(chave || '').replace(/\D/g, '');
  if (d.length === 13 && d.startsWith('55')) d = d.slice(2);
  return d.length === 11 ? `+55${d}` : '';
}

/** "(87) 98132-4530" para leitura na tela. */
export function celularLegivel(chave) {
  const d = chaveCelular(chave).slice(3);
  return d ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : '';
}

/**
 * BR Code estático "Pix Copia e Cola", sem valor (o convidado escolhe) e sem identificador (***).
 * @param {{chave:string, nome:string, cidade:string}} cfg
 */
export function payloadPix({ chave, nome, cidade } = {}) {
  const k = chaveCelular(chave);
  const n = ascii(nome, 25), c = ascii(cidade, 15).toUpperCase();
  if (!k || !n || !c) return '';
  const corpo = campo('00', '01')
    + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', k))
    + campo('52', '0000') + campo('53', '986') + campo('58', 'BR')
    + campo('59', n) + campo('60', c)
    + campo('62', campo('05', '***'))
    + '6304';
  return corpo + crc16(corpo);
}

function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const f of filhos.flat()) if (f != null && f !== false) el.append(f.nodeType ? f : document.createTextNode(String(f)));
  return el;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function desenhoQr(qr) {
  const s = document.createElementNS(SVG_NS, 'svg');
  const m = 2; // margem (zona de silêncio) em módulos, além do fundo branco do quadro
  s.setAttribute('viewBox', `${-m} ${-m} ${qr.tamanho + 2 * m} ${qr.tamanho + 2 * m}`);
  s.setAttribute('shape-rendering', 'crispEdges');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('class', 'pix__qr-svg');
  const fundo = document.createElementNS(SVG_NS, 'rect');
  for (const [k, v] of Object.entries({ x: -m, y: -m, width: qr.tamanho + 2 * m, height: qr.tamanho + 2 * m, fill: '#fff' })) fundo.setAttribute(k, v);
  const p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute('d', qr.caminho); p.setAttribute('fill', '#1f2a1c');
  s.append(fundo, p);
  return s;
}

async function copiar(texto, status, okMsg) {
  try {
    await navigator.clipboard.writeText(texto);
    status.textContent = okMsg;
  } catch {
    const area = h('textarea', { readonly: true, class: 'pix__area', 'aria-hidden': 'true' });
    area.value = texto;
    document.body.append(area);
    try { area.select(); status.textContent = document.execCommand?.('copy') ? okMsg : 'Não deu para copiar sozinho. Use a chave escrita acima.'; }
    catch { status.textContent = 'Não deu para copiar sozinho. Use a chave escrita acima.'; }
    area.remove();
  }
}

/**
 * Monta a folha do Pix.
 * @param {{ativa?:boolean, chave:string, nome:string, cidade:string, quem?:string}} cfg config.mjs → pix
 * @param {object} t textos.mjs → pix
 * @param {{payload:string, tamanho:number, caminho:string}|null} qr pix-qr.mjs (gerado)
 * @returns {HTMLElement|null}
 */
export function montarFolhaPix(cfg, t, qr) {
  if (!cfg || cfg.ativa === false) return null;
  const payload = payloadPix(cfg);
  if (!payload) return null;
  const qrValido = qr && qr.payload === payload && qr.caminho ? qr : null;
  const status = h('p', { class: 'pix__status', role: 'status', 'aria-live': 'polite' });
  const titulo = h('h2', { class: 'gifts__title pix__title line', style: '--i:1' }, `${t.titulo[0]} `, h('em', { text: t.titulo[1] }));
  const dados = h('div', { class: 'pix__dados' },
    h('span', { class: 'pix__rotulo', text: t.rotuloChave }),
    h('strong', { class: 'pix__chave', text: celularLegivel(cfg.chave) }),
    h('span', { class: 'pix__quem', text: t.quem(cfg.quem || cfg.nome) }),
  );
  return h('article', { class: 'sheet sheet--gifts sheet--pix', 'data-title': 'Presente em Pix', 'aria-label': 'Presente em Pix' },
    h('div', { class: 'sheet__inner' },
      h('p', { class: 'eyebrow line', style: '--i:0', text: t.eyebrow }),
      titulo,
      h('p', { class: 'gifts__text pix__text line', style: '--i:2', text: t.texto }),
      h('div', { class: `pix__card line${qrValido ? '' : ' is-sem-qr'}`, style: '--i:3' },
        qrValido ? h('figure', { class: 'pix__qr', role: 'img', 'aria-label': t.qrAlt }, desenhoQr(qrValido)) : null,
        dados,
      ),
      h('p', { class: 'pix__acoes line', style: '--i:4' },
        h('button', { type: 'button', class: 'btn btn--primary', onclick: () => copiar(payload, status, t.copiadoCodigo) }, t.botaoCodigo),
        h('button', { type: 'button', class: 'pix__link', onclick: () => copiar(chaveCelular(cfg.chave), status, t.copiadoChave) }, t.botaoChave),
      ),
      status,
      h('p', { class: 'gifts__nota pix__nota line', style: '--i:5', text: typeof t.como === 'function' ? t.como(cfg.quem || cfg.nome) : t.como }),
    ),
  );
}
