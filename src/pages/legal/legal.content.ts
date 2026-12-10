/**
 * Termos de uso e política de privacidade do Poker da Galera (SPEC-20261023-1207) — texto-base em português,
 * fonte ÚNICA de duas saídas:
 *   1. as páginas da SPA `/termos` e `/privacidade` (`TermsPage`/`PrivacyPage`, via `LegalDocumentView`);
 *   2. as versões estáticas `public/termos.html` e `public/privacidade.html`, servidas pelo nginx em
 *      `location = /termos` e `= /privacidade` para quem lê sem JavaScript (robô de verificação da marca do Google).
 *      Depois de mudar qualquer texto aqui, rode `node scripts/legal/build-legal-pages.mjs` (o modo `--check` do
 *      mesmo script acusa versão estática desatualizada).
 *
 * Este arquivo NÃO importa nada (o gerador lê o .ts direto pelo Node) e só usa sintaxe apagável de TypeScript.
 *
 * Formato: `LegalBlock` = parágrafo (string) ou lista (array de strings). Endereços de e-mail e URLs `https://`
 * dentro do texto viram link nas duas saídas.
 *
 * Revisão jurídica fica fora da SPEC (texto-base). Dados do responsável informados pelo usuário em 2026-10-23:
 * controlador pessoa física, sem CPF exibido; contato que recebe pelo Cloudflare Email Routing.
 */

export const LEGAL_INFO = {
  /** Controlador dos dados (LGPD art. 5º, VI) */
  controller: 'Rodrigo Oliveira Silva',
  /** Contato do controlador e do encarregado (= CONTACT_EMAIL de constants/contact.ts; conferido pelo script da SPEC) */
  email: 'contato@pokerdagalera.com.br',
  site: 'https://pokerdagalera.com.br',
  siteHost: 'pokerdagalera.com.br',
  /** Data da versão em vigor dos dois documentos */
  updatedAt: '10/12/2026',
} as const

/** Parágrafo (string) ou lista com marcadores (array). */
export type LegalBlock = string | readonly string[]

export interface LegalSection {
  /** Âncora da seção (id do <h2>) */
  id: string
  title: string
  blocks: readonly LegalBlock[]
}

export interface LegalDocument {
  /** Caminho público da página (também o nome do arquivo estático: /termos → public/termos.html) */
  path: '/termos' | '/privacidade'
  /** Título da página (h1) */
  title: string
  /** `document.title` e <title> da versão estática */
  pageTitle: string
  /** <meta name="description"> */
  description: string
  intro: readonly string[]
  sections: readonly LegalSection[]
}

const EMAIL = LEGAL_INFO.email

export const PRIVACY_DOC: LegalDocument = {
  path: '/privacidade',
  title: 'Política de privacidade',
  pageTitle: 'Política de privacidade — Poker da Galera',
  description:
    'Como o Poker da Galera coleta, usa, compartilha e protege dados pessoais, conforme a LGPD, e como pedir acesso, correção ou exclusão.',
  intro: [
    `Esta política explica quais dados pessoais o Poker da Galera (${LEGAL_INFO.siteHost}) coleta, para que usa, com quem compartilha e como você exerce os seus direitos, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD).`,
  ],
  sections: [
    {
      id: 'quem-somos',
      title: '1. Quem somos e quem responde pelos dados',
      blocks: [
        'O Poker da Galera é um serviço on-line para organizar home games de poker: relógio de blinds, telão na TV, inscrições, rebuys e add-ons, pagamentos registrados, premiação e ranking da temporada.',
        `O controlador dos dados pessoais é ${LEGAL_INFO.controller}, pessoa física responsável pelo Poker da Galera. O contato do controlador e do encarregado pelo tratamento de dados (LGPD, art. 41) é ${EMAIL}.`,
      ],
    },
    {
      id: 'dados-coletados',
      title: '2. Dados que coletamos',
      blocks: [
        [
          'Conta de quem se cadastra: nome, apelido, e-mail, WhatsApp (opcional), foto (opcional) e senha. A senha é guardada só como um resumo criptográfico (hash), nunca em texto.',
          'Perfil público do jogador: o apelido do perfil (o endereço /jogador/…, criado a partir do seu apelido ou primeiro nome e editável), a cidade e a UF (opcionais, informadas por você — não usamos a localização do navegador para isso), uma bio curta (opcional) e as suas escolhas de privacidade (quem vê o perfil, aparecer em “Jogou com você”, quem pode pedir amizade, quem pode mandar mensagem e mostrar o seu WhatsApp aos jogadores dos seus torneios e, quando você liberar na divulgação, na página pública de um torneio seu).',
          'Endereço do home game, informado pelo organizador: CEP, rua, número, complemento, bairro, cidade e UF, e as coordenadas (latitude e longitude) que calculamos a partir dele para medir distâncias e montar o “perto de mim”. O CEP é consultado no ViaCEP para preencher o endereço e o endereço é geocodificado no OpenStreetMap/Nominatim; os dois recebem só o endereço, nunca quem é o organizador.',
          'Notificações da conta: os avisos que mostramos no sino (torneio começou, resultado, lembrete do dia, pedidos de vínculo, pedidos e respostas de vaga, pedidos de amizade e mensagens), com a data em que você os leu, e as suas preferências de notificação.',
          'Pedidos de vaga em torneios públicos: o torneio, a sua conta, o recado que você escreveu ao organizador (opcional), o estado do pedido (aguardando, reservado, lista de espera, recusado ou cancelado), a posição na lista de espera e, na aprovação, o jogador criado no clube com o nome, o apelido e o e-mail da sua conta.',
          'Localização do navegador: na busca “Torneios perto de mim” e na página pública de um torneio, você pode tocar para usar a posição do seu aparelho. Ela é enviada só naquela consulta, para calcular a distância, e não é guardada nem no aparelho nem no servidor; sem ela, usamos a cidade e a UF do seu perfil (geocodificadas no OpenStreetMap/Nominatim, que recebe só o nome da cidade).',
          'Amigos e bloqueios: os pedidos de amizade que você envia e recebe (quem, quando e a resposta), a sua lista de amigos e as contas que você bloqueou, com a data de cada bloqueio.',
          'Mensagens: o texto das mensagens que você troca pelo site, com quem, quando foram enviadas e até quando cada um leu; as denúncias que você faz ou recebe (motivo, detalhes e uma cópia do texto denunciado no momento da denúncia).',
          'Entrada com o Google: quando você escolhe “Entrar com Google”, recebemos do Google o seu nome, e-mail, foto de perfil e o identificador da sua conta Google. Não recebemos a sua senha do Google nem acesso a outros dados da conta (como contatos, e-mails ou arquivos).',
          'Biometria (passkeys): ao ativar “Entrar com biometria”, o seu aparelho cria um par de chaves e guarda a chave privada protegida pela digital, pelo rosto ou pelo PIN do próprio aparelho — a biometria em si nunca sai dele nem chega até nós. No servidor ficam só a chave pública, um identificador da credencial, um contador de uso, o nome que você deu ao aparelho e as datas de cadastro e do último uso.',
          'Jogadores cadastrados pelo organizador: nome, apelido e, se o organizador preencher, WhatsApp, e-mail, foto, documento e observações; e os resultados nos torneios (inscrições, rebuys, add-ons, eliminações, colocação, prêmios e pagamentos registrados).',
          'Dados do jogo informados pelo organizador: nome e logo do home game, estruturas de blinds, valores, custos e a chave PIX que ele escolhe mostrar para receber os pagamentos.',
          'Dealer: o nome digitado ao pedir acesso ao terminal do dealer e um identificador gerado no próprio aparelho.',
          'TV pareada: um identificador aleatório do aparelho, sem dados pessoais.',
          'Registros de uso e segurança: data e hora, endereço IP e navegador ou aparelho das sessões e de ações importantes (login, troca de senha, mudança de plano, pagamentos), para proteger as contas e prevenir abuso.',
        ],
      ],
    },
    {
      id: 'finalidades',
      title: '3. Para que usamos',
      blocks: [
        [
          'Criar e manter a sua conta, permitir a entrada com senha, com o Google ou com a biometria do aparelho (passkey) e manter a sessão aberta nos seus aparelhos.',
          'Fazer o serviço funcionar: torneios, telão, terminal do dealer, pagamentos registrados, premiação e ranking.',
          'Enviar os e-mails do próprio serviço: confirmação de cadastro, redefinição de senha, avisos da conta e o resumo das notificações (no máximo um por hora, só com o que você ainda não viu no sino). Em Meu perfil › Notificações você desliga o resumo por e-mail ou escolhe quais categorias entram; os avisos de segurança da conta continuam. Não enviamos propaganda.',
          'Atender pedidos de suporte e ativar planos.',
          'Segurança: limitar tentativas de acesso, investigar abuso e cumprir obrigações legais.',
        ],
      ],
    },
    {
      id: 'base-legal',
      title: '4. Base legal',
      blocks: [
        [
          'Execução de contrato (LGPD, art. 7º, V): os dados da conta e do uso do serviço que você pediu.',
          'Legítimo interesse (art. 7º, IX): os registros de segurança e os dados dos jogadores cadastrados pelo organizador para organizar o jogo do grupo, sempre no limite do necessário.',
          'Consentimento (art. 7º, I): dados opcionais que você escolhe informar, como foto e WhatsApp, e a entrada com o Google. Você pode retirá-lo apagando a informação ou desconectando o Google no seu perfil.',
          'Cumprimento de obrigação legal (art. 7º, II): quando a lei ou uma autoridade exigir.',
        ],
      ],
    },
    {
      id: 'compartilhamento',
      title: '5. Quem vê e com quem compartilhamos',
      blocks: [
        [
          'O dono e os membros de cada home game veem os jogadores, torneios e valores daquele home game. O dealer autorizado vê os jogadores e os valores do torneio em que foi autorizado.',
          'O telão mostra, para quem estiver no local, o nome ou apelido, a foto e a situação dos jogadores do torneio. Cada ranking tem uma página pública (/r/…) que qualquer pessoa com o link pode abrir, com o nome ou apelido, a foto e os resultados dos jogadores daquele ranking.',
          'Jogador com conta: quando o organizador cadastra um jogador com o mesmo e-mail de uma conta confirmada do Poker da Galera, o cadastro fica ligado a essa conta (só o e-mail é usado para isso, sem CPF nem telefone). A foto da conta passa a aparecer no lugar da foto do cadastro em todos os home games em que a pessoa foi cadastrada com esse e-mail: no painel, no terminal do dealer e na página pública do ranking. Quem organiza um home game, ao digitar um e-mail no cadastro de um jogador, vê se existe conta confirmada com ele, com o nome, o apelido e a foto da conta. Você troca ou tira a foto em Meu perfil; ao excluir a conta, os cadastros deixam de ser ligados a ela e voltam à foto do cadastro.',
          'Vínculo pelo convite do torneio (“Sou eu”): quando você pede o vínculo a um jogador da lista e o organizador aprova, o cadastro desse jogador fica ligado à sua conta e, se o cadastro estava sem e-mail, o e-mail da sua conta é copiado para ele — quem gerencia aquele clube (dono e membros administradores) passa a ver esse e-mail no cadastro do jogador. Quem gerencia o clube também vê o seu e-mail no pedido de vínculo enquanto ele aguarda. O organizador pode desfazer o vínculo depois.',
          'Endereço do home game: o endereço completo e as coordenadas ficam guardados com o home game. Para quem não faz parte dele (por exemplo, nas listas públicas de torneios e no “perto de mim”), aparecem só o bairro, a cidade e a distância; rua e número aparecem para terceiros só quando o dono escolhe a visibilidade “Público” — na opção padrão (“Só para quem for aprovado no torneio”) eles ficam com quem é do home game e com quem teve a vaga aprovada.',
          'Torneio público: quando o organizador marca um torneio como público, a página /t/… dele pode ser aberta por qualquer pessoa, sem login, com o nome do torneio e do clube, o bairro, a cidade e a UF, a data e a hora, o buy-in, rebuy e add-on, o formato, a estrutura, a premiação prevista, as vagas e o nome público e a foto de quem organiza (nunca o nome completo) — a rua e o número só se o organizador liberou o endereço do clube; nunca o CEP, as coordenadas, e-mails, telefones ou valores de outras pessoas. O WhatsApp do organizador só aparece ali se ele liberar no torneio e também em Meu perfil › Privacidade. O mesmo torneio entra na busca “Torneios perto de mim” das contas logadas, com a distância aproximada (em quilômetros inteiros, até um ponto aproximado do clube, não até o endereço exato). A localização que você permite ao navegador vai só nessa consulta, num cabeçalho da requisição, e não é guardada.',
          'Pedido de vaga: quem gerencia o clube vê o seu nome público, a sua foto e o recado do pedido, aprova ou recusa, e pode conversar com você por mensagens enquanto o pedido existir. Ao aprovar, o sistema cria (ou reaproveita) o seu cadastro de jogador naquele clube com o nome, o apelido e o e-mail da sua conta — quem gerencia o clube passa a ver esse e-mail no cadastro, como em qualquer jogador cadastrado por ele — e você passa a ver o endereço completo e o “Como chegar” do torneio.',
          'WhatsApp do organizador: o WhatsApp da sua conta só aparece se você ligar “Mostrar meu WhatsApp aos jogadores dos meus torneios e, quando eu liberar na divulgação de um torneio público, na página pública dele” em Meu perfil › Privacidade — aos jogadores dos torneios que você organiza (botão “Chamar o organizador” na área do jogador) e, apenas nos torneios públicos em que você também ligar “WhatsApp do organizador na página”, a qualquer pessoa que abra a página pública, sem login. A opção nasce desligada.',
          'Perfil público: toda conta tem um perfil em /jogador/seu-apelido que qualquer pessoa logada no Poker da Galera pode abrir. Ele mostra a sua foto, o apelido (ou só o primeiro nome), a cidade e a UF, a bio, os clubes que você tem em comum com quem está vendo e os seus números da temporada (torneios, vitórias, vezes na premiação e melhor posição), calculados só dos torneios em que o organizador ligou o cadastro à sua conta. Nome completo, e-mail, WhatsApp, documento e valores (prêmios, buy-ins, saldos) nunca aparecem para outras pessoas. Em Meu perfil › Privacidade você escolhe quem vê o perfil completo (todos, só amigos ou ninguém — neste caso só foto e apelido aparecem) e confere como os outros veem.',
          '“Jogou com você”: quem jogou um torneio com você (as duas contas ligadas a inscrições do mesmo torneio) pode ver o seu perfil nas sugestões do Início dele, com quantas vezes vocês jogaram juntos e a data da última. Isso só acontece quando vocês dois estão com a opção “Aparecer em Jogou com você” ligada, em Meu perfil › Privacidade; desligando, você some da lista dos outros e ela some para você.',
          'Amigos: quem pode pedir a sua amizade é escolha sua (qualquer pessoa, só quem já jogou com você ou ninguém), em Meu perfil › Privacidade; você aceita ou recusa cada pedido, e quem é recusado não é avisado. Os seus amigos veem o seu perfil completo mesmo na opção “só amigos”, veem que você está num torneio em andamento quando também podem acompanhá-lo (mesmo clube) e aparecem como “amigos em comum” para quem abre o seu perfil. Bloquear alguém esconde o seu perfil dessa pessoa e o dela de você, desfaz amizade e pedidos entre vocês e tira os dois do “Jogou com você” um do outro; a pessoa não é avisada e só quem bloqueou desbloqueia. A Administração vê a lista de bloqueios de uma conta só para atender pedidos de suporte.',
          'Mensagens: as mensagens são 1 para 1 e só as duas pessoas da conversa as leem — ninguém mais do site, nem o organizador do seu clube. Quem pode começar uma conversa com você é escolha sua, em Meu perfil › Privacidade: só amigos (padrão) ou também o dono e os administradores dos clubes em que você está cadastrado como jogador; organizador e interessado num torneio público conversam a partir do pedido de vaga, enquanto ele existir. Você pode apagar as próprias mensagens (fica “mensagem apagada” para os dois), denunciar uma mensagem ou uma conversa e bloquear a pessoa (a conversa some para os dois). A denúncia leva à Administração do Poker da Galera o motivo, os detalhes e uma cópia do texto denunciado; só quem administra o sistema lê esse material, apenas para analisar a denúncia, e a pessoa denunciada não é avisada. Há limites contra spam (quantidade de mensagens por hora e de conversas novas por dia).',
          'Prestadores que operam o serviço para nós, só no necessário: Railway (hospedagem do site, da API e do banco de dados), Cloudflare (rede, proteção do site e encaminhamento do e-mail de contato), Resend (envio dos e-mails do serviço), Google (entrada com a conta Google, quando você escolhe usá-la, e a caixa de e-mail onde chegam as mensagens enviadas ao contato), ViaCEP (consulta do CEP digitado no endereço do home game, para preencher rua, bairro, cidade e UF) e OpenStreetMap/Nominatim (geocodificação do endereço do home game, para calcular distâncias e o “perto de mim”). ViaCEP e Nominatim recebem só o CEP ou o endereço, sem nome, e-mail ou qualquer outro dado da conta.',
          'Autoridades, quando houver ordem judicial ou obrigação legal.',
        ],
        'Não vendemos, não alugamos e não compartilhamos dados pessoais para publicidade.',
      ],
    },
    {
      id: 'transferencia-internacional',
      title: '6. Transferência internacional',
      blocks: [
        'Alguns desses prestadores guardam ou processam dados fora do Brasil (por exemplo, nos Estados Unidos; o Nominatim da OpenStreetMap Foundation fica na Europa). A transferência acontece para executar o serviço que você pediu, com prestadores que adotam medidas de segurança e proteção compatíveis com a LGPD (art. 33).',
      ],
    },
    {
      id: 'retencao',
      title: '7. Por quanto tempo guardamos',
      blocks: [
        [
          'Os dados da conta ficam enquanto a conta estiver ativa.',
          'Ao excluir a conta, ela é anonimizada: o nome vira “Conta excluída”; apelido, WhatsApp, foto, senha, logins do Google e passkeys são apagados; o e-mail é substituído; e todas as sessões são encerradas. Os registros de segurança podem ser mantidos pelo tempo necessário para proteger o serviço e cumprir a lei, sem o seu nome.',
          'Os jogadores e resultados cadastrados num home game fazem parte do histórico do organizador e ficam enquanto ele mantiver o home game. O jogador pode pedir a correção ou a exclusão dos próprios dados ao organizador ou a nós, pelo contato.',
          'Mensagens: ficam guardadas enquanto as duas contas existirem, para a conversa continuar legível para os dois. A mensagem que você apaga deixa de ser exibida (fica “mensagem apagada”), mas o texto permanece no banco pelo tempo necessário para tratar denúncias e abusos. Ao excluir a conta, as suas conversas e mensagens são apagadas junto com ela. As denúncias (com a cópia do texto denunciado) ficam enquanto as contas envolvidas existirem, como registro de moderação.',
        ],
      ],
    },
    {
      id: 'direitos',
      title: '8. Seus direitos',
      blocks: [
        'Pela LGPD (art. 18), você pode: confirmar se tratamos os seus dados; acessá-los; corrigir dados incompletos ou errados; pedir anonimização, bloqueio ou eliminação de dados desnecessários; pedir a portabilidade; saber com quem compartilhamos; revogar o consentimento; e reclamar à Autoridade Nacional de Proteção de Dados (ANPD).',
        `Em Meu perfil você mesmo edita os seus dados e a foto, o perfil público (apelido do perfil, cidade e bio) e as escolhas de privacidade, troca a senha, desconecta o Google, remove os aparelhos com biometria, encerra sessões de outros aparelhos e exclui a conta (quem é dono de home game precisa antes excluí-lo ou falar com o suporte). Para qualquer outro pedido, escreva para ${EMAIL}; respondemos em até 15 dias.`,
      ],
    },
    {
      id: 'armazenamento-local',
      title: '9. Cookies e armazenamento no navegador',
      blocks: [
        'O site não usa cookies de publicidade nem ferramentas de análise ou de rastreamento de terceiros.',
        'Guardamos no armazenamento local do navegador (localStorage) só o necessário para o serviço funcionar: a sessão de login, a preferência por entrar com a biometria, o identificador da TV pareada, o acesso do dealer autorizado e preferências da tela. Sair da conta ou limpar os dados do site no navegador apaga essas informações.',
        'Na tela de entrada, o botão “Entrar com Google” carrega o script do próprio Google, sujeito à política de privacidade do Google.',
      ],
    },
    {
      id: 'google',
      title: '10. Dados recebidos do Google (Uso Limitado)',
      blocks: [
        'Os dados recebidos do Google (nome, e-mail, foto e identificador da conta) servem só para criar a sua conta ou entrar nela e para mostrar o seu nome e a sua foto dentro do serviço. Não usamos esses dados para publicidade, não os vendemos e não os transferimos a terceiros, exceto aos prestadores que operam o serviço ou quando a lei exigir.',
        'O uso e a transferência, pelo Poker da Galera, de informações recebidas das APIs do Google seguem a Política de Dados do Usuário dos Serviços de API do Google, incluindo os requisitos de Uso Limitado: https://developers.google.com/terms/api-services-user-data-policy',
        'Você pode desconectar o Google em Meu perfil, em “Contas conectadas”, ou revogar o acesso a qualquer momento em https://myaccount.google.com/permissions',
      ],
    },
    {
      id: 'seguranca',
      title: '11. Segurança',
      blocks: [
        'A entrada com biometria segue o padrão WebAuthn/FIDO2: a chave privada fica no seu aparelho, o servidor confere a assinatura de cada login com a chave pública, só aceita pedidos vindos do endereço oficial do site e recusa credenciais cujo contador de uso regride; você remove um aparelho a qualquer momento em Meu perfil › Segurança.',
        'A conexão com o site é sempre criptografada (HTTPS), as senhas ficam guardadas só em hash, as sessões podem ser encerradas aparelho por aparelho e cada home game só é acessado por quem faz parte dele. Nenhum sistema é totalmente imune a falhas: se houver um incidente que traga risco relevante, avisaremos as pessoas afetadas e a ANPD.',
      ],
    },
    {
      id: 'menores',
      title: '12. Menores de idade',
      blocks: ['O Poker da Galera é destinado a maiores de 18 anos. Não cadastre menores de idade como jogadores.'],
    },
    {
      id: 'mudancas',
      title: '13. Mudanças nesta política',
      blocks: [
        'Podemos atualizar esta política. A data no topo muda a cada versão e, se a mudança for importante, avisamos pelo e-mail da conta ou no próprio serviço.',
      ],
    },
    {
      id: 'contato',
      title: '14. Contato',
      blocks: [`Dúvidas, pedidos e reclamações sobre privacidade: ${EMAIL}.`],
    },
  ],
}

export const TERMS_DOC: LegalDocument = {
  path: '/termos',
  title: 'Termos de uso',
  pageTitle: 'Termos de uso — Poker da Galera',
  description:
    'Regras para usar o Poker da Galera: conta, planos, o que o serviço faz e não faz, conteúdo cadastrado, responsabilidades e contato.',
  intro: [
    `Estes termos valem para quem usa o Poker da Galera (${LEGAL_INFO.siteHost}). Ao criar uma conta ou usar o serviço, você concorda com eles e com a Política de Privacidade (${LEGAL_INFO.site}/privacidade).`,
  ],
  sections: [
    {
      id: 'servico',
      title: '1. O serviço',
      blocks: [
        'O Poker da Galera é uma ferramenta on-line para organizar home games de poker: jogadores, estruturas de blinds, torneios, relógio, telão na TV, terminal do dealer, pagamentos registrados, premiação e ranking da temporada.',
        `O responsável pelo serviço é ${LEGAL_INFO.controller}, pessoa física, com contato em ${EMAIL}.`,
      ],
    },
    {
      id: 'dinheiro',
      title: '2. O que o serviço não faz',
      blocks: [
        'O Poker da Galera não é casa de apostas, não organiza jogos e não recebe, guarda nem transfere dinheiro. Os pagamentos (PIX ou dinheiro) acontecem direto entre os jogadores e o organizador; o sistema só registra o que o organizador informa.',
        'O organizador é o único responsável pelo jogo que organiza, pelos valores combinados, cobrados e pagos, e por cumprir a legislação que se aplica ao seu jogo.',
      ],
    },
    {
      id: 'conta',
      title: '3. Sua conta',
      blocks: [
        [
          'O serviço é destinado a maiores de 18 anos.',
          'Use dados verdadeiros e confirme o seu e-mail. A conta é pessoal: guarde a sua senha e não a compartilhe.',
          'Você responde pelo que for feito com a sua conta. Se suspeitar de uso indevido, troque a senha, encerre as sessões em Meu perfil e avise o suporte.',
          'Ao entrar com o Google, a sua conta do Google passa a dar acesso à sua conta do Poker da Galera; você pode desconectá-la em Meu perfil.',
          'A biometria (passkey) só serve para entrar: quem desbloqueia o seu aparelho com a digital, o rosto ou o PIN entra na sua conta. Se perder o aparelho, remova-o em Meu perfil › Segurança ou use Esqueci minha senha — a senha e a recuperação por e-mail continuam valendo.',
          'Toda conta tem um perfil público em /jogador/seu-apelido, visível para quem está logado, com foto, apelido, cidade, bio, clubes em comum e números da temporada — nunca o nome completo, o e-mail, o WhatsApp ou valores. Você controla o que aparece em Meu perfil › Privacidade. O apelido do perfil não pode imitar outra pessoa, a marca ou o suporte, nem conter ofensa; podemos trocá-lo nesses casos.',
          'Amigos: você pode pedir amizade a outras contas (dentro do que a privacidade delas permite, com um limite de pedidos aguardando resposta) e aceitar, recusar ou desfazer quando quiser. Pedidos repetidos, insistência depois de uma recusa ou uso dos pedidos para incomodar alguém são uso indevido e podem levar à suspensão da conta. Você pode bloquear qualquer conta; só você desbloqueia.',
          'Pedido de vaga: em um torneio público você pode pedir vaga uma vez (com um recado opcional) e cancelar quando quiser; o organizador decide, e um pedido recusado não se repete naquele torneio. A vaga reservada é um compromisso de boa-fé entre você e o organizador: avise se não for, e lembre que a reserva pode ser removida por ele. O que se combina sobre valores e pagamento é entre vocês, fora do Poker da Galera.',
        ],
      ],
    },
    {
      id: 'planos',
      title: '4. Planos',
      blocks: [
        'Há um plano gratuito (Mesa) e planos pagos (Clube e Liga), com os limites, recursos e preços mostrados na seção de planos do site.',
        'Nesta fase de testes não há cobrança automática: os planos pagos são ativados pelo suporte, pelo WhatsApp. Preços e limites podem mudar; mudanças que afetem um plano já ativo serão avisadas com antecedência.',
        'Quando um plano pago vence ou é cancelado, a conta volta ao Mesa e nada é apagado: os dados continuam guardados e legíveis; só a criação de recursos acima do limite e os recursos exclusivos dos planos pagos ficam bloqueados.',
      ],
    },
    {
      id: 'conteudo',
      title: '5. Conteúdo que você cadastra',
      blocks: [
        [
          'Os dados que você cadastra (jogadores, torneios, fotos, logos, chaves PIX e o endereço do home game) continuam seus. Você nos autoriza a guardá-los e exibi-los só para o serviço funcionar: no painel, no telão, no terminal do dealer, na página pública do ranking e, quanto ao endereço, nas listas de torneios e no “perto de mim” conforme a visibilidade que você escolher.',
          'Ao cadastrar jogadores, fotos e contatos de outras pessoas, você declara ter a autorização delas e avisá-las de que o telão e o ranking público mostram nome ou apelido, foto e resultados.',
          'Não cadastre conteúdo ilegal, ofensivo, discriminatório ou que viole direitos de outras pessoas.',
          'Mensagens: o que você escreve nas conversas é seu e só a outra pessoa lê. Mensagens com spam, propaganda, assédio, ameaça, ofensa, golpe ou conteúdo impróprio são uso indevido; qualquer pessoa pode denunciar uma mensagem ou uma conversa, e a denúncia leva à Administração uma cópia do texto. Denúncias de má-fé, repetidas e sem fundamento, também são uso indevido. Você pode apagar as próprias mensagens (a outra pessoa pode já ter lido) e bloquear quem quiser.',
          'Torneio público: ao marcar um torneio como público, você autoriza a exibição da página dele a qualquer pessoa (nome do torneio e do clube, bairro e cidade — a rua e o número só se você liberou o endereço do clube —, data, valores, formato, estrutura, premiação prevista, vagas e o seu nome público e foto; o seu WhatsApp só se você liberar) e a inclusão dele na busca “perto de mim”. A descrição pública segue as mesmas regras de conteúdo. Os pedidos de vaga são decididos por você: aprovar cria o jogador no seu clube com os dados da conta de quem pediu e libera a ele o endereço do home game; a inscrição, os valores e os pagamentos continuam sendo feitos por você, na mesa, como sempre. O Poker da Galera não garante lugar, não intermedeia valores nem responde pelo jogo divulgado.',
        ],
      ],
    },
    {
      id: 'uso-permitido',
      title: '6. Uso permitido',
      blocks: [
        'É proibido tentar acessar contas ou home games de outras pessoas, burlar os limites dos planos ou as proteções de segurança, sobrecarregar o serviço, copiar o sistema ou os dados por meios automatizados e usar o serviço para fraude ou qualquer atividade ilegal.',
        'As mensagens têm limites contra spam (quantidade por hora e de conversas novas por dia); tentar contorná-los, criar contas para insistir com quem bloqueou você ou usar as mensagens para incomodar alguém é uso indevido.',
        'Podemos suspender ou encerrar contas que violem estes termos, avisando sempre que possível.',
      ],
    },
    {
      id: 'disponibilidade',
      title: '7. Disponibilidade e suporte',
      blocks: [
        'O serviço está em evolução. Trabalhamos para mantê-lo no ar, mas pode haver interrupções para manutenção ou por falhas de terceiros (hospedagem, internet, energia). Para a noite de jogo, vale ter um plano B simples, como anotar as eliminações.',
        `O suporte atende pelo WhatsApp informado no site e pelo e-mail ${EMAIL}.`,
      ],
    },
    {
      id: 'responsabilidade',
      title: '8. Responsabilidade',
      blocks: [
        'O serviço é oferecido no estado em que se encontra. No limite permitido pela lei, não respondemos por prejuízos decorrentes de decisões do jogo, de valores combinados entre os jogadores, de dados informados de forma errada ou de períodos de indisponibilidade. Nada nestes termos limita direitos garantidos pelo Código de Defesa do Consumidor.',
      ],
    },
    {
      id: 'encerramento',
      title: '9. Encerramento',
      blocks: [
        'Você pode excluir a sua conta quando quiser, em Meu perfil (quem é dono de home game precisa antes excluí-lo ou falar com o suporte). O que acontece com os dados está na Política de Privacidade.',
      ],
    },
    {
      id: 'mudancas',
      title: '10. Mudanças nestes termos',
      blocks: [
        'Podemos atualizar estes termos. A data no topo muda a cada versão e, se a mudança for importante, avisamos pelo e-mail da conta ou no próprio serviço. Continuar usando o serviço depois do aviso significa concordar com a nova versão.',
      ],
    },
    {
      id: 'lei',
      title: '11. Lei aplicável',
      blocks: [
        'Estes termos seguem as leis do Brasil. Fica eleito o foro do domicílio do usuário para resolver qualquer questão.',
      ],
    },
    {
      id: 'contato',
      title: '12. Contato',
      blocks: [`Dúvidas sobre estes termos: ${EMAIL}.`],
    },
  ],
}

export const LEGAL_DOCS = [TERMS_DOC, PRIVACY_DOC] as const

/** Pedaço de texto: trecho comum ou link (e-mail → mailto:, https:// → o próprio endereço). */
export type LegalTextPart = { text: string; href?: string }

const LINK_RE = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|https:\/\/[^\s]+)/g

/**
 * Quebra um parágrafo em trechos, marcando e-mails e URLs `https://` como links. Ponto final colado na URL fica fora
 * do link. Usado pela página da SPA e pelo gerador das páginas estáticas (a mesma regra nas duas).
 */
export function splitLegalText(text: string): LegalTextPart[] {
  const parts: LegalTextPart[] = []
  let last = 0
  for (const match of text.matchAll(LINK_RE)) {
    let value = match[0]
    const start = match.index ?? 0
    // Pontuação final não faz parte do link
    const trailing = /[.,;:)]+$/.exec(value)?.[0] ?? ''
    if (trailing) value = value.slice(0, -trailing.length)
    if (start > last) parts.push({ text: text.slice(last, start) })
    parts.push({ text: value, href: value.includes('@') && !value.startsWith('https://') ? `mailto:${value}` : value })
    last = start + value.length
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}
