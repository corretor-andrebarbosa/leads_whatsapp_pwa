# Análise do app original e kit comercial — LeadsWA Pro

## O que o repositório tinha (leads_whatsapp_pwa)

Um único `index.html` (~21 KB): OCR de foto (Tesseract v4 via CDN) ou texto
colado → lista de contatos com link `wa.me` → exporta VCF/HTML. Boa ideia,
execução de protótipo.

### Problemas encontrados

1. **Parser frágil:** um telefone por linha; cortava os últimos 11 dígitos de
   qualquer sequência; adicionava "9" a fixo de 10 dígitos; aceitava DDD
   inexistente; nome era o resto da linha sem limpeza; sem correção de OCR
   (O/0, I/1 quebravam números lidos de foto).
2. **Sem memória:** fechou a aba, perdeu os leads. Sem CRM, etapa, histórico,
   próximo passo ou follow-up — ou seja, não resolvia o problema real do
   corretor (lead esfriando), só formatava telefone.
3. **Sem mensagem:** abria conversa vazia. O corretor continuava digitando
   tudo do zero, que é onde o tempo se perde.
4. **Sem marca:** visual genérico verde-WhatsApp, nenhum white-label, nada
   que uma imobiliária pudesse adotar como seu.
5. **Sem LGPD:** nenhum registro de consentimento, opt-out, exportação ou
   exclusão a pedido do titular.
6. **PWA incompleto:** sem atalhos, sem share target, cache que não cobria
   atualização de arquivos novos, Tesseract v4 antigo.
7. **Zero comercial:** sem planos, posicionamento, diferenciais ou caminho
   de venda.

## O que virou (v2 comercial)

CRM local-first completo no mesmo espírito leve (sem servidor, sem custo):
captura OCR/texto/CSV/compartilhamento, parser brasileiro testado, funil com
score e fila de abordagem, mensagens por etapa com variáveis, imóveis com
respostas rápidas, white-label, exportações, backup, LGPD e planos na tela.
Detalhes no README.

## Posicionamento (pesquisa de mercado, dez/2026)

CRM imobiliário completo custa R$ 57–2.290/mês (Praedium, Tecimob, Kenlo,
Jetimob, Imobzi); WhatsApp com IA/API oficial, R$ 97–2.997/mês + mensagens
Meta. Não competir aí. O diferencial é velocidade + segurança:

> "Do print ao lead organizado e à mensagem pronta em segundos — sem trocar
> de CRM, sem conectar seu número, sem robô, sem risco de banimento e com os
> dados no seu aparelho."

Riscos que o desenho evita: conectar número por QR/extensão viola os Termos
do WhatsApp e arrisca banimento; disparo sem opt-in fere a LGPD. Aqui quem
envia é o corretor, revisando cada mensagem.

## Pitch de 30 segundos

"Você recebe lista de leads em print, planilha e conversa solta, e perde
venda por demorar e por esquecer follow-up. O LeadsWA Pro lê a foto ou a
lista, organiza cada lead no funil com score, e deixa a mensagem certa
pronta no seu WhatsApp — você só revisa e envia. Sem robô, sem conectar seu
número, sem mensalidade de CRM completo, e os dados ficam no seu celular."

## Preço e oferta

- Essencial grátis até 30 leads (isca e prova de valor).
- Pro R$ 24,90/mês ou R$ 249/ano; **vitalício fundador R$ 397** para os
  primeiros — local-first não tem custo de servidor, margem é quase total.
- Imobiliária white-label: setup R$ 997–2.997 (marca, imóveis e mensagens da
  equipe carregados) + R$ 99–199/mês de suporte e conteúdo.
- Mensalidade de equipe só quando houver sincronização/papéis — não prometer
  antes de existir.

## Próximos passos comerciais (ordem)

1. Publicar em HTTPS (Cloudflare Pages) e instalar no próprio celular;
   usar com leads reais por uma semana e colher depoimento.
2. Página de vendas simples com vídeo de 60s (print → lead → mensagem).
3. Oferecer nos grupos de corretores com a oferta fundador, sem spam:
   demonstração ao vivo e teste grátis.
4. Cobrança: Pix/boleto manual no início; automatizar só com tração.
5. Evolução paga: sincronização entre aparelhos, multiatendente e API
   oficial como módulo — quando clientes pedirem e pagarem.
