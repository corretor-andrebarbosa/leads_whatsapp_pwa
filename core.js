// LeadsWA Pro — núcleo puro (parser, score, templates). Testável em Node e no navegador.
export const ETAPAS = [
  { id: "novo", rotulo: "Novo" },
  { id: "contato", rotulo: "Em contato" },
  { id: "qualificado", rotulo: "Qualificado" },
  { id: "visita", rotulo: "Visita" },
  { id: "proposta", rotulo: "Proposta" },
  { id: "ganho", rotulo: "Ganho" },
  { id: "perdido", rotulo: "Perdido" },
];

const DDDS = new Set([11,12,13,14,15,16,17,18,19,21,22,24,27,28,31,32,33,34,35,37,38,41,42,43,44,45,46,47,48,49,51,53,54,55,61,62,63,64,65,66,67,68,69,71,73,74,75,77,79,81,82,83,84,85,86,87,88,89,91,92,93,94,95,96,97,98,99]);

// Corrige confusões típicas de OCR apenas dentro de sequências que parecem telefone.
export function corrigirOCR(texto) {
  return String(texto || "").replace(/(?<![A-Za-zÀ-ÿ])[+()\-.\s0-9OoIl|]{8,}(?![A-Za-zÀ-ÿ])/g, (trecho) => {
    const digitos = trecho.replace(/\D/g, "").length;
    if (digitos < 7) return trecho;
    return trecho.replace(/[Oo]/g, "0").replace(/[Il|]/g, "1");
  });
}

export function normalizarTelefone(bruto) {
  let d = String(bruto || "").replace(/\D/g, "");
  if (d.startsWith("0055")) d = d.slice(4);
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1); // tronco 0 + DDD
  if (d.length !== 10 && d.length !== 11) return null;
  const ddd = Number(d.slice(0, 2));
  if (!DDDS.has(ddd)) return null;
  const numero = d.slice(2);
  if (/^(\d)\1+$/.test(numero)) return null;
  if (d.length === 11) {
    if (!numero.startsWith("9")) return null; // celular BR atual
    return { e164: "55" + d, tipo: "celular", ddd };
  }
  // 10 dígitos: fixo (2-5) ou celular antigo (6-9, ganha o 9)
  if (/^[6-9]/.test(numero)) return { e164: "55" + d.slice(0, 2) + "9" + numero, tipo: "celular", ddd };
  if (/^[2-5]/.test(numero)) return { e164: "55" + d, tipo: "fixo", ddd };
  return null;
}

export function formatarTelefone(e164) {
  const d = String(e164 || "").replace(/\D/g, "");
  if (d.length === 13) return `+55 (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
  if (d.length === 12) return `+55 (${d.slice(2, 4)}) ${d.slice(4, 8)}-${d.slice(8)}`;
  return e164 || "";
}

const RE_TELEFONE = /(?:\+?55[\s.\-]?)?(?:\(?\d{2}\)?[\s.\-]?)(?:9[\s.\-]?\d{4}|\d{4})[\s.\-]?\d{4}\b/g;

function limparNome(trecho) {
  return trecho
    .replace(RE_TELEFONE, " ")
    .replace(/[;|,•·\-–—:]+/g, " ")
    .replace(/\b(whatsapp|whats|zap|celular|telefone|fone|contato|tel)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

// Extrai TODOS os telefones do texto (vários por linha), com nome do entorno.
export function extrairContatos(textoBruto) {
  // OCR costuma espaçar dígitos ("9 8 8 6 1") e quebrar nome/telefone em linhas.
  let texto = corrigirOCR(textoBruto)
    .replace(/(?<=\d) (?=\d\b)/g, "")
    .replace(/\b(\d) (\d{3,4})[\s.\-](\d{4})\b/g, "$1$2-$3");
  const achados = [];
  const vistos = new Set();
  let nomeAnterior = "";
  for (const linhaBruta of texto.split(/\n+/)) {
    const linha = linhaBruta.trim();
    if (!linha) continue;
    const matches = [...linha.matchAll(RE_TELEFONE)];
    for (const m of matches) {
      const tel = normalizarTelefone(m[0]);
      if (!tel || vistos.has(tel.e164)) continue;
      vistos.add(tel.e164);
      let nome = limparNome(linha.slice(0, m.index)) || limparNome(linha.slice(m.index + m[0].length)) || nomeAnterior;
      if (!nome || nome.length < 2 || /^\d+$/.test(nome)) nome = `Lead ${tel.e164.slice(-4)}`;
      achados.push({ nome, telefone: tel.e164, tipo: tel.tipo, ddd: tel.ddd });
    }
    // Linha só com nome guarda para o telefone da linha seguinte.
    if (!matches.length) {
      const candidato = limparNome(linha);
      if (candidato && /[A-Za-zÀ-ÿ]{2,}/.test(candidato) && candidato.length <= 60) nomeAnterior = candidato;
    } else nomeAnterior = "";
  }
  return achados;
}

export function parseCSV(texto) {
  const linhas = String(texto || "").split(/\r?\n/).filter((l) => l.trim());
  if (!linhas.length) return [];
  const sep = (linhas[0].match(/;/g) || []).length >= (linhas[0].match(/,/g) || []).length ? ";" : ",";
  const cab = linhas[0].split(sep).map((c) => c.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
  const idx = (nomes) => cab.findIndex((c) => nomes.some((n) => c.includes(n)));
  const iNome = idx(["nome", "name", "cliente"]);
  const iTel = idx(["telefone", "whatsapp", "celular", "phone", "fone"]);
  const iEmail = idx(["email", "e-mail"]);
  const iImovel = idx(["imovel", "empreendimento", "interesse"]);
  const iOrigem = idx(["origem", "fonte", "canal"]);
  const temCab = iTel >= 0;
  const saida = [];
  for (const linha of linhas.slice(temCab ? 1 : 0)) {
    const cols = linha.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
    const telBruto = temCab ? cols[iTel] : linha;
    const tel = normalizarTelefone(telBruto) || extrairContatos(linha)[0];
    if (!tel) continue;
    const telefone = tel.e164 || tel.telefone;
    saida.push({
      nome: (temCab && iNome >= 0 && cols[iNome]) || `Lead ${telefone.slice(-4)}`,
      telefone,
      email: temCab && iEmail >= 0 ? cols[iEmail] || "" : "",
      imovel: temCab && iImovel >= 0 ? cols[iImovel] || "" : "",
      origem: temCab && iOrigem >= 0 ? cols[iOrigem] || "CSV" : "CSV",
    });
  }
  const vistos = new Set();
  return saida.filter((c) => !vistos.has(c.telefone) && vistos.add(c.telefone));
}

// Score transparente 0-100: recência, etapa, dados completos, próximo passo.
export function pontuarLead(lead, agora = Date.now()) {
  let s = 0;
  const etapaPeso = { novo: 10, contato: 25, qualificado: 55, visita: 75, proposta: 90, ganho: 100, perdido: 0 };
  s += etapaPeso[lead.etapa] ?? 10;
  if (lead.imovel) s += 8;
  if (lead.email) s += 4;
  if (lead.valor) s += 6;
  if (lead.proximoPasso) s += 6;
  const dias = (agora - new Date(lead.criadoEm || agora).getTime()) / 864e5;
  if (dias <= 1) s += 10; else if (dias <= 3) s += 6; else if (dias > 14 && !["ganho", "perdido"].includes(lead.etapa)) s -= 15;
  if (lead.optOut) s = 0;
  return Math.max(0, Math.min(100, Math.round(s)));
}

export function temperatura(score) {
  return score >= 70 ? "quente" : score >= 40 ? "morno" : "frio";
}

export const TEMPLATES_PADRAO = [
  { id: "primeiro-contato", titulo: "Primeiro contato", etapa: "novo",
    texto: "Olá, {nome}. Sou {corretor}, corretor de imóveis{creci}. Vi seu interesse em {imovel} e posso lhe passar as informações completas: valores, condições e disponibilidade. Prefere que eu envie por aqui mesmo?" },
  { id: "qualificacao", titulo: "Qualificação (3 perguntas)", etapa: "contato",
    texto: "Olá, {nome}. Para lhe indicar as melhores opções de {imovel}, posso perguntar: 1) é para morar ou investir? 2) qual faixa de valor pretende? 3) em quanto tempo pretende decidir? Com isso consigo lhe mostrar só o que faz sentido para você." },
  { id: "visita", titulo: "Convite para visita", etapa: "qualificado",
    texto: "Olá, {nome}. Consigo lhe mostrar {imovel} pessoalmente e tirar todas as dúvidas no local. Qual dia e horário ficam melhores para você?" },
  { id: "followup", titulo: "Follow-up gentil", etapa: "contato",
    texto: "Olá, {nome}. Passando para saber se ainda tem interesse em {imovel}. Se quiser, envio as condições atualizadas e as opções disponíveis, sem compromisso." },
  { id: "proposta", titulo: "Proposta / condições", etapa: "proposta",
    texto: "Olá, {nome}. Preparei as condições de {imovel} para você avaliar com calma. Posso lhe enviar o resumo completo por aqui e, se fizer sentido, agendamos para fechar os detalhes?" },
  { id: "pos-visita", titulo: "Pós-visita", etapa: "visita",
    texto: "Olá, {nome}. Obrigado pela visita a {imovel}. Ficou alguma dúvida sobre valores, condições ou disponibilidade? Posso lhe enviar o resumo e os próximos passos." },
];

export function aplicarTemplate(texto, lead = {}, perfil = {}) {
  const primeiro = String(lead.nome || "").split(/\s+/)[0] || "";
  return String(texto || "")
    .replaceAll("{nome}", primeiro)
    .replaceAll("{nome_completo}", lead.nome || "")
    .replaceAll("{imovel}", lead.imovel || "o imóvel")
    .replaceAll("{corretor}", perfil.nome || "seu corretor")
    .replaceAll("{creci}", perfil.creci ? ` (CRECI ${perfil.creci})` : "")
    .replaceAll("{imobiliaria}", perfil.empresa || "")
    .replace(/\s+([,.!?])/g, "$1")
    .trim();
}

export function linkWhatsApp(telefone, mensagem) {
  const base = `https://wa.me/${String(telefone).replace(/\D/g, "")}`;
  return mensagem ? `${base}?text=${encodeURIComponent(mensagem)}` : base;
}

export function paraCSV(leads) {
  const esc = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const cab = ["nome", "telefone", "email", "imovel", "origem", "etapa", "score", "valor", "proximo_passo", "criado_em"];
  const linhas = leads.map((l) => [l.nome, formatarTelefone(l.telefone), l.email, l.imovel, l.origem, l.etapa, l.score, l.valor, l.proximoPasso, l.criadoEm].map(esc).join(";"));
  return "\uFEFF" + [cab.join(";"), ...linhas].join("\n");
}

export function paraVCF(leads) {
  return leads.map((l) => [
    "BEGIN:VCARD", "VERSION:3.0", `FN:${l.nome}`,
    `TEL;TYPE=CELL:+${l.telefone}`,
    l.email ? `EMAIL:${l.email}` : "",
    l.imovel ? `NOTE:Interesse: ${l.imovel}` : "",
    "END:VCARD",
  ].filter(Boolean).join("\n")).join("\n");
}
