import test from "node:test";
import assert from "node:assert/strict";
import { extrairContatos, normalizarTelefone, parseCSV, pontuarLead, aplicarTemplate, linkWhatsApp } from "../core.js";

test("extrai vários telefones por linha com nomes", () => {
  const r = extrairContatos("João Silva (83) 98861-9786; Maria 21 99256-1041\nPedro Costa +55 83 98646-4235");
  assert.equal(r.length, 3);
  assert.equal(r[0].telefone, "5583988619786");
  assert.match(r[0].nome, /João/);
});

test("corrige OCR e rejeita inválidos", () => {
  const r = extrairContatos("Ana (83) 9886I-9786\nLixo 1234\nFixo (83) 3222-1234");
  assert.equal(r.length, 2);
  assert.equal(r[1].tipo, "fixo");
});

test("celular antigo ganha o 9; DDD inválido cai", () => {
  assert.equal(normalizarTelefone("83 8861-9786").e164, "5583988619786");
  assert.equal(normalizarTelefone("20 98861-9786"), null);
});

test("CSV com cabeçalho e ponto e vírgula", () => {
  const r = parseCSV("nome;telefone;imovel\nAna;83988619786;Pipa Golf");
  assert.equal(r[0].imovel, "Pipa Golf");
  assert.equal(r[0].telefone, "5583988619786");
});

test("score, template e link", () => {
  const lead = { nome: "Ana Souza", imovel: "Pipa Golf", etapa: "visita", criadoEm: new Date().toISOString(), proximoPasso: "Ligar" };
  assert.ok(pontuarLead(lead) >= 70);
  assert.match(aplicarTemplate("Olá {nome}, {imovel}?", lead, {}), /Ana, Pipa Golf/);
  assert.match(linkWhatsApp("5583988619786", "oi você"), /text=oi%20voc%C3%AA/);
});

test("OCR quebrado: nome em linha separada e dígitos espaçados", () => {
  const texto = [
    "João Silva", "(83) 98861-9786",
    "Maria Santos 21 99256-1041",
    "Pedro Costa", "83 9 8646 4235",
    "Ana Lima (83) 9 9912-3456",
    "Carlos Souza 83987654321",
    "Beatriz Melo", "+55 83 98123-4567",
  ].join("\n");
  const r = extrairContatos(texto);
  assert.equal(r.length, 6);
  assert.match(r[0].nome, /João/);
  assert.match(r[5].nome, /Beatriz/);
});
