# LeadsWA Pro — CRM WhatsApp para corretores e imobiliárias

**Do print ao lead organizado e à mensagem pronta no WhatsApp, em segundos —
sem trocar de CRM, sem conectar seu número, sem robô, sem risco de
banimento e com os dados no seu aparelho.**

PWA local-first: instala como app, funciona offline, nenhum dado de lead sai
do aparelho. Feito para o corretor autônomo e a equipe pequena que vivem no
WhatsApp e perdem lead por demora no primeiro contato e por bagunça na lista.

## O que faz

- **Captura em segundos:** foto/print com OCR no aparelho, texto colado,
  planilha CSV, cadastro manual e compartilhamento direto para o app.
  Parser brasileiro robusto: vários telefones por linha, correção de OCR
  (O→0, I→1), DDD validado, celular antigo ganha o 9, duplicados ignorados.
- **CRM de verdade:** funil Novo → Contato → Qualificado → Visita → Proposta
  → Ganho/Perdido, score transparente 0–100, temperatura, próximo passo com
  data, histórico, busca e filtros.
- **Fila de abordagem:** quem chamar primeiro, ordenado por score, com a
  mensagem da etapa já pronta no WhatsApp. Você revisa e envia — nada é
  disparado automaticamente (protege seu número e respeita o cliente).
- **Mensagens que vendem:** modelos por etapa com variáveis
  {nome}/{imovel}/{corretor}/{creci}, editáveis, e pacote de respostas
  rápidas do WhatsApp Business gerado dos seus imóveis.
- **Imóveis:** cadastro com preço, link e resumo; texto pronto para o cliente.
- **White-label:** nome, imobiliária, CRECI, cor e logomarca do corretor.
- **Dados seus:** exporta CSV/VCF, backup/restauração em JSON, apagar tudo.
  Consentimento e opt-out registrados por lead (LGPD).

## Planos sugeridos

| Plano | Preço | Para quem |
|---|---|---|
| Essencial | Grátis (até 30 leads) | testar e começar |
| Pro | R$ 24,90/mês ou R$ 249/ano | corretor autônomo |
| Fundador | R$ 397 vitalício | primeiros clientes, sem custo de servidor |
| Imobiliária | setup R$ 997–2.997 + suporte | white-label para a equipe |

## Rodar / publicar

Qualquer hospedagem estática HTTPS (Cloudflare Pages, GitHub Pages, Netlify).
Local: `npm run dev` e abrir http://localhost:8788. Testes: `npm test`.

## Limites honestos

Sem multiatendente, roleta de leads, integração com portais ou disparo em
massa — por desenho. Quem precisa disso usa CRM completo/API oficial; o
LeadsWA Pro é o complemento de velocidade e segurança de quem atende pelo
próprio WhatsApp.
