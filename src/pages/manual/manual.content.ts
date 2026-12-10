/**
 * Textos do manual de uso público em `/manual` (SPEC-20261026-1910) — TODOS num arquivo só, para ajustar sem caçar
 * strings em JSX. As páginas (`ManualPage` e `sections/*`) só leem daqui.
 *
 * Os prints ficam em `manualImages.ts` (GERADO por `scratchpad/spec-produto/manual-prints.mjs` a partir de um home game
 * de demonstração com dados fictícios): aqui cada passo só aponta a chave do print. Preços e limites dos planos vêm SÓ
 * do catálogo (`GET public/plans`), como na landing — nenhum valor digitado aqui.
 *
 * Este arquivo é lido direto pelo Node (suíte `ui-manual.mjs`): só `import type`, nada de `import.meta.env`.
 *
 * Regra da marca: a logo completa do cabeçalho já traz o nome e o subtítulo — nenhum texto ao lado dela repete isso.
 */
import type { PlanFeature } from '../../types/plan.types'
import type { ManualImageKey } from './manualImages'

/** Caminho base do manual (o mesmo `ROUTES.MANUAL`). */
export const MANUAL_BASE = '/manual'

/** `/manual` ou `/manual/<módulo>` */
export function manualHref(slug?: string): string {
  return slug ? `${MANUAL_BASE}/${slug}` : MANUAL_BASE
}

/** Domínios curtos do telão (os mesmos da landing — `TV_SHORT_DOMAINS`). */
const TV = 'pktv.com.br'
const TV_ALT = 'pkdg.com.br'

export type ManualIcon = 'conta' | 'dealer' | 'painel' | 'telao' | 'jogador' | 'planos'

export interface ManualStep {
  title: string
  /** Parágrafos curtos */
  text: readonly string[]
  /** Itens em lista (opcional) */
  bullets?: readonly string[]
  /** Observação destacada (opcional) */
  tip?: string
  /** Print da tela (opcional) */
  image?: ManualImageKey
  /** Texto alternativo do print (obrigatório quando há `image`) */
  imageAlt?: string
  /** Recurso de plano pago: o selo "A partir do <plano>" sai do catálogo */
  feature?: PlanFeature
  /** Link para outro módulo do manual (opcional) */
  see?: { slug: string; label: string }
}

export interface ManualSection {
  /** Âncora (id) da seção */
  id: string
  title: string
  steps: readonly ManualStep[]
}

export interface ManualModule {
  slug: string
  title: string
  /** Uma frase para o card do índice */
  summary: string
  /** Abertura do módulo */
  intro: string
  icon: ManualIcon
  /** Descrição para buscadores e prévia de link */
  description: string
  /** O módulo inteiro depende de um recurso pago (selo no topo) */
  feature?: PlanFeature
  /** Mostra a tabela comparativa dos planos (catálogo) no fim do módulo */
  showPlans?: boolean
  sections: readonly ManualSection[]
}

export const MANUAL_META = {
  title: 'Manual de uso — Poker da Galera',
  description:
    'Passo a passo com as telas: criar a conta, usar o terminal do dealer, administrar o torneio, ligar o telão na TV e escolher o plano.',
  path: MANUAL_BASE,
} as const

export const MANUAL_INDEX = {
  title: 'Manual de uso',
  text: 'Passo a passo com as telas de verdade, do cadastro ao campeão. Escolha por onde começar:',
  modulesLabel: 'Módulos do manual',
  stepsLabel: (n: number) => (n === 1 ? '1 passo' : `${n} passos`),
  open: 'Abrir',
  helpTitle: 'Ficou alguma dúvida?',
  helpText: 'Fale com o suporte: a gente responde pelo WhatsApp e pelo e-mail.',
  helpWhatsApp: 'Chamar no WhatsApp',
  helpMessage: 'Olá! Li o manual e fiquei com uma dúvida sobre o sistema.',
  helpEmail: 'Mandar e-mail',
} as const

export const MANUAL_PAGE = {
  backToIndex: 'Manual',
  backToIndexLabel: 'Voltar ao índice do manual',
  summaryLabel: 'Nesta página',
  planPrefix: 'A partir do',
  stepLabel: (n: number) => `Passo ${n}`,
  zoomLabel: (alt: string) => `${alt} (abre o print em tamanho maior)`,
  otherModulesLabel: 'Outros módulos do manual',
  previous: 'Anterior',
  next: 'Próximo',
  notFoundTitle: 'Não achamos essa parte do manual',
  notFoundText: 'O endereço pode ter mudado. Escolha um dos módulos abaixo.',
  plansTitle: 'Compare os planos',
  plansText: 'Preços e limites atualizados. O Mesa é grátis e não pede cartão.',
  plansFreeCta: 'Criar conta grátis',
  plansPaidCta: 'Falar com o suporte',
  plansMessage: (plan: string) => `Olá! Li o manual e quero saber mais sobre o plano ${plan}.`,
  plansEmailSubject: (plan: string) => `Plano ${plan}`,
  /** Crédito das fotos dos jogadores de demonstração (decisão do usuário, 2026-10-26) */
  photoCredit: 'Fotos: Pexels/Unsplash',
  demoNote: 'Os prints são de um clube de demonstração, com nomes e valores fictícios.',
} as const

export const MANUAL_MODULES = [
  // ================================================================================= 1. primeiros passos
  // (o endereço continua /manual/criando-seu-home-game: links e sitemap antigos seguem valendo — SPEC-20261029-1724)
  {
    slug: 'criando-seu-home-game',
    title: 'Primeiros passos',
    summary: 'Conta, boas-vindas, o Início, o seu clube, jogadores, estrutura de blinds, torneio e quem ajuda a organizar.',
    intro: 'Do cadastro ao primeiro torneio em uns 10 minutos. Dá para fazer tudo no celular.',
    icon: 'conta',
    description:
      'Como criar a conta (que já vem com o seu clube), cadastrar os jogadores, montar a estrutura de blinds com custos padrão e knockout, criar o torneio e convidar quem ajuda a organizar.',
    sections: [
      {
        id: 'conta',
        title: 'Sua conta',
        steps: [
          {
            title: 'Crie a conta',
            text: [
              'Em pokerdagalera.com.br, toque em Entrar e depois em Criar conta.',
              'Preencha nome completo, e-mail e senha. Apelido e WhatsApp são opcionais. Se preferir, use Continuar com o Google.',
            ],
            tip: 'Os jogadores são cadastrados por você e não precisam de login. Quem quiser ver os próprios torneios cria uma conta com o mesmo e-mail que você cadastrou (módulo Para quem joga).',
            image: 'conta-cadastro',
            imageAlt: 'Tela Criar nova conta no celular, com nome, apelido, e-mail, WhatsApp e senha preenchidos',
          },
          {
            title: 'Confirme o e-mail',
            text: [
              'Mandamos um link para o seu e-mail. Ele vale por 48 horas: se não aparecer, confira o spam ou toque em Reenviar e-mail.',
              'Abra o link, digite a senha que você acabou de criar e pronto: a conta é confirmada e você já entra.',
            ],
            tip: 'Quem entra com o Google já chega com o e-mail confirmado.',
            image: 'conta-confira-email',
            imageAlt: 'Tela Confira seu e-mail, com o endereço para onde o link foi enviado e o botão Reenviar e-mail',
          },
          {
            title: 'Entre nas próximas vezes',
            text: [
              'Toque em Entrar e use o e-mail e a senha (ou o Google).',
              'No seu celular, marque Lembrar e-mail e senha para não digitar de novo. Esqueceu a senha? Toque em Esqueci minha senha e siga o link que chega por e-mail.',
            ],
            image: 'conta-entrar',
            imageAlt: 'Tela de login no celular com e-mail, senha, Lembrar e-mail e senha e Esqueci minha senha',
          },
          {
            title: 'Entrar com biometria',
            text: [
              'Em Meu perfil → Segurança, toque em Ativar biometria neste aparelho e confirme com a digital, o rosto ou o PIN do celular (se você entrou há mais de 10 minutos, o site pede a sua senha antes). O aparelho entra na lista com nome, data e último uso — dá para renomear e remover.',
              'Nas próximas vezes, na tela de login, toque em Entrar com biometria: o aparelho pede a digital ou o rosto e você entra sem digitar a senha. O botão só aparece em navegadores com biometria.',
            ],
            tip: 'A senha continua valendo. Se perder o aparelho, remova-o em Meu perfil → Segurança ou use Esqueci minha senha. A biometria fica só no aparelho: o site guarda apenas uma chave pública.',
            image: 'conta-biometria',
            imageAlt: 'Tela de login no celular com o botão Entrar com biometria em destaque acima do Google e do formulário de e-mail e senha',
          },
          {
            title: 'Complete o perfil',
            text: [
              'No primeiro acesso aparecem as boas-vindas: foto, apelido e WhatsApp. Tudo é opcional.',
              'Toque em Continuar, ou em Fazer depois para deixar para Meu perfil.',
            ],
            image: 'boas-vindas-perfil',
            imageAlt: 'Boas-vindas, passo Seus dados: foto, apelido e WhatsApp, com Continuar e Fazer depois',
          },
          {
            title: 'Onde você joga (no Mesa)',
            text: [
              'No plano Mesa não há Configurações: o endereço das suas partidas fica em Meu perfil, na seção Onde você joga. Digite o CEP e o número — rua, bairro, cidade e UF vêm sozinhos — e toque em Salvar endereço.',
              'Em Quem vê o endereço completo, o padrão é só quem for aprovado no torneio: os outros veem cidade e bairro. Com o endereço salvo, as suas partidas entram no mapa e podem aparecer para quem joga por perto.',
            ],
            tip: 'Enquanto faltar o CEP, o Início lembra com Complete o endereço do clube; o X dispensa o aviso por 7 dias.',
            image: 'perfil-onde-joga',
            imageAlt: 'Meu perfil no celular, seção Onde você joga: CEP, rua, número, complemento, bairro, cidade e UF preenchidos, com o selo No mapa',
          },
          {
            title: 'Escolha o plano',
            text: [
              'Comece no Mesa: é grátis e não pede cartão. Ele cuida do jogo — jogadores, inscrições, rebuy, add-on, eliminações, relógio e telão.',
              'O Clube e a Liga liberam mesas, premiação, pagamentos com PIX, custos, financeiro, ranking e o terminal do dealer. Dá para mudar quando quiser. Ao terminar, você cai no Início.',
            ],
            image: 'boas-vindas-plano',
            imageAlt: 'Boas-vindas, passo Seu plano: o card do Mesa grátis com o que está incluído',
            see: { slug: 'planos', label: 'Comparar os planos' },
          },
          {
            title: 'O Início',
            text: [
              'Toda vez que você entra (ou abre pokerdagalera.com.br já logado), o site abre no Início: o seu plano, o que está acontecendo Agora — o torneio em andamento (toque nele para abrir o painel), com Telão no celular e Terminal do dealer — e os seus últimos torneios, com Novo Torneio.',
              'Daqui você vai para tudo pelo menu: Torneios, Estruturas e Jogadores (no Clube e na Liga, também Rankings, Membros e Configurações).',
            ],
            image: 'inicio',
            imageAlt: 'Início no celular: saudação, o plano, o torneio de hoje em Agora com Painel, Telão no celular e Terminal do dealer, e a barra de baixo',
            see: { slug: 'painel-do-home-game', label: 'Navegação: o menu, a barra de baixo e Configurações' },
          },
          {
            title: 'Notificações',
            text: [
              'O sino no topo da tela avisa o que acontece com a sua conta: um torneio em que você está inscrito começou, o resultado saiu, alguém pediu para se vincular a um jogador do seu clube. O número no sino é o que você ainda não viu; toque num aviso para abrir a tela certa, ou em Marcar todas como lidas.',
              'Os avisos chegam na hora, em qualquer tela aberta. Se você não estiver no site, um e-mail resume o que ficou sem ler — no máximo um por hora. Em Meu perfil → Notificações você desliga o e-mail ou escolhe o que quer receber: torneios, pedidos e avisos, social.',
            ],
            tip: 'Os avisos lidos somem sozinhos depois de 90 dias.',
            image: 'conta-notificacoes',
            imageAlt: 'O sino do cabeçalho aberto no celular, com a lista de notificações do dia e o botão Marcar todas como lidas',
          },
        ],
      },
      {
        id: 'home-game',
        title: 'O seu clube e os jogadores',
        steps: [
          {
            title: 'O seu clube já vem pronto',
            text: [
              'Não há nada para criar: a conta já nasce com o seu clube. Os torneios, as estruturas de blinds e os jogadores ficam nele — no Mesa e no Clube, ele é a própria conta.',
              'No Clube e na Liga, dê um nome ao clube em Configurações → Editar (ele aparece no ranking público e na lista de torneios do telão); enquanto o nome for o padrão, o Início lembra. No Mesa, o que aparece é o nome da sua conta.',
            ],
            tip: 'O clube da conta nunca é excluído: ele só sai se você excluir a conta.',
          },
          {
            title: 'Informe o endereço do clube',
            text: [
              'No Clube e na Liga, em Configurações toque em Editar (ou em Completar, no card Endereço). Digite o CEP e o número: rua, bairro, cidade e UF vêm sozinhos; se o CEP não for encontrado, preencha à mão. Complemento e ponto de referência ("salão de festas do prédio") ajudam quem vai chegar.',
              'Em Quem vê o endereço completo, o padrão é só quem for aprovado no torneio — os outros veem cidade e bairro. Depois de salvar, o card Endereço mostra Localizado e o link Ver no mapa: é por aí que o clube entra nos torneios perto de quem joga.',
            ],
            tip: 'Enquanto faltar o CEP, o Início lembra com Complete o endereço do clube. No Mesa, o endereço fica em Meu perfil → Onde você joga.',
            image: 'clube-endereco',
            imageAlt: 'Janela Editar clube no celular, seção Endereço: CEP, rua, número, complemento, bairro, cidade, UF e quem vê o endereço completo',
          },
          {
            title: 'Na Liga, até 3 home games',
            text: [
              'A Liga é para quem toca mais de um grupo (um bar, um circuito): além do clube da conta, dá para abrir mais 2 home games. Toque no nome do home game no topo da tela e em Criar home game (ou em Criar home game no Início).',
              'Dê um nome e, se quiser, uma descrição, o endereço (pelo CEP), um ponto de referência e a logo. Toque em Criar home game. Esses dois a Liga cria e exclui (em Configurações) quando quiser.',
            ],
            tip: 'No celular, os formulários têm o X (cancelar) e o ✓ (salvar) no topo da tela, no lugar dos botões de baixo.',
            image: 'home-game-novo',
            imageAlt: 'Janela Novo home game aberta sobre o Início da Liga, com nome, descrição e local preenchidos',
          },
          {
            title: 'Informe a chave PIX do grupo',
            text: [
              'Em Configurações, toque em Editar e preencha a Chave PIX e o Beneficiário. É o caixa padrão dos torneios: aparece no telão e no QR de pagamento.',
              'Digite do jeito que preferir — celular com DDD, CPF, CNPJ, e-mail ou chave aleatória: o sistema reconhece o tipo. Aproveite e deixe os valores padrão de buy-in, rebuy e add-on.',
            ],
            feature: 'Payments',
            image: 'home-game-pix',
            imageAlt: 'Janela Editar clube com a chave PIX reconhecida como celular, o beneficiário e os valores padrão',
          },
          {
            title: 'Cadastre os jogadores',
            text: [
              'Em Jogadores (no menu ou na barra de baixo do celular), toque em Novo jogador. Só o nome é obrigatório; o apelido é o que aparece no telão e no terminal.',
              'A foto ajuda o dealer a conferir quem é: tire na hora ou escolha da galeria. Ela aparece sempre redonda.',
            ],
            image: 'jogador-novo',
            imageAlt: 'Janela Novo jogador com Tirar foto, Escolher da galeria, nome completo, apelido e WhatsApp',
          },
          {
            title: 'Enquadre a foto e tire o fundo',
            text: [
              'Arraste para deixar o rosto no círculo. Marque Tirar o fundo para ficar só a pessoa sobre um fundo claro, feito no próprio celular; desmarque para comparar com a original.',
              'Não gostou? Tirar outra abre a câmera de novo (com foto da galeria, o botão é Escolher outra). Toque em Usar foto para ficar com a que está na tela.',
            ],
            image: 'jogador-foto',
            imageAlt: 'Tela Enquadrar a foto com a pessoa recortada sobre fundo claro, Tirar o fundo marcado e os botões Tirar outra e Usar foto',
          },
          {
            title: 'Confira a lista',
            text: [
              'Jogadores mostra todo mundo do grupo, com foto, apelido e nome. O lápis edita e a lixeira remove.',
            ],
            image: 'jogadores-lista',
            imageAlt: 'Seção Jogadores com a lista de jogadores, cada um com foto redonda, e a barra de baixo com Jogadores marcado',
          },
        ],
      },
      {
        id: 'estrutura',
        title: 'Estrutura de blinds',
        steps: [
          {
            title: 'Crie a estrutura e os valores padrão',
            text: [
              'Em Estruturas, toque em Nova Estrutura. Dê um nome e preencha buy-in, rebuy, add-on, stacks e até que nível vale o rebuy.',
              'A estrutura fica guardada e serve para todos os torneios do grupo: monta uma vez, usa sempre.',
            ],
            image: 'estrutura-valores',
            imageAlt: 'Formulário da estrutura de blinds com nome, descrição e os valores padrão de buy-in, rebuy e add-on',
          },
          {
            title: 'Limites de rebuy e add-on',
            text: [
              'Em Máx. de rebuys, diga quantos rebuys cada jogador pode fazer (0 = ilimitado) e, em Rebuy até o nível, até quando vale. Passou do nível e alguém esqueceu um rebuy? Ele ainda pode ser lançado, com uma pergunta antes (veja Rebuy, no terminal).',
              'Com Permitir add-on marcado, Max add-ons diz quantos add-ons cada jogador pode comprar: 0 = ilimitado e o padrão é 1. O torneio herda esses limites da estrutura.',
            ],
            image: 'estrutura-addon',
            imageAlt: 'Máx. de rebuys, Rebuy até o nível, Permitir add-on marcado e o campo Max add-ons (0 = ilimitado) com 1',
          },
          {
            title: 'Ajuste os níveis',
            text: [
              'Na tabela Níveis, defina small blind, big blind, ante e a duração de cada nível. Adicionar intervalo cria a pausa (a do jantar, por exemplo).',
            ],
            tip: 'A tabela fica mais confortável no computador.',
            image: 'pc-estrutura-niveis',
            imageAlt: 'Tabela de níveis da estrutura no computador: small blind, big blind, ante e duração de 11 níveis',
          },
          {
            title: 'Custos padrão',
            text: [
              'O que se repete em todo torneio — churrasco, aluguel, fichas — vai em Custos padrão do torneio, com o valor e, se quiser, para quem e a chave PIX.',
              'Cada torneio criado com esta estrutura já nasce com esses custos. Dá para mudar na aba Custos do torneio.',
            ],
            feature: 'CostExtras',
            image: 'estrutura-custos',
            imageAlt: 'Custos padrão do torneio com o churrasco de R$ 120,00 para o Açougue do Zé',
          },
          {
            title: 'Dealer pago',
            text: [
              'Se a mesa tem dealer pago, marque Este torneio tem dealer pago e informe o valor por dealer.',
              'Ao criar o torneio, o sistema pergunta quantos dealers e lança o custo (quantidade × valor).',
            ],
            feature: 'CostExtras',
            image: 'estrutura-dealer',
            imageAlt: 'Opção Este torneio tem dealer pago marcada, com o valor de R$ 100,00 por dealer',
          },
          {
            title: 'Torneio knockout (opcional)',
            text: [
              'Em Formato do torneio, toque no cartão do formato: Normal, Knockout simples ou Knockout progressivo (PKO). Cada cartão traz a regra escrita. No knockout, informe o bounty por entrada.',
              'No simples, quem elimina leva o bounty inteiro. No PKO, leva metade em dinheiro e a outra metade soma na própria cabeça. A tela mostra a conta do buy-in: quanto é bounty e quanto vai para o prize pool.',
            ],
            image: 'estrutura-knockout',
            imageAlt: 'Formato do torneio em cartões com a regra de cada um, o Knockout progressivo (PKO) escolhido e o bounty de R$ 25,00 por entrada',
          },
          {
            title: 'Salve',
            text: ['Toque em Criar estrutura (ou Salvar, quando estiver editando). No celular, é o ✓ no topo da tela; o X cancela.'],
          },
        ],
      },
      {
        id: 'torneio',
        title: 'O torneio',
        steps: [
          {
            title: 'Crie o torneio',
            text: [
              'Em Torneios (ou no Início), toque em Novo Torneio. Dê um nome e a data. A estrutura já vem escolhida — a do último torneio do clube (ou, sem ela, a estrutura mais recente) — com valores, limites de rebuy e add-on, custos e formato preenchidos. Dá para trocar a estrutura e mudar os valores só neste torneio.',
              'O ranking mais recente do clube também já vem marcado, se houver; troque ou deixe em Nenhum e toque em Criar torneio (no celular, o ✓ no topo).',
            ],
            image: 'torneio-novo',
            imageAlt: 'Formulário Novo Torneio com nome, data, PIX do dia, a estrutura Sexta 20 min e o ranking Temporada 2026 já escolhidos',
          },
          {
            title: 'Quantos dealers?',
            text: [
              'Com dealer pago na estrutura, informe quantos dealers trabalham neste torneio. O custo aparece em Custos que entram neste torneio.',
            ],
            feature: 'CostExtras',
            image: 'torneio-novo-dealers',
            imageAlt: 'Quantos dealers neste torneio: 1 × R$ 100,00, com os botões de menos e mais',
          },
        ],
      },
      {
        id: 'membros',
        title: 'Quem ajuda a organizar',
        steps: [
          {
            title: 'Adicione um membro',
            text: [
              'Em Membros (Clube e Liga), toque em Adicionar Membro e busque pelo e-mail que a pessoa usou no cadastro (a conta precisa estar confirmada).',
              'Marque Administrador para ela cuidar dos torneios com você. Se ela também joga, vincule ao jogador. Ela vê o seu clube no Início dela, em Clubes em que você participa.',
            ],
            tip: 'O Mesa não tem membros além do dono; o Clube e a Liga têm.',
            image: 'membros-adicionar',
            imageAlt: 'Janela Adicionar Membro com a conta encontrada pelo e-mail e a opção Administrador',
          },
          {
            title: 'Pronto para jogar',
            text: [
              'Agora é abrir o torneio no dia: inscrever quem chegou, ligar o relógio e o telão.',
            ],
            see: { slug: 'painel-do-home-game', label: 'Navegação e o painel do torneio' },
          },
        ],
      },
    ],
  },

  // ================================================================================= 2. terminal do dealer
  {
    slug: 'terminal-do-dealer',
    title: 'Usando o terminal do dealer',
    summary: 'QR, autorização, inscrever, rebuy e add-on, pagar com QR do PIX, eliminar, mesas, histórico e telão no celular.',
    intro:
      'O terminal é a tela da mesa, no celular do dealer: rebuy, add-on, pagamento e eliminação sem levantar da cadeira. O dealer não precisa de conta.',
    icon: 'dealer',
    feature: 'DealerQr',
    description:
      'Como liberar o celular do dealer pelo QR, autorizar o acesso e usar o terminal: inscrever, rebuy, add-on, pagar com QR do PIX, eliminar, mesas, histórico, desfazer e o telão no celular.',
    sections: [
      {
        id: 'acesso',
        title: 'Liberar o celular do dealer',
        steps: [
          {
            title: 'Abra o QR do terminal',
            text: [
              'No painel do torneio, toque em Dealer. Aparece um QR para o dealer ler com a câmera do celular.',
              'Também dá para mandar o link pelo WhatsApp ou abrir o terminal no seu próprio aparelho (Abrir o terminal aqui).',
            ],
            image: 'dealer-qr',
            imageAlt: 'Janela Terminal do dealer com o QR, Copiar link, WhatsApp e a lista de dealers conectados',
          },
          {
            title: 'O dealer pede acesso',
            text: ['O dealer lê o QR, digita o nome e toca em Pedir acesso. Sem conta e sem senha.'],
            image: 'dealer-pedido',
            imageAlt: 'Tela do dealer com o campo Seu nome preenchido e o botão Pedir acesso',
          },
          {
            title: 'Ele aguarda',
            text: [
              'O celular do dealer fica aguardando e abre o terminal sozinho assim que você autorizar. O pedido vale por 15 minutos.',
            ],
            image: 'dealer-aguardando',
            imageAlt: 'Tela Aguardando o organizador autorizar, com o nome do dealer',
          },
          {
            title: 'Você autoriza',
            text: [
              'O pedido aparece no topo do painel do torneio, inclusive no seu celular: toque em Autorizar (ou Recusar).',
              'Só aquele aparelho entra, e só neste torneio. Para tirar o acesso, use Desconectar na janela do QR.',
            ],
            image: 'dealer-autorizar',
            imageAlt: 'Aviso no painel do torneio: Sérgio quer entrar como dealer, com os botões Autorizar e Recusar',
          },
        ],
      },
      {
        id: 'mesa',
        title: 'Na mesa',
        steps: [
          {
            title: 'A tela da mesa',
            text: [
              'No topo ficam o relógio, o nível e os controles: Anterior, Pausar e Próximo. Toque no nome da mesa para trocar de mesa.',
              'Cada jogador tem um card com foto, rebuys, add-ons e quanto deve, e os botões Rebuy, Add-on, Pagar e Eliminar. Toque em qualquer lugar do card, fora dos botões, para abrir a Ficha do jogador.',
            ],
            tip: 'Mesas desequilibradas? O terminal avisa e sugere quem muda (Sortear quem muda ou Escolher eu mesmo).',
            image: 'terminal-mesa',
            imageAlt: 'Terminal do dealer no celular: Terminal e Telão no topo, relógio, controles do nível e os cards dos jogadores da Mesa 1, cada um com a alça de arrastar acima da foto',
          },
          {
            title: 'Troque jogadores de lugar arrastando',
            text: [
              'Acima da foto de cada jogador fica uma alça (os pontinhos). Ponha o dedo nela e arraste, sem precisar segurar: o card vai junto com o dedo e o jogador embaixo dele fica destacado em dourado.',
              'Solte em cima de outro jogador da mesa e os dois trocam de lugar na hora, em todos os aparelhos. Soltou fora de um jogador? Nada muda. Tocar na alça sem arrastar não abre nada; o resto do card continua abrindo a Ficha.',
            ],
            tip: 'Para mudar alguém de mesa, use Mais › Mesas.',
            feature: 'Tables',
          },
          {
            title: 'Inicie o torneio',
            text: [
              'Enquanto o torneio é rascunho, o botão do meio, no topo, é Iniciar torneio. Tocar liga o relógio e o torneio passa para Em andamento: é o mesmo Iniciar Torneio do painel.',
              'Depois disso, o botão vira Pausar e Retomar. Ligar o relógio de um rascunho pela aba Blinds do painel também começa o torneio.',
            ],
            image: 'terminal-iniciar',
            imageAlt: 'Terminal do dealer de um torneio em rascunho, com o botão verde Iniciar torneio entre Anterior e Próximo',
          },
          {
            title: 'Telão no celular',
            text: [
              'Sem TV na sala? Toque em Telão, no topo do terminal: o celular vira um telão pequeno, com o nível, o relógio, os blinds e o ante, o próximo nível, o próximo intervalo, quantos estão jogando, as fichas em jogo, a média e a premiação.',
              'A tela não apaga enquanto o telão estiver aberto, e o botão no alto, à direita, põe em tela cheia. Funciona em pé e deitado. Toque em Terminal para voltar à mesa em que você estava.',
            ],
            tip: 'O organizador abre o mesmo telão pelo botão Telão do painel do torneio. A TV da sala continua entrando pelo QR da TV.',
            image: 'terminal-telao',
            imageAlt: 'Telão no celular: Terminal e Telão no topo, o nível, o relógio grande, a barra, os blinds, o próximo nível, o próximo intervalo, jogando, fichas em jogo, média e premiação',
          },
          {
            title: 'Som quando o nível muda',
            text: [
              'Quando o nível sobe, o terminal, o telão no celular e o telão da TV tocam um aviso: três notas subindo quando os blinds sobem e duas notas quando começa o intervalo. No celular, ele também vibra. Pausar, retomar e voltar um nível não tocam.',
              'O navegador só libera o som depois de um toque na tela. Enquanto isso, o telão mostra o botão Ativar som no alto: toque nele (ou em qualquer lugar da tela) e um aviso curto confirma que o som está ligado.',
            ],
            tip: 'Para desligar neste aparelho: no telão, toque no alto-falante do topo; no terminal, em Mais › Som quando o nível muda. Cada aparelho guarda a sua escolha.',
            image: 'terminal-som',
            imageAlt: 'Telão no celular com o botão Ativar som em dourado no topo, entre Terminal e Telão e o botão de tela cheia, e o relógio do nível embaixo',
          },
          {
            title: 'Rebuy',
            text: [
              'Toque em Rebuy no card do jogador. A confirmação mostra a foto e o nome, para conferir que é a pessoa certa, e o valor.',
              'Confirme: o valor entra no que o jogador deve.',
            ],
            tip: 'Esqueceu de lançar? Depois do Rebuy até o nível do torneio, ou com o torneio em Rebuys Finalizados (intervalo de acerto), o terminal pergunta, por exemplo, O período de rebuy acabou no nível 6. Lançar mesmo assim? — toque em Sim, lançar e o Histórico marca o rebuy como fora do período. O máximo de rebuys de cada jogador continua valendo.',
            image: 'terminal-rebuy',
            imageAlt: 'Confirmação do rebuy com a foto redonda e o nome do jogador e o valor de R$ 50,00',
          },
          {
            title: 'Add-on',
            text: [
              'Toque em Add-on no card. A confirmação mostra a foto, quantos add-ons o jogador já comprou e o máximo do torneio (0 = sem limite, em Max add-ons).',
              'Quando cabe mais de um, escolha a quantidade com − e + antes de confirmar. Quem chegou ao máximo fica com o botão Add-on apagado.',
            ],
            tip: 'Add-on esquecido com o torneio em Rebuys Finalizados? A mesma pergunta aparece (Os add-ons já foram encerrados (intervalo de acerto). Lançar mesmo assim?) e o Sim, lançar lança, marcado no Histórico como fora do período.',
            image: 'terminal-addon',
            imageAlt: 'Confirmação do add-on com a foto redonda, Já comprou 0 de 2 add-ons, a quantidade 2 e Confirmar 2 add-ons por R$ 100,00',
          },
          {
            title: 'Receba o pagamento',
            text: [
              'Toque em Pagar. Escolha o método (Pix, Dinheiro ou Misto) e o valor.',
              'No PIX, escolha para onde vai: o caixa do dia ou um custo (churrasco, dealer…), cada um até o que ainda falta receber. Escolher um custo já abate dele o que o jogador pagou.',
            ],
            tip: 'Quem paga é o favorecido do custo (o nome em Para quem, na aba Custos, é o dele)? O destino aparece com "É dele: vira abatimento": a dívida dele é quitada contra o que ele tem a receber, sem dinheiro trocar de mãos.',
            feature: 'Payments',
            image: 'terminal-pagar',
            imageAlt: 'Janela Registrar Pagamento com o jogador, os métodos Pix, Dinheiro e Misto, o valor e os destinos do PIX, o caixa primeiro',
          },
          {
            title: 'Quem já pagou: Pago',
            text: [
              'Quando o jogador não deve mais nada, o botão Pagar do card vira Pago, em verde com contorno — dá para ver de longe quem já acertou (quem pagou a mais também fica Pago).',
              'Toque em Pago para ver como foi pago: cada pagamento com a forma (PIX, dinheiro, misto ou abatimento), para onde foi (o caixa ou o custo e quem recebe), o valor e a hora. Errou? Estorne na própria linha. Um rebuy ou add-on novo volta o botão para Pagar.',
            ],
            tip: 'Precisa lançar mais um pagamento para quem já está Pago? Toque em Lançar outro pagamento, no rodapé.',
            feature: 'Payments',
            image: 'terminal-pago',
            imageAlt: 'Janela Pago com a foto do jogador, Total e Pago, o aviso Não deve nada e a lista Como foi pago com PIX para um custo e dinheiro para o caixa, cada um com a hora e o estorno',
          },
          {
            title: 'QR do PIX com o valor',
            text: [
              'Toque em QR com valor: o jogador lê no app do banco e o PIX já vem preenchido.',
              'Depois que ele pagar, toque em Confirmar Pagamento.',
            ],
            feature: 'Payments',
            image: 'terminal-pagar-qr',
            imageAlt: 'QR do PIX de R$ 100,00 para o caixa, com o botão Copiar código PIX',
          },
          {
            title: 'Elimine',
            text: [
              'Toque em Eliminar no card de quem saiu e escolha quem eliminou. No torneio normal dá para Pular; no knockout é obrigatório (o bounty vai para quem eliminou).',
              'A colocação é calculada sozinha.',
            ],
            image: 'terminal-eliminar',
            imageAlt: 'Janela Eliminar com a foto do jogador e a lista Quem eliminou, com Pular e os outros jogadores da mesa',
          },
          {
            title: 'Timebank',
            text: [
              'Com o timebank ligado no torneio, o topo do terminal tem o botão Tempo, ao lado de Anterior, Pausar e Próximo. Quando alguém começar a pensar, toque nele: o celular conta em tela cheia, sem parar, até você tocar em Encerrar. Os primeiros segundos são o tempo de ação e não gastam nenhum timebank — se o jogador decidir antes, toque em Encerrar.',
              'Embaixo do relógio fica a lista Quem está pensando?, com os jogadores da mesa e quantos timebanks cada um tem. Toque em quem está pensando quando quiser (já no começo, se você souber) e troque se errou.',
              'O organizador liga o timebank no cartão Timebank do torneio (ou deixa como padrão na estrutura de blinds): quantos timebanks cada jogador ganha e o tempo de ação, em segundos. Torneio sem timebank não mostra nada disso.',
            ],
            tip: 'Quantos timebanks cada jogador ainda tem fica na Ficha dele, com −1 e +1 para tirar ou dar um (no terminal e na aba Jogadores do painel), e no telão da TV, com um relógio ao lado do nome.',
            image: 'terminal-timebank',
            imageAlt: 'Cronômetro em tela cheia com Tempo de ação · 30 s no topo, os segundos andando, a barra azul, o total, a lista Quem está pensando? com um jogador marcado e o botão Encerrar',
          },
          {
            title: 'A contagem do timebank',
            text: [
              'Quando o tempo de ação acaba, o celular apita e vibra, e o relógio continua: a cada vez que passa mais um tempo de ação (a virada), gasta 1 timebank de quem está marcado, sem voltar a contagem para o começo. O número grande é o que falta até a próxima virada; embaixo fica o total desde o toque. Dez segundos antes de cada virada o celular apita de novo.',
              'Ninguém marcado na virada? A contagem segue e a tela pede Quem está pensando?; ao tocar no jogador, as viradas que já passaram são gastas na hora. Sem timebank (ou quando os dele acabam), o tempo segue contando em vermelho como tempo esgotado até você tocar em Encerrar.',
              'A contagem é do celular e não para se a internet cair: se o uso não for registrado, aparece Não registrado — Tentar de novo. Ao encerrar, um aviso resume os timebanks gastos, com Desfazer; cada uso fica no Histórico, com o seu nome e Desfazer (o timebank volta para o jogador).',
            ],
            tip: 'No iPhone não há vibração: fica só o bipe. Deixe o som do celular ligado.',
            image: 'terminal-timebank-contagem',
            imageAlt: 'Timebank de um jogador em tela cheia: os segundos até a próxima virada, a barra laranja, o total, a lista Quem está pensando? com o jogador marcado e quantos timebanks cada um tem, e o botão Encerrar',
          },
        ],
      },
      {
        id: 'mais',
        title: 'Inscrições, mesas e histórico',
        steps: [
          {
            title: 'O menu Mais',
            text: [
              'Em Mais, no topo, ficam Adicionar jogador, Jogadores (todos do torneio), Mesas, Blinds (ver e editar os níveis) e Histórico, e o liga/desliga do som quando o nível muda neste celular.',
            ],
            image: 'terminal-mais',
            imageAlt: 'Menu Mais do terminal com Adicionar jogador, Jogadores, Mesas, Blinds, Histórico e Som quando o nível muda',
          },
          {
            title: 'Inscreva quem chegou',
            text: [
              'Em Adicionar jogador, marque quem chegou e toque em Adicionar selecionados. Quem não tem cadastro: digite o nome na busca e toque em Cadastrar jogador novo — o nome já vem preenchido.',
              'Sem ninguém marcado, Cadastrar e adicionar (no celular, o ✓ no topo) cadastra e já põe no torneio. Com o torneio em andamento, o sistema diz a mesa e o lugar de quem entrou.',
            ],
            image: 'terminal-adicionar',
            imageAlt: 'Adicionar jogadores no terminal, com um jogador marcado e o botão Adicionar selecionados',
          },
          {
            title: 'Mesas',
            text: [
              'Em Mesas você vê os lugares de cada mesa, sorteia de novo e move jogadores: toque num jogador para mudar de mesa ou de lugar.',
            ],
            tip: 'Se o organizador excluir a mesa em que o terminal está, ele passa sozinho para outra mesa e avisa.',
            feature: 'Tables',
            image: 'terminal-mesas',
            imageAlt: 'Tela Mesas do terminal com a Mesa 1 e a Mesa 2, os lugares numerados e o botão Sortear de novo',
          },
          {
            title: 'Editar os blinds pelo terminal',
            text: [
              'Em Mais › Blinds você vê os níveis do torneio, com o atual destacado e a hora em que cada um começa. Toque em Editar: do nível atual em diante dá para mudar small, big, ante e a duração, inserir um intervalo depois de um nível (a xícara), acrescentar níveis no fim e remover (a lixeira). Os níveis que já passaram ficam travados.',
              'Toque em Salvar e o relógio já segue a estrutura nova — no terminal, no telão e no painel. A mudança vale só para este torneio: a estrutura padrão não muda. O dealer que entrou pelo QR também edita, e cada gravação aparece no Histórico, com quem fez.',
            ],
            tip: 'A estrutura acabou e o relógio travou em 00:00? Acrescente níveis aqui e o novo começa do zero.',
            image: 'terminal-blinds',
            imageAlt: 'Tela Blinds do terminal em edição: o nível 1 travado, o nível 2 atual com os campos Small, Big, Ante e Min, um intervalo Jantar e os botões Cancelar e Salvar no topo',
          },
          {
            title: 'Histórico e desfazer',
            text: [
              'Em Histórico fica tudo o que foi feito, com a hora e quem fez — inclusive o timebank usado, dado ou tirado. Errou? Toque em Desfazer na linha.',
            ],
            image: 'terminal-historico',
            imageAlt: 'Histórico do terminal com eliminações e pagamentos, cada linha com o botão Desfazer',
          },
        ],
      },
    ],
  },

  // ================================================================================= 3. navegação e painel
  // (o endereço continua /manual/painel-do-home-game — SPEC-20261029-1724)
  {
    slug: 'painel-do-home-game',
    title: 'Navegação e o painel do torneio',
    summary: 'O Início, o menu, Configurações e o painel do torneio: jogadores, histórico, mesas, blinds, pagamentos, custos, financeiro, premiação, telão, ranking, final da temporada e o torneio público com pedidos de vaga.',
    intro:
      'Tudo o que o terminal faz, e mais: inscrições, mesas, dinheiro, premiação, ranking e a divulgação do torneio para encher a mesa. Funciona no celular e fica ainda melhor no computador.',
    icon: 'painel',
    description:
      'Como navegar no Poker da Galera (Início, menu, barra de baixo do celular, Configurações e, na Liga, a troca de home game) e usar o painel do torneio: inscrições, jogadores, mesas, blinds, pagamentos, custos, financeiro, premiação, telão, ranking da temporada e o torneio público (link de divulgação, pedidos de vaga, reservas e lista de espera).',
    sections: [
      {
        id: 'navegacao',
        title: 'Navegação',
        steps: [
          {
            title: 'O Início',
            text: [
              'É a primeira tela depois de entrar: o plano, o que está acontecendo Agora (toque no torneio em andamento para abrir o painel, ou em Telão no celular e Terminal do dealer) e os últimos torneios. Na Liga, um cartão por home game, só com o nome: toque nele para abrir. Quem ajuda a organizar o clube de outra pessoa vê também Clubes em que você participa, com o nome do clube e de quem é.',
            ],
            image: 'pc-inicio',
            imageAlt: 'Início no computador: o menu à esquerda, o torneio de hoje em Agora e os últimos torneios do clube',
          },
          {
            title: 'O menu',
            text: [
              'O menu à esquerda tem Início, Torneios, Estruturas e Jogadores. No Clube e na Liga aparecem também Rankings, Membros e Configurações. Embaixo ficam Meu perfil e Meu plano.',
              'Em Torneios ficam todos os torneios, com status, data, entradas e premiação. Toque em qualquer lugar do torneio para abrir o painel; dentro dele, Torneios continua marcado no menu, e a seta no topo do painel volta para a lista.',
            ],
            image: 'pc-torneios',
            imageAlt: 'Seção Torneios no computador, com o menu à esquerda e Torneios marcado',
          },
          {
            title: 'No celular, a barra de baixo',
            text: [
              'No celular as mesmas seções ficam na barra de baixo (Início, Torneios, Rankings, Estruturas, Jogadores, Membros), com a seção aberta marcada. O ☰ no topo abre o menu completo.',
            ],
            image: 'home-game-torneios',
            imageAlt: 'Seção Torneios no celular com o torneio de hoje iniciado e a barra de baixo com Torneios marcado',
          },
          {
            title: 'Configurações',
            text: [
              'No Clube e na Liga, Configurações reúne o nome do clube, a descrição, o ponto de referência, a logo, o endereço (CEP, quem vê o endereço completo e se já está no mapa), a chave PIX e os valores padrão. Toque em Editar para mudar. No celular, ela fica no ⋯ ao lado do nome da seção.',
              'Só quem é dono edita; quem ajuda a organizar vê os dados. No Mesa não há Configurações: o endereço fica em Meu perfil → Onde você joga.',
            ],
            image: 'configuracoes',
            imageAlt: 'Configurações no celular: nome do clube, descrição, ponto de referência, contagens e o card Endereço, com o botão Editar',
          },
          {
            title: 'Na Liga, troque de home game',
            text: [
              'Na Liga, o nome do home game aparece no topo da tela: toque nele para trocar de home game ou para Criar home game. O menu, a barra de baixo e as seções passam a ser do escolhido.',
              'Quem ajuda a organizar o clube de outra pessoa troca entre a própria conta e o clube do outro pelo mesmo lugar.',
            ],
            image: 'seletor-liga',
            imageAlt: 'Celular com a lista do topo aberta: os home games da Liga e Criar home game',
          },
        ],
      },
      {
        id: 'painel',
        title: 'O painel do torneio',
        steps: [
          {
            title: 'Visão geral',
            text: [
              'No topo: relógio, jogadores, rebuys, add-ons, premiação e total. Os botões mudam conforme o torneio anda: Editar, Iniciar Torneio, Pausar, Histórico e Cancelar torneio. Não há botão de finalizar: quando sobra o campeão, o torneio se finaliza sozinho.',
              'Embaixo do nome aparece o selo do status quando ele importa: Rascunho, Finalizado ou Cancelado. Torneio com o selo Rebuys Finalizados tem Voltar para em andamento, que libera rebuy e add-on de novo.',
              'Ao lado ficam Telão (o relógio e os blinds no celular ou numa tela ao lado) e Dealer (o QR do terminal do dealer). Abaixo, as abas do torneio; no celular, elas ficam na barra de baixo, que rola de lado.',
            ],
            image: 'pc-painel-torneio',
            imageAlt: 'Painel do torneio no computador: botões Editar, Pausar, Histórico e Cancelar torneio no topo, o resumo, Telão e Dealer, as abas e os cards dos jogadores da Mesa 1',
          },
          {
            title: 'Inscreva os jogadores',
            text: [
              'Na aba Jogadores, toque em Adicionar, marque quem vai jogar e toque em Adicionar selecionados. Quem não está cadastrado: digite o nome na busca e toque em Cadastrar jogador novo (o nome já vem preenchido).',
              'Depois toque em Iniciar Torneio. Quem chegar atrasado entra do mesmo jeito e já ganha mesa e lugar.',
            ],
            tip: 'Sem ninguém marcado, Cadastrar e adicionar cadastra o jogador novo e já põe no torneio. Com alguém marcado, Cadastrar e selecionar junta o novo aos marcados.',
            image: 'painel-adicionar',
            imageAlt: 'Janela Adicionar jogadores do painel com um jogador marcado',
          },
          {
            title: 'Convide os jogadores a entrar na conta deles',
            text: [
              'Toque em Convidar jogadores (ao lado de Telão e Dealer; no terminal, no Mais). Aparece um QR com o código do torneio: cada jogador lê com a câmera, entra na conta dele (ou cria uma grátis) e toca em Sou eu ao lado do próprio nome na lista dos inscritos que ainda não têm conta.',
              'O convite vale 24 horas. Renovar convite troca o código: o anterior deixa de valer, sem mexer nos pedidos já feitos. Também dá para copiar o link ou compartilhar no WhatsApp.',
            ],
            tip: 'Ninguém entra no torneio por conta própria pelo convite: inscrever continua com você. O convite só liga a conta da pessoa ao jogador que você já cadastrou.',
            image: 'painel-convidar',
            imageAlt: 'Janela Convidar jogadores no celular: o QR, o código em dois blocos, Copiar link, Compartilhar e Renovar convite',
          },
          {
            title: 'Aprove quem disse "sou eu"',
            text: [
              'O pedido aparece no topo do painel (e no Início, em Pedidos de vínculo), com a foto e o nome da conta e o jogador que a pessoa escolheu: toque em Aprovar ou Recusar. Aprovado, o jogador fica ligado à conta, a foto da conta passa a valer no clube e, se o cadastro estava sem e-mail, o e-mail da conta vai para ele.',
              'Quem toca em Não estou na lista manda um aviso com o e-mail da conta: cadastre o jogador com esse e-mail e o vínculo é automático; depois é só dispensar o aviso. O pedido vence em 24 horas.',
            ],
            tip: 'Aprovou a pessoa errada? Na ficha do jogador (seção Jogadores), toque em Soltar vínculo. O Histórico do torneio registra aprovação, recusa e soltura.',
            image: 'painel-pedido-vinculo',
            imageAlt: 'Topo do painel no celular: Marcão diz que é Marcão, com os botões Aprovar e Recusar',
          },
          {
            title: 'Edite o torneio, mesmo em andamento',
            text: [
              'Toque em Editar, no topo do painel, até o intervalo de acerto (finalizado e cancelado não se editam). Mudar buy-in, rebuy, add-on, staff, contribuição ao ranking ou bounty recalcula o que cada jogador deve e os totais do torneio: premiação, custos e líquido. O que já foi pago fica como está, e o Histórico registra a mudança.',
              'Depois que o torneio começa, a estrutura de blinds (os níveis se editam na aba Blinds) e o formato (Normal, Knockout ou PKO) ficam travados. Fichas, limites, PIX, timebank, nome e data mudam sem mexer no dinheiro.',
            ],
            tip: 'Com a premiação confirmada, os valores ficam travados: na aba Premiação, toque em Desfazer confirmação, mude os valores e confirme a premiação de novo.',
            image: 'torneio-editar-andamento',
            imageAlt: 'Formulário Editar Torneio no celular de um torneio em andamento, com o aviso de que mudar valores recalcula o que cada jogador deve e de que a estrutura e o formato não mudam mais',
          },
          {
            title: 'Histórico e desfazer',
            text: [
              'Toque em Histórico, no topo do painel, para ver tudo o que foi feito no torneio — inscrições, rebuys, add-ons, pagamentos, eliminações, timebank e mudanças nos valores —, com a hora e quem fez. Busque pelo nome do jogador e toque em Desfazer na linha para corrigir um engano.',
              'Toque em Voltar para fechar. O histórico de um jogador só também está na ficha dele.',
            ],
            tip: 'Os avisos que aparecem na tela somem sozinhos. Para tirar um antes, arraste para o lado (no celular, com o dedo) ou toque no X do canto.',
            image: 'painel-historico',
            imageAlt: 'Histórico do painel no celular em tela cheia, com a busca, a hora de cada lançamento, quem fez e o botão Desfazer',
          },
          {
            title: 'Jogadores',
            text: [
              'A lista é a mesma do terminal: cards por mesa com Rebuy, Add-on, Pagar e Eliminar, a busca e os filtros (Jogando, Eliminados, Devendo).',
              'Toque em qualquer lugar do card do jogador, fora dos botões, para abrir a ficha dele.',
            ],
            image: 'painel-jogadores',
            imageAlt: 'Aba Jogadores do painel com Adicionar, o aviso de mesas e os filtros Todos, Jogando, Eliminados e Devendo',
          },
          {
            title: 'Mesas',
            text: [
              'Cada mesa com os lugares. Crie mesa, sorteie de novo e mova jogadores: toque no jogador para escolher o lugar ou arraste até outro lugar (no celular, segure o dedo um instante). Soltar em cima de outro jogador troca os dois.',
              'Mesa vazia ganha a lixeira para excluir. Quando as mesas desequilibram, o aviso sugere quem muda.',
            ],
            feature: 'Tables',
            image: 'painel-mesas',
            imageAlt: 'Aba Mesas com Criar Mesa, Sortear de novo, o aviso de mesas desbalanceadas e os lugares da Mesa 1',
          },
          {
            title: 'Blinds',
            text: [
              'O relógio do torneio, com anterior, pausar e próximo, e a estrutura com o nível atual em destaque.',
              'A coluna Início mostra a que horas cada nível começa, contando de agora: o atual aparece como agora, os que já passaram ficam com traço e o intervalo entra na conta. Com o relógio pausado, os horários valem se ele voltar agora. Os horários se acertam sozinhos quando o nível muda.',
              'Editar Blinds muda só este torneio, sem mexer na estrutura padrão.',
            ],
            image: 'painel-blinds',
            imageAlt: 'Aba Blinds no celular com a estrutura do torneio: o nível atual em destaque com agora na coluna Início e o horário de começo de cada nível seguinte',
          },
          {
            title: 'Pagamentos',
            text: [
              'A chave PIX do dia, com QR e código para copiar, o total recebido no PIX e em dinheiro, o que foi para os custos e o que ainda falta receber.',
            ],
            feature: 'Payments',
            image: 'painel-pagamentos',
            imageAlt: 'Aba Pagamentos com a chave PIX do dia, Ver QR, Copiar código PIX e os totais no PIX e em dinheiro',
          },
          {
            title: 'Custos',
            text: [
              'Os custos do torneio — os padrão da estrutura entram sozinhos. Adicione outros, edite ou exclua e registre como foram pagos.',
            ],
            feature: 'CostExtras',
            image: 'painel-custos',
            imageAlt: 'Aba Custos com o churrasco e o dealer, cada um com o valor e a forma de pagamento',
          },
          {
            title: 'Financeiro',
            text: [
              'Receitas (buy-ins, rebuys e add-ons), custos e a premiação líquida, com o detalhamento de onde veio cada valor.',
            ],
            feature: 'Financial',
            image: 'painel-financeiro',
            imageAlt: 'Aba Financeiro com receitas, custos, premiação líquida e o detalhamento das receitas',
          },
          {
            title: 'Premiação',
            text: [
              'Informe quantos jogadores são premiados e toque em Recalcular: o sistema sugere os valores e as porcentagens. Ajuste se quiser e toque em Confirmar Premiação.',
              'Confirmada, dá para editar e salvar de novo. Para mudar os valores do torneio depois, toque em Desfazer confirmação (antes de pagar algum prêmio).',
              'A colocação de cada um sai das eliminações.',
            ],
            feature: 'Prizes',
            image: 'painel-premiacao',
            imageAlt: 'Aba Premiação com a premiação bruta, os custos, a líquida, 3 premiados e os valores do 1º e do 2º',
          },
          {
            title: 'Telão',
            text: [
              'O botão Telão abre, nesta mesma tela, o telão no celular: o relógio, os blinds, o próximo intervalo, quem está jogando, as fichas e a premiação — bom para deixar num celular ou numa tela ao lado. É o mesmo que o dealer vê ao tocar em Telão no terminal.',
              'Para mostrar na TV da sala, sem login, use o QR da TV.',
            ],
            see: { slug: 'telao-na-tv', label: 'Telão na TV' },
          },
          {
            title: 'Finalize',
            text: [
              'Confirme a premiação antes da última eliminação. Quando sobra o campeão, o torneio se finaliza sozinho e os resultados vão para o ranking da temporada.',
              'Se precisar, ajuste e salve a premiação depois, na aba Premiação.',
            ],
          },
        ],
      },
      {
        id: 'ranking',
        title: 'Ranking da temporada',
        steps: [
          {
            title: 'O ranking',
            text: [
              'Em Rankings, toque em Novo Ranking: pontos por colocação (tabela) ou por fórmula, e quantos piores resultados descartar.',
              'Escolha o ranking ao criar cada torneio: a classificação se atualiza sozinha com os resultados.',
            ],
            feature: 'Rankings',
            image: 'ranking-temporada',
            imageAlt: 'Ranking Temporada 2026 com a classificação, os pontos e os classificados para a Mesa Final',
          },
          {
            title: 'Mande o link no grupo',
            text: [
              'Toque no ícone de link para copiar o endereço público do ranking e mande no WhatsApp. Qualquer pessoa vê a classificação e o histórico de cada jogador, sem login.',
            ],
            feature: 'Rankings',
            image: 'ranking-publico',
            imageAlt: 'Página pública do ranking no celular, com a classificação e a foto de cada jogador',
          },
        ],
      },
      // SPEC-20261210-1358: final da temporada — a caixinha do ranking vira a premiação do torneio final
      {
        id: 'final-da-temporada',
        title: 'Final da temporada',
        steps: [
          {
            title: 'Marque o torneio como final',
            text: [
              'Crie (ou edite) o torneio que fecha a temporada, escolha o ranking e, no cartão Final da temporada, marque Este torneio é o final da temporada. Ao salvar, a caixinha do ranking — tudo o que as etapas acumularam — vai para a premiação deste torneio e o ranking fica em R$ 0,00.',
              'Escolha quem joga: Todos do clube ou Só o Top N do ranking (informe quantos). E se o final conta pontos no ranking — por padrão não conta: a temporada já terminou e o final é o prêmio dela.',
            ],
            tip: 'Um ranking tem um final só, e o final não acumula para a própria caixinha. Desmarcar ou cancelar o final devolve o valor ao ranking.',
            feature: 'Rankings',
            image: 'final-formulario',
            imageAlt: 'Cartão Final da temporada no formulário do torneio: a caixa marcada, a prévia da caixinha do ranking, as opções Todos do clube e Só o Top N e o campo Quantos classificados',
          },
          {
            title: 'A premiação já nasce com a caixinha',
            text: [
              'O painel ganha o selo Final da temporada e a Composição da premiação: caixinha do ranking + inscrições do próprio final (buy-ins, rebuys e add-ons) − despesas (custos) = premiação do final. A aba Financeiro mostra a mesma composição; o telão, o telão no celular e a área do jogador mostram a premiação total e, embaixo, "caixinha R$ X".',
              'Se uma etapa da temporada terminar depois de o final ser marcado, o ranking acumula de novo: o painel avisa "R$ X novos no acumulado" com o botão Trazer para o final, que soma o valor à premiação.',
            ],
            feature: 'Rankings',
            image: 'final-painel',
            imageAlt: 'Painel do final no celular: selo Final da temporada · Temporada 2026 e a composição da premiação com a caixinha do ranking e o total',
          },
          {
            title: 'Só o Top N? Quem está fora pede confirmação',
            text: [
              'Com o final só para o Top N, inscrever alguém que está fora da classificação do ranking — no painel, no terminal do dealer ou pela fila Reservas — abre a pergunta "fora do Top N — inscrever mesmo assim?". É home game: você decide na hora.',
              'Quem joga a temporada recebe o aviso de que o final foi marcado e, com Top N, os classificados recebem "Você está classificado para o final" (também quando entram na lista ao terminar uma etapa).',
            ],
            feature: 'Rankings',
          },
          {
            title: 'O final fecha a temporada',
            text: [
              'A página do ranking (e a pública) mostra o final em destaque e "Acumulado transferido para o final em <data>". Quando o final termina, a temporada encerra: o ranking mostra "Temporada encerrada em <data> — final: <torneio>", não aceita torneio novo e só tem nome e descrição editáveis. Desfazer a última eliminação do final reabre a temporada.',
            ],
            feature: 'Rankings',
            image: 'final-ranking',
            imageAlt: 'Página do ranking no celular com o final da temporada em destaque, a data e o acumulado transferido para o final',
          },
          // SPEC-20261210-1359: satélite — torneio classificatório que manda dinheiro para a premiação do final
          {
            title: 'Satélites: torneios que mandam dinheiro para o final',
            text: [
              'Ao longo da temporada, marque torneios como satélite do final: no formulário, com o final já marcado, o cartão Satélite do final tem a caixa Este torneio é satélite do final da temporada. Escolha o final que recebe e quanto vai para ele — um percentual do pool líquido (receita − staff − custos − bounties, arredondado a múltiplo de R$ 10, como o acumulado do ranking) ou um valor fixo.',
              'O aporte vira o custo automático "Aporte para o final" na aba Custos do satélite (não se edita nem se exclui ali — mude no formulário) e sai da premiação dele; o painel mostra o selo Satélite do final e o aporte previsto, recalculado com as inscrições e os custos. Quando o satélite é finalizado, o valor entra na premiação do final: a composição ganha a linha Aportes de satélites e a lista Satélites (previsto ou enviado, com a data), e o telão, o telão no celular e a área do jogador mostram "satélites R$ Z". Os inscritos do final com conta recebem o aviso "<satélite> enviou R$ Z para o final".',
            ],
            tip: 'Um final pode ter vários satélites; um satélite não é final nem tem satélites. Cancelar o satélite ou desfazer a última eliminação dele devolve o aporte. O final já finalizado não recebe mais: edite o satélite antes de finalizá-lo (tire o vínculo ou escolha outro final). Só quem gerencia o home game marca ou desmarca satélites.',
            feature: 'Rankings',
            image: 'satelite-formulario',
            imageAlt: 'Cartão Satélite do final no formulário do torneio: a caixa marcada, o final escolhido, as opções Percentual do pool líquido e Valor fixo, o campo do percentual e a prévia do aporte',
          },
          // SPEC-20261210-1400: bônus de fichas por posição no ranking
          {
            title: 'Bônus de fichas por posição no ranking',
            text: [
              'No cartão Final da temporada, marque Bônus de fichas por posição no ranking e preencha a tabela como a de pontos do ranking: posição no ranking e fichas a mais (a sugestão vem com 1º 5.000, 2º 3.000 e 3º 1.000; Adicionar posição cria a linha seguinte). Quem está na classificação do ranking começa o final com o stack inicial mais o bônus da posição dele — a classificação é a de agora, a mesma do Top N, lida na hora da inscrição.',
              'A inscrição (painel, terminal, lote ou fila Reservas) já traz o bônus: o card do jogador e a Ficha mostram "+5.000 fichas (1º da temporada)", o telão e o telão no celular somam o bônus nas Fichas em jogo e na Média, e o jogador vê "Bônus de fichas +5.000 · 1º da temporada" na área dele. Desfazer a inscrição tira o bônus junto. Quem está fora da tabela ou fora da classificação não ganha bônus.',
              'Para ajustar o bônus de um jogador (um empate que você decidiu de outro jeito, alguém que chegou atrasado), abra a Ficha dele na aba Jogadores e use Ajustar › Salvar no bloco Bônus de fichas: o novo valor vale na hora e fica no histórico ("Bônus de fichas de Ana: 5.000 → 2.000").',
            ],
            tip: 'Só quem gerencia o home game liga a tabela e ajusta o bônus. Bônus de fichas é só do final da temporada: torneio comum e satélite não têm.',
            feature: 'Rankings',
            image: 'final-bonus-fichas',
            imageAlt: 'Cartão Final da temporada no formulário do torneio com a caixa Bônus de fichas por posição no ranking marcada e a tabela: posições 1, 2 e 3 com 5.000, 3.000 e 1.000 fichas a mais e o botão Adicionar posição',
          },
          // SPEC-20261210-1400: vagas de satélite — a entrada paga no final
          {
            title: 'Vagas de satélite: a entrada paga no final',
            text: [
              'Além (ou em vez) do aporte em dinheiro, o satélite pode dar vagas no final: no cartão Satélite do final, preencha Vagas no final com quantos primeiros ganham a entrada. Cada vaga custa o buy-in do final e entra no custo "Aporte para o final" do satélite junto com o dinheiro (a vaga só conta para quem está inscrito: 3 vagas com 2 jogadores valem 2). Com vagas, o aporte em dinheiro fica opcional.',
              'Quando o satélite é finalizado, os N primeiros ganham uma reserva aprovada no final — com conta ou sem (vale pelo jogador do clube) —, que aparece na fila Reservas do final como "Vaga pelo satélite <nome> · buy-in de R$ X pago"; quem tem conta recebe o aviso "Vaga no final". Só o dinheiro do aporte vai para a premiação do final na hora; o das vagas fica reservado e aparece na Composição da premiação como "Vagas de satélite reservadas: N × R$ X", fora do total.',
              'No dia, toque em Inscrever na fila Reservas: a inscrição nasce com o buy-in pago pelo satélite (forma "Vaga de satélite" no Financeiro, sem dívida) e o valor entra na premiação do final como qualquer buy-in. Vaga que não for usada — reserva removida, cancelada pela pessoa ou final finalizado sem a inscrição — vira prêmio do final, uma vez só, com registro no histórico.',
            ],
            tip: 'Desfazer a última eliminação do satélite ou cancelá-lo antes de qualquer vaga ser usada tira as reservas do final e devolve o dinheiro; com uma vaga já usada, o sistema recusa — desfaça a inscrição no final antes. O buy-in pago pela vaga não se estorna: para devolver a vaga à fila, desfaça (ou exclua) a inscrição.',
            feature: 'Rankings',
            image: 'satelite-vagas',
            imageAlt: 'Cartão Satélite do final no formulário do torneio com o campo Vagas no final preenchido com 2, o aporte em dinheiro opcional e a prévia: R$ 50,00 fixos vão para a premiação do final e os 2 primeiros ganham a vaga no final',
          },
        ],
      },
      // SPEC-20261108-1639: torneio público, link de divulgação, pedidos de vaga, reservas e lista de espera
      {
        id: 'torneio-publico',
        title: 'Torneio público: divulgue e aprove pedidos de vaga',
        steps: [
          {
            title: 'Marque "Torneio público"',
            text: [
              'No formulário do torneio, o cartão Divulgação tem a caixa Torneio público. Marcada, o torneio ganha uma página aberta (/t/…) que qualquer pessoa lê sem login e passa a aparecer em Torneios perto de mim para quem está por perto. Escreva uma descrição para quem é de fora (como é o jogo, regras da casa, o que levar), diga quantas vagas há (opcional) e, se quiser, libere o seu WhatsApp na página — isso também exige "Mostrar meu WhatsApp aos jogadores" em Meu perfil › Privacidade.',
              'A página mostra o clube, o bairro e a cidade, a data, o buy-in, rebuy e add-on, o formato, a estrutura resumida, a premiação prevista, as vagas e quem organiza. A rua, o número e o CEP só aparecem para quem tiver a vaga aprovada.',
            ],
            tip: 'Em todos os planos. Para despublicar, desmarque a caixa: o link deixa de abrir e, se publicar de novo, volta o mesmo endereço.',
            image: 'divulgar-torneio',
            imageAlt: 'Janela Divulgar torneio no celular: a caixa Torneio público marcada, a descrição, as vagas, o WhatsApp e o link público com Copiar e Compartilhar',
          },
          {
            title: 'Compartilhe o link',
            text: [
              'No painel, o botão Divulgar abre a mesma janela com o link /t/… pronto: Copiar, Compartilhar (a folha do celular ou o WhatsApp) e Abrir. Mande no grupo, em stories ou para quem perguntar — quem abrir vê tudo que é público e pede a vaga dali mesmo.',
            ],
          },
          {
            title: 'Aprove os pedidos de vaga',
            text: [
              'Quem quer jogar toca em Quero participar na página e manda um recado. O pedido chega no sino, no topo do painel do torneio e no Início ("N pedidos de vaga"), com o nome, a foto e o recado da pessoa. Aprovar reserva a vaga: o jogador é criado no seu clube com o nome, o apelido e o e-mail da conta, já vinculado a ela — nada de inscrição nem de dinheiro ainda. Recusar encerra o pedido (a pessoa não pede de novo nesse torneio). Conversar abre uma conversa só entre vocês, enquanto o pedido existir.',
            ],
            image: 'pedidos-de-vaga',
            imageAlt: 'Seção Pedidos de vaga no Início, no celular, com o cartão de quem pediu, o recado e os botões Aprovar, Recusar e Conversar',
          },
          {
            title: 'A fila Reservas',
            text: [
              'Na aba Jogadores (e na tela Jogadores do terminal do dealer) as vagas aprovadas ficam na fila Reservas, acima dos jogadores. Quando a pessoa chegar, toque em Inscrever: é a inscrição normal, com mesa e lugar, e a reserva sai da fila. Remover reserva devolve a vaga (a pessoa é avisada e pode pedir de novo). Quem foi aprovado vê o endereço completo e o Como chegar em Meus torneios e recebe um lembrete no dia; quando o torneio começa, recebe o aviso junto com os inscritos.',
              // SPEC-20261210-1400
              'No final da temporada, a fila também recebe as vagas dadas pelos satélites ("Vaga pelo satélite <nome> · buy-in pago"): o Inscrever é o mesmo, mas o buy-in já nasce pago pelo satélite. Veja Vagas de satélite na seção Final da temporada.',
            ],
            tip: 'Com as vagas esgotadas, aprovar põe o pedido na lista de espera, em ordem; quando uma reserva é removida ou cancelada, o primeiro da fila sobe sozinho e é avisado.',
            image: 'fila-reservas',
            imageAlt: 'Aba Jogadores do painel no celular com a fila Reservas acima dos jogadores: um jogador reservado com os botões Conversar, Remover e Inscrever',
          },
        ],
      },
    ],
  },

  // ================================================================================= 4. telão
  {
    slug: 'telao-na-tv',
    title: 'Telão na TV',
    summary: 'Relógio, blinds, jogadores, PIX e premiação na TV da sala, sem login e sem instalar nada.',
    intro: `A TV não precisa de conta nem de aplicativo: basta o navegador. Abra ${TV} e leia o QR com o celular.`,
    icon: 'telao',
    description:
      'Como ligar o telão do torneio na TV: abrir pktv.com.br, ler o QR com o celular, escolher o torneio e deixar em tela cheia.',
    sections: [
      {
        id: 'ligar',
        title: 'Ligar o telão',
        steps: [
          {
            title: 'Abra o endereço na TV',
            text: [
              `No navegador da smart TV (ou de um TV box ou notebook ligado nela), abra ${TV} (ou ${TV_ALT}). Aparecem um QR e um código.`,
            ],
            image: 'tv-aguardando',
            imageAlt: 'TV mostrando o QR grande, o código de pareamento e o passo a passo Como usar na TV',
          },
          {
            title: 'Leia o QR com o celular',
            text: [
              'Aponte a câmera do celular para o QR, entre com a sua conta se pedir e escolha o torneio.',
              'Sem câmera? Abra pokerdagalera.com.br/parear no celular e digite o código da TV.',
            ],
            image: 'parear-celular',
            imageAlt: 'Celular na tela Conectar TV, perguntando qual torneio a TV deve mostrar',
          },
          {
            title: 'A TV troca sozinha',
            text: [
              'O telão mostra o relógio, os blinds e o próximo nível, os jogadores por mesa com quem já pagou, o PIX do dia com QR e a premiação. Com timebank no torneio, cada jogador tem ao lado do nome um relógio com quantos timebanks ainda tem.',
              'Pressione F (ou use o modo tela cheia da TV) para ocupar a tela inteira.',
            ],
            tip: 'No Mesa, o telão mostra o relógio, os jogadores e os eliminados.',
            image: 'tv-telao',
            imageAlt: 'Telão do torneio na TV: relógio grande, blinds, jogadores por mesa com o relógio e os timebanks de cada um, PIX com QR, premiação e o botão Ativar som no alto',
          },
          {
            title: 'Som quando o nível muda',
            text: [
              'A TV toca um aviso quando os blinds sobem (três notas subindo) e quando começa o intervalo (duas notas). O navegador só libera o som depois de um toque, clique ou tecla: até lá, o botão Ativar som fica no alto, ao lado do Voltar.',
              'Clique nele, toque na tela ou aperte uma tecla (o F da tela cheia também vale): um aviso curto confirma. Depois, o alto-falante no mesmo lugar liga e desliga o som desta TV.',
            ],
            tip: 'Ligue o volume da TV. Se a página for recarregada, o Ativar som volta até o próximo toque ou tecla.',
            see: { slug: 'terminal-do-dealer', label: 'O mesmo aviso no terminal e no telão do celular' },
          },
          {
            title: 'Troque de torneio',
            text: [
              'Use o QR pequeno no canto do telão (Trocar torneio) para escolher outro torneio pelo celular, sem mexer na TV.',
            ],
          },
        ],
      },
    ],
  },

  // ================================================================================= 5. para quem joga (SPEC-20261029-1726)
  {
    slug: 'para-quem-joga',
    title: 'Para quem joga',
    summary: 'Seus torneios em qualquer clube: ranking, mesa, timebank, quanto deve e o relógio ao vivo no celular — os torneios públicos perto de você e o pedido de vaga, o cartão de resultado, o perfil público, os amigos e as mensagens.',
    intro:
      'Não organiza nada? A conta também serve para quem só joga: leia o convite do torneio na mesa e diga "sou eu" (ou peça ao organizador para cadastrar o seu e-mail), encontre torneios públicos perto de você e peça vaga — os seus torneios aparecem sozinhos.',
    icon: 'jogador',
    description:
      'Como o jogador acompanha os próprios torneios: criar a conta e se vincular, encontrar torneios públicos perto de si e pedir vaga, ver rebuys, quanto deve e prêmios, a classificação dos rankings em que joga, o terminal ao vivo (relógio em tempo real, mesa, timebank, bolha), o cartão de resultado, o perfil público, os amigos, as mensagens, a denúncia e o bloqueio.',
    sections: [
      {
        id: 'conta',
        title: 'Sua conta de jogador',
        steps: [
          {
            title: 'Crie a conta grátis',
            text: [
              'Em pokerdagalera.com.br, toque em Entrar e depois em Criar conta (ou use Continuar com o Google). Toda conta começa no plano Mesa, grátis, e o plano não muda nada do que você vê como jogador.',
            ],
            see: { slug: 'criando-seu-home-game', label: 'Criar a conta, passo a passo' },
          },
          {
            title: 'Peça ao organizador para cadastrar o seu e-mail',
            text: [
              'O organizador cadastra você como jogador no clube dele. Quando o e-mail do cadastro é o mesmo da sua conta (já confirmado), os dois ficam ligados: os torneios desse clube passam a aparecer para você, inclusive os antigos.',
              'Joga em mais de um clube? Peça o mesmo para cada organizador: tudo aparece junto, na mesma conta.',
            ],
            tip: 'Enquanto a sua conta não está ligada a nenhum clube, o Início e Meus torneios mostram "Você joga em algum clube?", com o e-mail da sua conta e o caminho do convite (Vincular-me a um clube).',
          },
          {
            title: 'Sua foto vale em todos os clubes',
            text: [
              'A foto da sua conta (Meu perfil) passa a ser a foto do jogador nos clubes onde o seu e-mail está cadastrado: no painel, no terminal do dealer e no telão.',
            ],
          },
        ],
      },
      {
        id: 'convite',
        title: 'Entre com o convite do torneio',
        steps: [
          {
            title: 'Leia o QR Convidar jogadores',
            text: [
              'Na mesa, o organizador abre Convidar jogadores (no painel ou no terminal do dealer) e mostra um QR. Leia com a câmera do celular — ou abra o link que ele mandou. A página mostra o torneio, o clube e a lista Quem é você?: os inscritos que ainda não têm conta, só com o apelido e a foto.',
              'Já tem conta e não está na mesa? Em Meus torneios, toque em Vincular-me a um clube e digite o código de 8 letras do convite (também vale colar o link).',
            ],
            image: 'jogador-convite',
            imageAlt: 'Página Entrar no torneio no celular: o torneio, o clube e a lista Quem é você? com um botão Sou eu ao lado de cada inscrito',
          },
          {
            title: 'Entre (ou crie a conta) e toque em Sou eu',
            text: [
              'Sem conta? Toque em Criar conta: depois de confirmar o e-mail você volta para esta página. Logado, toque em Sou eu ao lado do seu nome. Não se achou? Toque em Não estou na lista: o organizador recebe o aviso com o seu e-mail para cadastrar você.',
              'A página fica aguardando o organizador aprovar. Pode fechar: você recebe o aviso no sino quando ele responder. O pedido vale por 24 horas.',
            ],
            image: 'jogador-convite-aguardando',
            imageAlt: 'Página do convite depois do Sou eu: Aguardando o organizador aprovar, com o jogador escolhido',
          },
          {
            title: 'Aprovado, seus torneios aparecem',
            text: [
              'Quando o organizador aprova, a sua conta fica ligada ao jogador: os torneios desse clube aparecem em Meus torneios (inclusive os antigos), a sua foto passa a valer lá e o e-mail da conta vai para o seu cadastro no clube.',
              'Recusado? Confira na lista quem você é e peça de novo, ou fale com o organizador.',
            ],
            tip: 'O convite não inscreve ninguém: quem põe você no torneio continua sendo o organizador. Ele só confirma que aquele jogador é você.',
          },
        ],
      },
      // SPEC-20261108-1639: torneios públicos perto de mim e pedido de vaga
      {
        id: 'torneios-perto',
        title: 'Encontre torneios perto de você e peça vaga',
        steps: [
          {
            title: 'Torneios perto de mim',
            text: [
              'No menu, Torneios perto lista os torneios públicos de hoje em diante num raio de 30 km da cidade do seu perfil (Meu perfil › cidade e UF) — toque em Ampliar para 100 km se não houver nada por perto. Prefere a sua posição de agora? Toque em Usar minha localização: o navegador pergunta uma vez, a posição serve só para aquela busca e não é guardada.',
              'Filtre por buy-in máximo, dia da semana e formato (Normal ou Knockout). Cada cartão traz o clube, o bairro e a cidade, a distância, a data, o buy-in e as vagas; os torneios dos clubes em que você já joga vêm marcados "seu clube". O Início também mostra os 3 próximos.',
            ],
            image: 'torneios-perto',
            imageAlt: 'Tela Torneios perto de mim no celular: a origem (cidade do perfil), os filtros e a lista de torneios com a distância em km',
          },
          {
            title: 'A página do torneio',
            text: [
              'Tocar num torneio abre a página pública dele (o mesmo link que o organizador compartilha): clube, bairro e cidade, data e hora, buy-in, rebuy e add-on, formato, estrutura, premiação prevista, vagas e quem organiza. Ver a distância até aqui usa a sua localização só nesse momento. O endereço completo não aparece: ele é liberado para quem tem a vaga aprovada.',
            ],
            image: 'torneio-publico',
            imageAlt: 'Página pública de um torneio no celular, com clube, bairro e cidade, data, valores, premiação prevista, vagas e o botão Quero participar',
          },
          {
            title: 'Peça a vaga',
            text: [
              'Toque em Quero participar, escreva um recado se quiser (até 500 caracteres) e envie. Sem conta? Entre ou crie uma grátis: você volta para a página em seguida. O pedido vai para o organizador; você acompanha em Meus torneios › Próximos e recebe o aviso no sino quando ele responder. Pode cancelar quando quiser; recusado, não dá para pedir de novo nesse torneio.',
            ],
            bullets: [
              'Vagas esgotadas? Aprovar coloca você na lista de espera, com a sua posição; se alguém desistir, você sobe sozinho e é avisado.',
              'Pelo pedido, você e o organizador podem Conversar por mensagens, sem precisar ser amigos.',
            ],
            image: 'pedir-vaga',
            imageAlt: 'Diálogo Pedir vaga no celular, com o recado para o organizador e o botão Enviar pedido',
          },
          {
            title: 'Aprovado: endereço completo e Como chegar',
            text: [
              'Com a vaga reservada, o torneio aparece em Meus torneios › Próximos com o endereço completo e o botão Como chegar (abre o mapa). No dia, você recebe um lembrete; quando o torneio começa, o aviso de "começou". Na mesa, o organizador toca em Inscrever na fila Reservas e você passa a acompanhar o torneio como qualquer inscrito.',
            ],
            image: 'proximos-como-chegar',
            imageAlt: 'Meus torneios no celular com a seção Próximos: um torneio com Vaga reservada, o endereço completo e os botões Como chegar e Conversar',
          },
        ],
      },
      {
        id: 'meus-torneios',
        title: 'Os seus torneios',
        steps: [
          {
            title: 'Como jogador, no Início',
            text: [
              'O Início mostra quantos torneios você jogou, as vitórias, quantas vezes ficou na premiação e quanto ainda está em aberto, com os 5 últimos torneios.',
              'O torneio que está acontecendo agora aparece em Agora: toque nele (ou em Acompanhar) para ver o relógio e a sua ficha.',
              'Logo abaixo dos números, Nos rankings mostra a sua posição em cada ranking de que você participa (toque para ver a classificação) e Próximo torneio, o próximo jogo agendado nos clubes onde você joga: data, hora, buy-in, estrutura e o bairro.',
            ],
            image: 'jogador-inicio',
            imageAlt: 'Início do jogador no celular: os números em Como jogador, a posição no ranking e o próximo torneio',
          },
          {
            title: 'Meus torneios',
            text: [
              'Em Ver todos (ou Meus torneios, no menu) ficam todos os torneios em que você jogou, do mais novo para o mais antigo, com o clube, a data, a posição, os rebuys, os add-ons, quanto deve, o prêmio e os bounties.',
              'Joga em mais de um clube? Escolha o clube no filtro Onde.',
            ],
            bullets: [
              'Os números são os mesmos que o organizador vê na aba Pagamentos.',
              'Quanto deve só aparece quando o organizador controla os pagamentos pelo sistema.',
              'No torneio de ranking que já terminou, a linha mostra os pontos que você fez e a sua posição no ranking logo depois dele; se houve eliminação registrada, quem você eliminou e quem eliminou você.',
            ],
            image: 'jogador-meus-torneios',
            imageAlt: 'Lista Meus torneios no celular, com o torneio de hoje ao vivo e os torneios encerrados',
          },
        ],
      },
      {
        id: 'rankings',
        title: 'Seus rankings',
        steps: [
          {
            title: 'Meus rankings',
            text: [
              'Em Meus rankings (no menu, ou tocando na sua posição no Início) fica a classificação completa de cada ranking de que você participa: apelido, foto e pontos de todo mundo, como na página pública do ranking, com a sua linha em destaque.',
              'Quando a classificação é longa, a tela mostra o topo e a sua vizinhança; Ver todos abre o resto. Página pública abre o link do ranking para compartilhar.',
            ],
            bullets: [
              'Você só vê os rankings dos clubes em que o organizador inscreveu você em algum torneio deles.',
              'O cálculo é o mesmo do organizador: a mesma tabela ou fórmula, o mesmo descarte.',
            ],
            image: 'jogador-meus-rankings',
            imageAlt: 'Meus rankings no celular: a classificação da Temporada 2026 com a linha do jogador em destaque e os pontos por etapa',
          },
          {
            title: 'Seus pontos por etapa',
            text: [
              'Toque em Meus pontos por etapa: cada torneio do ranking com a sua posição e os pontos — Contou, Descartado (riscado, quando o ranking descarta os piores resultados) ou Falta (não jogou).',
            ],
          },
          // SPEC-20261210-1358: final da temporada visto por quem joga
          {
            title: 'Final da temporada',
            text: [
              'Quando o organizador marca o final da temporada do ranking, você recebe o aviso no sino; se o final é só para o Top N e você está classificado, chega também "Você está classificado para o final" (e, se você entrar na lista ao terminar uma etapa, o aviso vem na hora).',
              'A caixinha do ranking vira a premiação do final: a página do ranking mostra "Acumulado transferido para o final" e, ao acompanhar o final, a premiação aparece com "caixinha R$ X" embaixo. Quando o final termina, a temporada aparece como encerrada.',
              // SPEC-20261210-1359
              'Torneios marcados como satélite do final mostram o selo "Satélite do final <nome>": uma parte do que eles arrecadam vai para a premiação do final quando terminam, e aí a premiação do final aparece com "satélites R$ Z" embaixo. Se você está inscrito no final, recebe o aviso "<satélite> enviou R$ Z para o final".',
              // SPEC-20261210-1400
              'Se o final dá bônus de fichas por posição no ranking, a sua ficha no final mostra "Bônus de fichas +5.000 · 1º da temporada": você começa com o stack inicial mais esse bônus (ele já entra nas fichas em jogo do telão). Se um satélite dá vagas e você fica entre os primeiros, ganha a reserva no final com o buy-in pago pelo satélite — com conta, chega o aviso "Vaga no final <nome>" e o torneio aparece em Meus torneios › Próximos como Vaga reservada; no dia, o organizador toca em Inscrever e você entra sem dever o buy-in.',
            ],
          },
        ],
      },
      {
        id: 'ao-vivo',
        title: 'Acompanhe o torneio',
        steps: [
          {
            title: 'O relógio no seu celular, em tempo real',
            text: [
              'Toque em Acompanhar (ou no torneio, em Meus torneios): o relógio do telão aparece no celular, com o nível, os blinds, o próximo nível, o próximo intervalo, quantos ainda jogam e a premiação.',
              'Com o selo Tempo real, a tela acompanha o organizador na hora: pausa, troca de nível, eliminação, rebuy e mudança de mesa chegam em segundos (e, se a conexão cair, ela continua consultando sozinha). Pagamentos registrados aparecem em alguns segundos.',
              'Toque em Ativar som para o celular avisar quando o nível muda (blinds subiram ou intervalo), como no telão. A escolha fica guardada no aparelho.',
            ],
            image: 'jogador-ao-vivo',
            imageAlt: 'Torneio ao vivo no celular do jogador: selo Tempo real, botão de som, relógio grande, nível 4, blinds e quantos ainda jogam',
          },
          {
            title: 'Minha ficha e o PIX',
            text: [
              'Logo abaixo, a sua ficha: mesa e lugar, rebuys, add-ons, timebanks que ainda tem (no torneio com timebank), bounty (no torneio com bounty), o total, quanto já pagou e quanto deve. Quando você sai, aparece a sua posição, quem eliminou você e quem você eliminou.',
              'Quando o dealer registra um timebank seu, aparece Você está no tempo com a contagem.',
              'Com o PIX do torneio cadastrado, dá para copiar a chave ou o PIX copia e cola já com o valor que falta e pagar pelo app do banco.',
            ],
            tip: 'O pagamento continua com o organizador: o valor só muda aqui quando ele registrar que recebeu.',
            image: 'jogador-ficha',
            imageAlt: 'Minha ficha no celular: mesa e lugar, 1 rebuy, timebanks, deve R$ 100,00 e o PIX do torneio para copiar',
          },
          {
            title: 'Sua mesa e a bolha',
            text: [
              'A sua mesa aparece com todos os lugares: quem está em cada um (apelido e foto), quem está à sua esquerda e à sua direita e os lugares livres. Se o dealer mudar você de mesa ou de lugar, a tela avisa na hora ("Você foi para a Mesa 2, lugar 5").',
              'Em Premiação, quantos ainda precisam sair para todo mundo que sobrar estar na premiação e quanto paga cada posição — a premiação confirmada pelo organizador ou, antes disso, a previsão sobre o prize pool de agora.',
            ],
            bullets: [
              'A mesa e a premiação dependem do plano do organizador (mesas e premiação).',
              'Precisa falar com quem organiza? Chamar o organizador abre o WhatsApp dele com a mensagem pronta (quando ele tem WhatsApp cadastrado e ligou "Mostrar meu WhatsApp aos jogadores" em Meu perfil › Privacidade).',
            ],
            image: 'jogador-mesa',
            imageAlt: 'Mesa do jogador no celular: os 9 lugares com apelido e foto, o dele marcado como Você, e a premiação com quantos faltam para a bolha',
          },
          {
            title: 'Seus lançamentos',
            text: [
              'Em Meus lançamentos, a hora de cada coisa que aconteceu com você no torneio: a inscrição, cada rebuy e add-on, cada pagamento, o prêmio pago, os timebanks, as trocas de mesa e as eliminações. O que foi desfeito fica riscado.',
            ],
          },
          {
            title: 'Dos outros, só o que é público no clube',
            text: [
              'A área do jogador mostra só as suas inscrições e valores. Dos outros jogadores aparecem apenas o apelido e a foto — na mesa, no ranking e nas eliminações —, nunca quanto devem, pagaram ou ganharam.',
            ],
          },
        ],
      },
      {
        id: 'resultado',
        title: 'Depois do torneio',
        steps: [
          {
            title: 'Cartão de resultado',
            text: [
              'No torneio terminado, a tela mostra a sua posição, o prêmio, os pontos que você fez no ranking e a sua posição nele logo depois do torneio — e o Cartão de resultado: uma imagem pronta com o clube, o torneio, a data, a sua posição, o prêmio e as eliminações.',
              'Toque em Compartilhar para mandar pelo WhatsApp ou pelas redes (no celular) ou em Baixar imagem para salvar o PNG.',
            ],
            image: 'jogador-cartao',
            imageAlt: 'Cartão de resultado no celular: imagem marinho e dourada com 2º lugar, o prêmio e a marca Poker da Galera, com os botões Compartilhar e Baixar imagem',
          },
        ],
      },
      // SPEC-20261108-1636: perfil público e privacidade
      {
        id: 'perfil',
        title: 'Seu perfil público e a privacidade',
        steps: [
          {
            title: 'O seu perfil na rede',
            text: [
              'Toda conta tem um perfil em pokerdagalera.com.br/jogador/seu-apelido, que qualquer pessoa logada pode abrir: a sua foto, o apelido (ou só o primeiro nome), a cidade, a bio, os clubes que vocês têm em comum — com o link do ranking público de cada um — e os seus números da temporada: torneios, vitórias, vezes na premiação e melhor posição, contados só dos torneios finalizados em que o organizador ligou o cadastro à sua conta.',
              'Nome completo, e-mail, WhatsApp e valores (prêmios, quanto deve) nunca aparecem para as outras pessoas.',
            ],
            image: 'jogador-perfil-publico',
            imageAlt: 'Perfil público de um jogador no celular: foto, apelido, @apelido, cidade, bio, os números da temporada e o clube em comum com o link do ranking',
          },
          {
            title: 'Apelido do perfil, cidade e bio',
            text: [
              'Em Meu perfil › Perfil público você escolhe o apelido do perfil (o endereço: letras minúsculas, números e hífen), a cidade e a UF e escreve uma bio curta. O apelido nasce do seu apelido ou primeiro nome; se trocar, o endereço antigo deixa de funcionar.',
              'Ver como os outros veem abre o seu perfil exatamente como um desconhecido vê.',
            ],
            tip: 'A cidade serve para "perto de mim": é ela que aproxima você dos torneios públicos da sua região, sem usar a localização do celular.',
            image: 'perfil-publico-editar',
            imageAlt: 'Seção Perfil público do Meu perfil, com o apelido do perfil, cidade, UF, bio e o botão Ver como os outros veem',
          },
          {
            title: 'Privacidade',
            text: [
              'Em Meu perfil › Privacidade estão os controles: quem vê o seu perfil completo (todo mundo logado, só amigos ou ninguém — neste caso só a foto e o apelido aparecem), aparecer em "Jogou com você", quem pode pedir amizade, quem pode mandar mensagem e, se você organiza torneios, mostrar o seu WhatsApp aos jogadores (o botão Chamar o organizador na área do jogador). "Quem pode me mandar mensagem" decide quem começa uma conversa com você: só amigos, ou também o dono e os administradores dos clubes em que você está cadastrado.',
            ],
            bullets: [
              'Padrões: perfil para todo mundo logado, "Jogou com você" ligado, pedido de amizade só de quem já jogou com você, mensagem só de amigos, WhatsApp escondido dos jogadores.',
              'Cada mudança salva na hora.',
            ],
            image: 'perfil-privacidade',
            imageAlt: 'Seção Privacidade do Meu perfil com os quatro controles: quem vê o perfil, aparecer em Jogou com você, quem pede amizade e quem manda mensagem',
          },
          {
            title: 'Jogou com você',
            text: [
              'No Início, o bloco Jogou com você lista quem jogou os mesmos torneios que você — com quantas vezes e a data da última —, cada um com o link para o perfil. Só aparece quem está com a opção ligada; desligando a sua, você some da lista dos outros e ela some para você.',
            ],
            image: 'inicio-jogou-com-voce',
            imageAlt: 'Bloco Jogou com você no Início do celular, com dois jogadores, quantos torneios jogaram juntos e a data do último',
          },
        ],
      },
      // SPEC-20261108-1637: amigos, pedidos e bloqueio
      {
        id: 'amigos',
        title: 'Amigos e bloqueio',
        steps: [
          {
            title: 'Adicione quem jogou com você',
            text: [
              'No perfil de um jogador (ou no cartão dele em Jogou com você, no Início) toque em Adicionar. O botão só aparece quando a privacidade da pessoa deixa: por padrão, cada um aceita pedido só de quem já jogou um torneio com ele — em Meu perfil › Privacidade você muda o seu para "qualquer pessoa" ou "ninguém".',
              'Enquanto a pessoa não responde, o botão vira Pedido enviado (toque para cancelar). Você pode ter até 20 pedidos aguardando ao mesmo tempo. Se vocês dois se pedirem, a amizade fecha na hora.',
            ],
            image: 'jogador-perfil-amizade',
            imageAlt: 'Perfil de um jogador no celular com o botão Adicionar e o menu de três pontos ao lado da foto e do apelido',
          },
          {
            title: 'Aceite ou recuse',
            text: [
              'Quem recebe o pedido vê no sino, no Início e em Amigos › Pedidos, e decide: Aceitar vira amigos dos dois lados (quem pediu é avisado); Recusar some em silêncio — a pessoa não é avisada e só pode pedir de novo depois de 30 dias.',
            ],
            bullets: [
              'Na aba Pedidos ficam também os que você enviou, com Cancelar pedido.',
              'Desfazer a amizade: no perfil do amigo, menu "⋯" › Desfazer amizade (ou o ícone no cartão da lista). Ninguém é avisado.',
            ],
            image: 'amigos-pedidos',
            imageAlt: 'Aba Pedidos da página Amigos no celular: um pedido recebido com os botões Aceitar e Recusar e um pedido enviado com Cancelar pedido',
          },
          {
            title: 'Sua lista de amigos',
            text: [
              'Em Amigos (menu lateral) ficam todos, com foto, apelido, cidade e o aviso Jogando agora quando o amigo está num torneio em andamento que você também pode acompanhar — do seu clube ou de um torneio em que você está inscrito. Toque no aviso para abrir a tela do torneio.',
              'Amigos veem o seu perfil completo mesmo na opção "só amigos", e aparecem como amigos em comum para quem abre o seu perfil.',
            ],
            image: 'amigos-lista',
            imageAlt: 'Aba Amigos no celular com um amigo e o aviso verde Jogando agora com o nome do torneio e do clube',
          },
          {
            title: 'Bloquear alguém',
            text: [
              'No perfil da pessoa, menu "⋯" › Bloquear. Vocês deixam de ver o perfil um do outro, a amizade e os pedidos entre vocês somem e ela sai do seu Jogou com você. A pessoa não é avisada.',
              'Só quem bloqueou desbloqueia: em Meu perfil › Privacidade › Bloqueados, toque em Desbloquear. Depois disso vocês voltam a ser desconhecidos (sem amizade nem pedido).',
            ],
            image: 'perfil-bloqueados',
            imageAlt: 'Lista Bloqueados na seção Privacidade do Meu perfil, com um jogador e o botão Desbloquear',
          },
        ],
      },
      // SPEC-20261108-1638: mensagens 1 para 1, denúncia e a tela de denúncias da Administração
      {
        id: 'mensagens',
        title: 'Mensagens',
        steps: [
          {
            title: 'Converse com os seus amigos',
            text: [
              'Em Mensagens (o envelope no topo ou o item do menu) ficam as suas conversas, da mais recente, com a última mensagem e quantas ainda não leu. Para começar uma, abra o perfil de um amigo e toque em Enviar mensagem — ou use o balãozinho no cartão dele em Amigos. Cada conversa é só entre vocês dois.',
              'Por padrão só amigos podem te chamar. Em Meu perfil › Privacidade você pode liberar também o dono e os administradores dos clubes em que está cadastrado como jogador — útil para o organizador combinar a mesa com você.',
            ],
            tip: 'Mensagem nova com a conversa fechada vira aviso no sino (um por conversa) e entra no e-mail resumo; o envelope e o título da aba mostram quantas conversas têm algo por ler.',
            image: 'mensagens-lista',
            imageAlt: 'Tela Mensagens no celular: três conversas, a primeira com duas mensagens não lidas em destaque',
          },
          {
            title: 'A conversa',
            text: [
              'As suas mensagens ficam à direita, em azul; as da outra pessoa à esquerda. Um ✓ quer dizer enviada e ✓✓ que a pessoa leu. Enquanto ela escreve aparece "digitando…". No computador, Enter envia e Shift+Enter quebra a linha; no celular, use o botão.',
              'Links http e https viram clicáveis. Rolar para cima carrega as mensagens anteriores. Para apagar uma mensagem sua, toque nos três pontos ao lado dela e em Apagar mensagem: ela vira "Mensagem apagada" para os dois (a pessoa pode já ter lido).',
            ],
            bullets: [
              'Limites contra spam: até 60 mensagens por hora e 20 conversas novas por dia por conta — passou, o site avisa quanto esperar.',
              'Texto puro, até 2.000 caracteres; sem fotos ou áudio por enquanto.',
            ],
            image: 'mensagens-conversa',
            imageAlt: 'Conversa no celular com bolhas azuis e brancas, um link, uma mensagem apagada, o ✓✓ de lida e o aviso digitando',
          },
          {
            title: 'Denuncie ou bloqueie',
            text: [
              'Recebeu spam, golpe ou ofensa? Toque nos três pontos da mensagem e em Denunciar: escolha o motivo, conte o que houve se quiser e envie. Pelo menu "⋯" do topo você denuncia a conversa inteira (as últimas mensagens da pessoa vão juntas) ou a bloqueia: a conversa some para os dois e ninguém manda mais nada.',
              'A pessoa denunciada não é avisada. A Administração do Poker da Galera recebe uma cópia do texto denunciado e analisa.',
            ],
            image: 'mensagens-denunciar',
            imageAlt: 'Diálogo Denunciar mensagem no celular, com a lista de motivos e o campo de detalhes',
          },
          {
            title: 'Para quem administra o sistema: Denúncias',
            text: [
              'No menu Sistema › Denúncias, o administrador vê cada denúncia com o motivo, quem denunciou, o denunciado (com o link para a ficha da conta), a cópia do texto e os detalhes. Depois de analisar, Marcar como revisada tira a denúncia da lista de abertas; desativar uma conta continua sendo feito na ficha dela.',
            ],
            image: 'pc-admin-denuncias',
            imageAlt: 'Página Denúncias da Administração no computador, com uma denúncia aberta: motivo, quem denunciou, denunciado, o texto e o botão Marcar como revisada',
          },
        ],
      },
    ],
  },

  // ================================================================================= 6. planos
  {
    slug: 'planos',
    title: 'Planos',
    summary: 'Mesa grátis para começar; Clube e Liga para o jogo semanal. Como ver o seu plano e mudar.',
    intro: 'Comece grátis no Mesa e mude quando o jogo crescer. Nada se perde ao trocar de plano.',
    icon: 'planos',
    description:
      'Os planos Mesa, Clube e Liga: o que cada um libera, como ver o seu plano e como mudar.',
    showPlans: true,
    sections: [
      {
        id: 'meu-plano',
        title: 'O seu plano',
        steps: [
          {
            title: 'Mesa, Clube e Liga',
            text: [
              'No Mesa e no Clube a conta é o clube: um só, sem home game para criar ou trocar. Torneios, estruturas e jogadores ficam direto nela (no Clube, também rankings, membros e o nome do clube).',
              'Na Liga são até 3 home games: o da conta, que nunca é excluído, e mais 2 que você cria e exclui quando quiser.',
            ],
          },
          {
            title: 'Veja o plano e o uso',
            text: [
              'Toque em Meu plano (a coroa no topo). Aparecem o plano atual, o vencimento e o uso: torneios dos últimos 7 dias, membros e, na Liga, os home games.',
            ],
            image: 'meu-plano',
            imageAlt: 'Página Meu plano com o plano Clube, Falar com o suporte e o uso do plano',
          },
          {
            title: 'Mude de plano',
            text: [
              'Toque em Falar com o suporte: o WhatsApp abre com a mensagem pronta. Nesta fase, quem ativa o Clube e a Liga é o suporte.',
              'Se um recurso estiver com cadeado, o próprio sistema mostra a partir de qual plano ele fica liberado.',
            ],
          },
        ],
      },
    ],
  },
] as const satisfies readonly ManualModule[]

export type ManualSlug = (typeof MANUAL_MODULES)[number]['slug']

/** Módulo pelo slug (ou null) */
export function findManualModule(slug: string | null | undefined): ManualModule | null {
  return MANUAL_MODULES.find((m) => m.slug === slug) ?? null
}

/** Total de passos do módulo (para o card do índice) */
export function countSteps(module: ManualModule): number {
  return module.sections.reduce((n, s) => n + s.steps.length, 0)
}
