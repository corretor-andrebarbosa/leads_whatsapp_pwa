import { ETAPAS, TEMPLATES_PADRAO, extrairContatos, parseCSV, normalizarTelefone, formatarTelefone, pontuarLead, temperatura, aplicarTemplate, linkWhatsApp, paraCSV, paraVCF } from "./core.js";

const CHAVE = "leadswa-pro-v2";
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

let estado = carregar();
function carregar() {
  try {
    const e = JSON.parse(localStorage.getItem(CHAVE));
    if (e && Array.isArray(e.leads)) return e;
  } catch {}
  return { perfil: { nome: "", empresa: "", creci: "", cor: "#075e54", logo: "" }, leads: [], imoveis: [], templates: structuredClone(TEMPLATES_PADRAO) };
}
function salvar() { localStorage.setItem(CHAVE, JSON.stringify(estado)); }
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 3200); }
function baixar(nome, conteudo, tipo = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- marca ----------
function aplicarMarca() {
  const p = estado.perfil;
  document.documentElement.style.setProperty("--cor", p.cor || "#075e54");
  $("#titulo-app").textContent = p.empresa || "LeadsWA Pro";
  $("#subtitulo-app").textContent = p.nome ? `${p.nome}${p.creci ? " · CRECI " + p.creci : ""}` : "Do print ao lead organizado, em segundos";
  $("#rodape-marca").textContent = p.empresa || p.nome || "";
  const logo = $("#logo");
  if (p.logo) { logo.src = p.logo; logo.hidden = false; } else logo.hidden = true;
  const f = $("#form-perfil");
  f.nome.value = p.nome || ""; f.empresa.value = p.empresa || ""; f.creci.value = p.creci || ""; f.cor.value = p.cor || "#075e54";
}

// ---------- leads ----------
function novoLead(dados) {
  return { id: uid(), nome: dados.nome, telefone: dados.telefone, email: dados.email || "",
    imovel: dados.imovel || "", origem: dados.origem || "Manual", etapa: "novo",
    valor: dados.valor || "", proximoPasso: "", dataPasso: "", notas: "",
    consentimento: !!dados.consentimento, optOut: false,
    criadoEm: new Date().toISOString(), atualizadoEm: new Date().toISOString(), historico: [] };
}
function adicionarLeads(lista, contexto = {}) {
  const existentes = new Set(estado.leads.map((l) => l.telefone));
  let novos = 0, duplicados = 0;
  for (const c of lista) {
    if (existentes.has(c.telefone)) { duplicados++; continue; }
    estado.leads.unshift(novoLead({ ...c, imovel: c.imovel || contexto.imovel || "", origem: c.origem || contexto.origem, consentimento: contexto.consentimento }));
    existentes.add(c.telefone); novos++;
  }
  salvar(); render();
  return { novos, duplicados };
}
function leadComScore(l) { return { ...l, score: pontuarLead(l) }; }

function render() {
  aplicarMarca();
  const leads = estado.leads.map(leadComScore);
  const ativos = leads.filter((l) => !["ganho", "perdido"].includes(l.etapa));
  const quentes = ativos.filter((l) => l.score >= 70).length;
  const novos = leads.filter((l) => l.etapa === "novo").length;
  const ganhos = leads.filter((l) => l.etapa === "ganho").length;
  const conversao = leads.length ? Math.round((ganhos / leads.length) * 100) : 0;
  const vencidos = ativos.filter((l) => l.dataPasso && l.dataPasso < new Date().toISOString().slice(0, 10)).length;
  $("#kpis").innerHTML = [
    [leads.length, "leads no total"], [novos, "novos aguardando contato"], [quentes, "quentes (score 70+)"],
    [vencidos, "próximos passos vencidos"], [conversao + "%", "conversão em ganhos"],
  ].map(([v, r]) => `<div class="kpi"><strong>${v}</strong><span>${r}</span></div>`).join("");
  const badge = $("#badge-novos"); badge.hidden = !novos; badge.textContent = novos;

  const fila = ativos.filter((l) => !l.optOut).sort((a, b) => b.score - a.score).slice(0, 8);
  $("#fila").innerHTML = fila.length ? fila.map((l) => cartaoLead(l, true)).join("") : `<p class="nota">Nenhum lead ativo. Capture os primeiros na aba Capturar.</p>`;

  const max = Math.max(1, ...ETAPAS.map((e) => leads.filter((l) => l.etapa === e.id).length));
  $("#funil").innerHTML = ETAPAS.map((e) => {
    const n = leads.filter((l) => l.etapa === e.id).length;
    return `<div class="funil-linha"><span>${e.rotulo}</span><div class="barra"><i style="width:${(n / max) * 100}%"></i></div><strong>${n}</strong></div>`;
  }).join("");

  renderLeads(leads); renderImoveis(); renderTemplates();
  const sel = $("#captura-imovel");
  sel.innerHTML = `<option value="">Imóvel de interesse (opcional)</option>` + estado.imoveis.map((i) => `<option>${esc(i.nome)}</option>`).join("");
}

function cartaoLead(l, compacto = false) {
  const temp = temperatura(l.score);
  const tpl = estado.templates.find((t) => t.etapa === l.etapa) || estado.templates[0];
  const msg = tpl ? aplicarTemplate(tpl.texto, l, estado.perfil) : "";
  return `<article class="lead" data-id="${l.id}">
    <div class="lead-topo"><div><h3>${esc(l.nome)}${l.optOut ? " · não abordar" : ""}</h3>
    <div class="meta">${formatarTelefone(l.telefone)}${l.imovel ? " · " + esc(l.imovel) : ""} · origem: ${esc(l.origem)}${l.proximoPasso ? "<br>Próximo passo: " + esc(l.proximoPasso) + (l.dataPasso ? " (" + l.dataPasso.split("-").reverse().join("/") + ")" : "") : ""}</div></div>
    <span class="score ${temp}">${l.score} · ${temp}</span></div>
    <div class="acoes">
      ${l.optOut ? "" : `<a class="btn whats" target="_blank" rel="noopener" href="${linkWhatsApp(l.telefone, msg)}">💬 WhatsApp com mensagem</a>`}
      <select data-acao="etapa" aria-label="Etapa">${ETAPAS.map((e) => `<option value="${e.id}" ${e.id === l.etapa ? "selected" : ""}>${e.rotulo}</option>`).join("")}</select>
      ${compacto ? "" : `<button class="btn" data-acao="editar">Editar</button>`}
    </div></article>`;
}

function renderLeads(leads = estado.leads.map(leadComScore)) {
  const q = ($("#busca").value || "").toLowerCase();
  const etapa = $("#filtro-etapa").value;
  const lista = leads
    .filter((l) => !etapa || l.etapa === etapa)
    .filter((l) => !q || `${l.nome} ${l.telefone} ${l.imovel}`.toLowerCase().includes(q))
    .sort((a, b) => b.score - a.score);
  $("#lista-leads").innerHTML = lista.length ? lista.map((l) => cartaoLead(l)).join("") : `<div class="cartao"><p class="nota">Nenhum lead encontrado.</p></div>`;
}

function renderImoveis() {
  $("#lista-imoveis").innerHTML = estado.imoveis.length ? estado.imoveis.map((i) => `
    <article class="lead" data-imovel="${i.id}"><div class="lead-topo"><div><h3>${esc(i.nome)}</h3>
    <div class="meta">${esc(i.cidade || "")}${i.preco ? " · a partir de " + esc(i.preco) : ""}${i.resumo ? "<br>" + esc(i.resumo) : ""}</div></div></div>
    <div class="acoes">
      <button class="btn" data-acao="copiar-imovel">Copiar texto p/ cliente</button>
      ${i.link ? `<a class="btn" target="_blank" rel="noopener" href="${esc(i.link)}">Abrir página</a>` : ""}
      <button class="btn perigo" data-acao="excluir-imovel">Excluir</button>
    </div></article>`).join("") : `<div class="cartao"><p class="nota">Nenhum imóvel cadastrado ainda.</p></div>`;
}

function renderTemplates() {
  $("#lista-templates").innerHTML = estado.templates.map((t, i) => `
    <div class="lead"><div class="lead-topo"><h3>${esc(t.titulo)}</h3><span class="meta">etapa: ${esc((ETAPAS.find((e) => e.id === t.etapa) || {}).rotulo || t.etapa)}</span></div>
    <textarea data-template="${i}" rows="4">${esc(t.texto)}</textarea>
    <div class="acoes"><button class="btn" data-acao="salvar-template" data-i="${i}">Salvar</button>
    <button class="btn perigo" data-acao="excluir-template" data-i="${i}">Excluir</button></div></div>`).join("");
}

// ---------- eventos ----------
document.querySelectorAll(".abas button").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll(".abas button").forEach((x) => x.classList.toggle("ativa", x === b));
  document.querySelectorAll(".aba").forEach((s) => s.classList.toggle("ativa", s.id === "aba-" + b.dataset.aba));
}));
$("#filtro-etapa").innerHTML = `<option value="">Todas as etapas</option>` + ETAPAS.map((e) => `<option value="${e.id}">${e.rotulo}</option>`).join("");
$("#busca").addEventListener("input", () => renderLeads());
$("#filtro-etapa").addEventListener("change", () => renderLeads());

document.body.addEventListener("change", (e) => {
  if (e.target.dataset.acao === "etapa") {
    const id = e.target.closest("[data-id]").dataset.id;
    const lead = estado.leads.find((l) => l.id === id);
    lead.etapa = e.target.value; lead.atualizadoEm = new Date().toISOString();
    lead.historico.push({ em: lead.atualizadoEm, evento: "Etapa: " + e.target.value });
    salvar(); render(); toast("Etapa atualizada.");
  }
});
document.body.addEventListener("click", async (e) => {
  const acao = e.target.dataset.acao;
  if (!acao) return;
  if (acao === "editar") abrirLead(e.target.closest("[data-id]").dataset.id);
  if (acao === "excluir-imovel") { estado.imoveis = estado.imoveis.filter((i) => i.id !== e.target.closest("[data-imovel]").dataset.imovel); salvar(); render(); }
  if (acao === "copiar-imovel") {
    const i = estado.imoveis.find((x) => x.id === e.target.closest("[data-imovel]").dataset.imovel);
    const texto = `Olá. Seguem as informações de ${i.nome}${i.cidade ? " (" + i.cidade + ")" : ""}${i.preco ? ", a partir de " + i.preco : ""}. ${i.resumo || ""}${i.link ? "\n" + i.link : ""}\n${estado.perfil.nome || ""}${estado.perfil.creci ? " — CRECI " + estado.perfil.creci : ""}`.trim();
    await navigator.clipboard.writeText(texto); toast("Texto copiado.");
  }
  if (acao === "salvar-template") { estado.templates[+e.target.dataset.i].texto = document.querySelector(`[data-template="${e.target.dataset.i}"]`).value; salvar(); render(); toast("Mensagem salva."); }
  if (acao === "excluir-template") { estado.templates.splice(+e.target.dataset.i, 1); salvar(); render(); }
});

// captura
$("#btn-processar").addEventListener("click", () => {
  const lista = extrairContatos($("#texto-captura").value);
  if (!lista.length) return toast("Nenhum telefone válido encontrado.");
  const r = adicionarLeads(lista, { imovel: $("#captura-imovel").value, origem: $("#captura-origem").value, consentimento: $("#captura-consentimento").checked });
  $("#status-captura").textContent = `${r.novos} lead(s) adicionado(s), ${r.duplicados} duplicado(s) ignorado(s).`;
  toast("Leads capturados.");
});
$("#btn-exemplo").addEventListener("click", () => {
  $("#texto-captura").value = "João Silva (83) 98861-9786\nMaria Santos 21 99256-1041\nPedro Costa +55 83 98646-4235";
});
$("#input-csv").addEventListener("change", async (e) => {
  const f = e.target.files[0]; if (!f) return;
  const r = adicionarLeads(parseCSV(await f.text()), { origem: "CSV", consentimento: $("#captura-consentimento").checked });
  $("#status-captura").textContent = `CSV: ${r.novos} novo(s), ${r.duplicados} duplicado(s).`;
});
// Pré-processa a foto para o OCR: amplia, tons de cinza, contraste e
// binarização. Gera variantes (normal e invertida p/ fundo escuro).
async function variantesImagem(file) {
  const bmp = await createImageBitmap(file);
  const escala = Math.min(2.5, Math.max(1, 2000 / bmp.width));
  const w = Math.round(bmp.width * escala), h = Math.round(bmp.height * escala);
  const desenhar = (modo) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(bmp, 0, 0, w, h);
    if (modo === "original") return c;
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    let soma = 0; const cinzas = new Uint8ClampedArray(w * h);
    for (let i = 0, j = 0; i < d.length; i += 4, j++) { cinzas[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; soma += cinzas[j]; }
    const media = soma / cinzas.length;
    for (let i = 0, j = 0; i < d.length; i += 4, j++) {
      let v = cinzas[j];
      if (modo === "contraste") v = Math.max(0, Math.min(255, (v - media) * 1.6 + 128));
      if (modo === "binario") v = v > media * 0.92 ? 255 : 0;
      if (modo === "invertido") v = 255 - v;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  };
  return ["contraste", "binario", "original", "invertido"].map(desenhar);
}

async function ocr(file) {
  if (!file) return;
  const status = $("#status-captura");
  status.textContent = "Preparando a imagem...";
  try {
    if (!window.Tesseract) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js"; s.onload = res; s.onerror = rej; document.head.append(s); });
    const worker = await Tesseract.createWorker("por", 1, {
      logger: (m) => { if (m.status === "recognizing text") status.textContent = `Lendo imagem (passagem ${passagem} de ${totalPassagens})... ${Math.round(m.progress * 100)}%`; },
    });
    const variantes = await variantesImagem(file);
    // Passagens complementares: cada variante/modo pega contatos que os outros perdem.
    const planos = [
      { img: variantes[0], psm: "6" },  // contraste, bloco uniforme
      { img: variantes[1], psm: "6" },  // binarizado
      { img: variantes[2], psm: "4" },  // original, colunas
      { img: variantes[0], psm: "11" }, // texto esparso (listas soltas)
      { img: variantes[3], psm: "6" },  // invertido (fundo escuro)
    ];
    const totalPassagens = planos.length;
    let passagem = 0;
    const textos = [];
    const encontrados = new Map();
    for (const plano of planos) {
      passagem++;
      await worker.setParameters({ tessedit_pageseg_mode: plano.psm, preserve_interword_spaces: "1" });
      const { data } = await worker.recognize(plano.img);
      if (data.text?.trim()) textos.push(data.text.trim());
      for (const c of extrairContatos(data.text || "")) {
        const atual = encontrados.get(c.telefone);
        // Prefere o nome mais completo entre as passagens.
        if (!atual || c.nome.length > atual.nome.length) encontrados.set(c.telefone, c);
      }
      status.textContent = `Passagem ${passagem} de ${totalPassagens}: ${encontrados.size} lead(s) até aqui...`;
      if (passagem >= 2 && encontrados.size >= 20) break; // lista grande já resolvida
    }
    await worker.terminate();
    const lista = [...encontrados.values()];
    // Mostra os contatos mesclados em formato limpo para conferência.
    $("#texto-captura").value = lista.length
      ? lista.map((c) => `${c.nome} ${formatarTelefone(c.telefone)}`).join("\n")
      : textos[0] || "";
    $("#captura-origem").value = "Foto/OCR";
    status.textContent = lista.length
      ? `${lista.length} lead(s) lido(s) da foto em ${passagem} passagens. Confira os nomes e toque em Processar.`
      : "Não consegui ler telefones dessa foto. Tente mais perto, com boa luz e sem inclinação.";
  } catch (e) {
    console.error(e);
    status.textContent = "Não consegui ler a imagem. Tente foto mais nítida ou cole o texto.";
  }
}
$("#input-camera").addEventListener("change", (e) => ocr(e.target.files[0]));
$("#input-galeria").addEventListener("change", (e) => ocr(e.target.files[0]));

// lead dialog
let editando = null;
function abrirLead(id = null) {
  editando = id;
  const f = $("#form-lead"); f.reset();
  $("#dialog-titulo").textContent = id ? "Editar lead" : "Novo lead";
  if (id) { const l = estado.leads.find((x) => x.id === id); for (const k of ["nome","email","imovel","valor","proximoPasso","dataPasso","notas"]) f[k].value = l[k] || ""; f.telefone.value = formatarTelefone(l.telefone); f.optOut.checked = !!l.optOut; }
  $("#dialog-lead").showModal();
}
$("#btn-novo-lead").addEventListener("click", () => abrirLead());
$("#form-lead").addEventListener("submit", (e) => {
  const acao = e.submitter?.value;
  if (acao === "cancelar") return;
  const f = e.target;
  if (acao === "excluir") { if (editando) estado.leads = estado.leads.filter((l) => l.id !== editando); salvar(); render(); return; }
  const tel = normalizarTelefone(f.telefone.value);
  if (!tel) { e.preventDefault(); return toast("Telefone inválido. Confira DDD e número."); }
  const dados = { nome: f.nome.value.trim(), telefone: tel.e164, email: f.email.value, imovel: f.imovel.value, valor: f.valor.value, proximoPasso: f.proximoPasso.value, dataPasso: f.dataPasso.value, notas: f.notas.value, optOut: f.optOut.checked };
  if (editando) Object.assign(estado.leads.find((l) => l.id === editando), dados, { atualizadoEm: new Date().toISOString() });
  else { const r = adicionarLeads([dados], { origem: "Manual" }); if (!r.novos) toast("Esse telefone já está nos leads."); return; }
  salvar(); render();
});

// imóveis / perfil / templates
$("#form-imovel").addEventListener("submit", (e) => {
  e.preventDefault(); const f = e.target;
  estado.imoveis.unshift({ id: uid(), nome: f.nome.value.trim(), cidade: f.cidade.value, preco: f.preco.value, link: f.link.value, resumo: f.resumo.value });
  f.reset(); salvar(); render(); toast("Imóvel adicionado.");
});
$("#form-perfil").addEventListener("submit", (e) => {
  e.preventDefault(); const f = e.target;
  Object.assign(estado.perfil, { nome: f.nome.value, empresa: f.empresa.value, creci: f.creci.value, cor: f.cor.value });
  salvar(); render(); toast("Marca salva.");
});
$("#input-logo").addEventListener("change", (e) => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader(); r.onload = () => { estado.perfil.logo = r.result; salvar(); render(); }; r.readAsDataURL(f);
});
$("#btn-novo-template").addEventListener("click", () => { estado.templates.push({ id: uid(), titulo: "Nova mensagem", etapa: "contato", texto: "Olá, {nome}. Sobre {imovel}: " }); salvar(); render(); });
$("#btn-respostas-rapidas").addEventListener("click", () => {
  const linhas = ["# Respostas rápidas do WhatsApp Business", "Cadastre em Ferramentas comerciais > Respostas rápidas. Na conversa, digite /atalho.", ""];
  for (const i of estado.imoveis) {
    const atalho = i.nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    linhas.push(`## /${atalho} — ${i.nome}`, `Olá. Seguem as informações de ${i.nome}${i.preco ? ", a partir de " + i.preco : ""}. ${i.resumo || ""}${i.link ? "\n" + i.link : ""}`, "");
  }
  for (const t of estado.templates) linhas.push(`## /${t.id} — ${t.titulo}`, aplicarTemplate(t.texto, { nome: "{nome}", imovel: "{imovel}" }, estado.perfil), "");
  baixar("respostas-rapidas-whatsapp.md", linhas.join("\n"));
});

// export / backup / apagar
$("#btn-export-csv").addEventListener("click", () => baixar("leads.csv", paraCSV(estado.leads.map(leadComScore)), "text/csv"));
$("#btn-export-vcf").addEventListener("click", () => baixar("leads.vcf", paraVCF(estado.leads), "text/vcard"));
$("#btn-backup").addEventListener("click", () => baixar("leadswa-backup.json", JSON.stringify(estado, null, 2), "application/json"));
$("#input-restaurar").addEventListener("change", async (e) => {
  try { const e2 = JSON.parse(await e.target.files[0].text()); if (!Array.isArray(e2.leads)) throw 0; estado = e2; salvar(); render(); toast("Backup restaurado."); }
  catch { toast("Arquivo de backup inválido."); }
});
$("#btn-apagar-tudo").addEventListener("click", () => {
  if (!confirm("Apagar TODOS os leads, imóveis e ajustes deste aparelho?")) return;
  localStorage.removeItem(CHAVE); estado = carregar(); salvar(); render(); toast("Dados apagados.");
});

// PWA
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
let promptInstalar = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); promptInstalar = e; $("#btn-instalar").hidden = false; });
$("#btn-instalar").addEventListener("click", async () => { promptInstalar?.prompt(); $("#btn-instalar").hidden = true; });

// compartilhamento recebido (?text=) e atalhos do manifest (?aba=)
const params = new URLSearchParams(location.search);
if (params.get("text")) { $("#texto-captura").value = params.get("text"); document.querySelector('[data-aba="capturar"]').click(); }
if (params.get("aba")) document.querySelector(`[data-aba="${params.get("aba")}"]`)?.click();

render();
