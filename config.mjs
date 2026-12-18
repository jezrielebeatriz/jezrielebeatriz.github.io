// Configuração pública da V2. NÃO colocar tokens ou lista de convidados aqui.
// WhatsApp de destino: número do noivo informado e autorizado por Will em 17/11/2026 (ver DECISOES.md).
// Vazio = o convidado escolhe o contato no próprio WhatsApp (comportamento anterior).
import { fotosProvisorias } from './fotos.mjs?v=202612182046';

const base = {
  casal: 'Jezriel e Beatriz',
  dataTexto: '27/03/2027',
  whatsapp: '558781324530',
  /**
   * Trilha instrumental do convite (Will, 17/11/2026; AAC 96 kbps, sem metadados), em site/v2/audio/.
   * Se o arquivo faltar no pacote, o convite funciona sem música ("Sem música").
   */
  musica: { src: 'audio/musica-convite-instrumental.m4a', titulo: 'Música do convite', inicioSegundos: 0, loop: true, volumeInicial: 0.5 },
  /**
   * Fotos da galeria (0 a 20). Cada item: { src, srcset?, alt, legenda?, foco? } (foco = object-position, ex.: '30% 20%').
   * Sem fotos, a folha de memórias não existe. Enquanto as fotos do casal não chegam, entram 3 imagens PROVISÓRIAS
   * (recortes das duas bases de demonstração). Em demonstração, ?fotos=N simula de 0 a 20.
   */
  // Fotos do casal (18/12/2026): 7 fotos otimizadas via scripts/otimizar-fotos.py (WebP 480w/960w, sem metadados).
  // Sequência completa 1..7 substituindo as 7 imagens anteriores do convite:
  //   - Retangulares (texto + foto em index.html): 1 (Capa), 2 (Revelação), 6 (Celebração), 7 (Confirmar presença).
  //   - Verticais 2:3 (folhas próprias da galeria abaixo, intercaladas aos versículos): 3, 4 (recortada vertical) e 5.
  fotos: [
    { n: 3, w: 480, h: 720, encaixe: 'cheia', foco: '48% 52%', alt: 'Jezriel e Beatriz se olhando sob a árvore florida' },
    { n: 4, w: 480, h: 720, encaixe: 'cheia', foco: '50% 50%', alt: 'Jezriel e Beatriz de mãos dadas no campo ao pôr do sol' },
    { n: 5, w: 480, h: 720, encaixe: 'cheia', foco: '50% 48%', alt: 'Jezriel e Beatriz de mãos dadas sorrindo sob a árvore florida' },
  ].map(({ n, w, h, encaixe, foco, alt }) => ({
    src: `assets/fotos/casal-${n}-480.webp?v=202612182046`,
    srcset: `assets/fotos/casal-${n}-480.webp?v=202612182046 480w, assets/fotos/casal-${n}-960.webp?v=202612182046 960w`,
    w,
    h,
    encaixe,
    alt,
    foco,
  })),
  fotosProvisorias: false,
  /**
   * Lista de presentes: link externo. Desde 05/12/2026 (Will): lista de afiliados no Mercado Livre (antes: Lista Ideal, 21/11/2026).
   * >>> Quando o casal mandar o link, COLAR AQUI em `link` (entre as aspas) e publicar. <<<
   * Vazio = o botão aparece desativado com "O link da lista chega em breve". `ativa: false` remove a folha.
   */
  presentes: { ativa: true, link: 'https://meli.la/1apJyda', site: 'Mercado Livre' },
  /**
   * Presente em Pix (Will, 05/12/2026): folha depois da lista, para transferir direto para o noivo.
   * chave = celular do noivo (chave Pix informada por Will). nome = titular completo (Will, 05/12/2026). nome/cidade entram no código Pix (sem acento; o app do banco
   * mostra o nome do titular cadastrado). >>> Trocou a chave, o nome ou a cidade? Rodar `node scripts/gerar-pix-qr.mjs`. <<<
   * `ativa: false` remove a folha.
   */
  pix: { ativa: true, chave: '87981324530', nome: 'Jezriel De Araujo Sousa', cidade: 'Ouricuri', quem: 'Jezriel De Araujo Sousa' },
};

/** Gancho de QA: window.__JB_V2_CONFIG__ (definido antes do módulo) mescla a configuração, só no navegador de teste. */
export function carregarConfig() {
  const extra = (typeof window !== 'undefined' && window.__JB_V2_CONFIG__) || {};
  return { ...base, ...extra, musica: { ...base.musica, ...(extra.musica || {}) } };
}
