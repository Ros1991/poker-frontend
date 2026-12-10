/**
 * GERADO por scratchpad/spec-produto/manual-prints.mjs (SPEC-20261026-1910) — não editar à mão: rode o script de novo
 * quando as telas mudarem. Prints reais de um home game de DEMONSTRAÇÃO (dados fictícios; retratos de banco de imagens
 * gratuito), em WebP com 2 larguras cada. O Vite põe hash no nome: o cache imutável de /assets/ nunca serve print velho.
 *
 * Nome do print: `tv-*` (TV) e `pc-*` (computador) são telas largas; os demais são do celular (375 px).
 */
import imgAmigosLista400 from '../../assets/manual/amigos-lista-400.webp'
import imgAmigosLista750 from '../../assets/manual/amigos-lista-750.webp'
import imgAmigosPedidos400 from '../../assets/manual/amigos-pedidos-400.webp'
import imgAmigosPedidos750 from '../../assets/manual/amigos-pedidos-750.webp'
import imgBoasVindasPerfil400 from '../../assets/manual/boas-vindas-perfil-400.webp'
import imgBoasVindasPerfil750 from '../../assets/manual/boas-vindas-perfil-750.webp'
import imgBoasVindasPlano400 from '../../assets/manual/boas-vindas-plano-400.webp'
import imgBoasVindasPlano750 from '../../assets/manual/boas-vindas-plano-750.webp'
import imgClubeEndereco400 from '../../assets/manual/clube-endereco-400.webp'
import imgClubeEndereco750 from '../../assets/manual/clube-endereco-750.webp'
import imgConfiguracoes400 from '../../assets/manual/configuracoes-400.webp'
import imgConfiguracoes750 from '../../assets/manual/configuracoes-750.webp'
import imgContaBiometria400 from '../../assets/manual/conta-biometria-400.webp'
import imgContaBiometria750 from '../../assets/manual/conta-biometria-750.webp'
import imgContaCadastro400 from '../../assets/manual/conta-cadastro-400.webp'
import imgContaCadastro750 from '../../assets/manual/conta-cadastro-750.webp'
import imgContaConfiraEmail400 from '../../assets/manual/conta-confira-email-400.webp'
import imgContaConfiraEmail750 from '../../assets/manual/conta-confira-email-750.webp'
import imgContaEntrar400 from '../../assets/manual/conta-entrar-400.webp'
import imgContaEntrar750 from '../../assets/manual/conta-entrar-750.webp'
import imgContaNotificacoes400 from '../../assets/manual/conta-notificacoes-400.webp'
import imgContaNotificacoes750 from '../../assets/manual/conta-notificacoes-750.webp'
import imgDealerAguardando400 from '../../assets/manual/dealer-aguardando-400.webp'
import imgDealerAguardando750 from '../../assets/manual/dealer-aguardando-750.webp'
import imgDealerAutorizar400 from '../../assets/manual/dealer-autorizar-400.webp'
import imgDealerAutorizar750 from '../../assets/manual/dealer-autorizar-750.webp'
import imgDealerPedido400 from '../../assets/manual/dealer-pedido-400.webp'
import imgDealerPedido750 from '../../assets/manual/dealer-pedido-750.webp'
import imgDealerQr400 from '../../assets/manual/dealer-qr-400.webp'
import imgDealerQr750 from '../../assets/manual/dealer-qr-750.webp'
import imgDivulgarTorneio400 from '../../assets/manual/divulgar-torneio-400.webp'
import imgDivulgarTorneio750 from '../../assets/manual/divulgar-torneio-750.webp'
import imgEstruturaAddon400 from '../../assets/manual/estrutura-addon-400.webp'
import imgEstruturaAddon750 from '../../assets/manual/estrutura-addon-750.webp'
import imgEstruturaCustos400 from '../../assets/manual/estrutura-custos-400.webp'
import imgEstruturaCustos750 from '../../assets/manual/estrutura-custos-750.webp'
import imgEstruturaDealer400 from '../../assets/manual/estrutura-dealer-400.webp'
import imgEstruturaDealer750 from '../../assets/manual/estrutura-dealer-750.webp'
import imgEstruturaKnockout400 from '../../assets/manual/estrutura-knockout-400.webp'
import imgEstruturaKnockout750 from '../../assets/manual/estrutura-knockout-750.webp'
import imgEstruturaValores400 from '../../assets/manual/estrutura-valores-400.webp'
import imgEstruturaValores750 from '../../assets/manual/estrutura-valores-750.webp'
import imgFilaReservas400 from '../../assets/manual/fila-reservas-400.webp'
import imgFilaReservas750 from '../../assets/manual/fila-reservas-750.webp'
// Final da temporada (SPEC-20261210-1358): prints gerados pela suíte `tools-ia/suites/1358/ui-1358.mjs --print`
import imgFinalFormulario400 from '../../assets/manual/final-formulario-400.webp'
import imgFinalFormulario750 from '../../assets/manual/final-formulario-750.webp'
import imgFinalPainel400 from '../../assets/manual/final-painel-400.webp'
import imgFinalPainel750 from '../../assets/manual/final-painel-750.webp'
import imgFinalRanking400 from '../../assets/manual/final-ranking-400.webp'
import imgFinalRanking750 from '../../assets/manual/final-ranking-750.webp'
// Satélite do final (SPEC-20261210-1359): print gerado pela suíte `tools-ia/suites/1359/ui-1359.mjs --print`
import imgSateliteFormulario400 from '../../assets/manual/satelite-formulario-400.webp'
import imgSateliteFormulario750 from '../../assets/manual/satelite-formulario-750.webp'
// Bônus de fichas e vagas de satélite (SPEC-20261210-1400): prints gerados pela suíte `tools-ia/suites/1400/ui-1400.mjs --print`
import imgFinalBonusFichas400 from '../../assets/manual/final-bonus-fichas-400.webp'
import imgFinalBonusFichas750 from '../../assets/manual/final-bonus-fichas-750.webp'
import imgSateliteVagas400 from '../../assets/manual/satelite-vagas-400.webp'
import imgSateliteVagas750 from '../../assets/manual/satelite-vagas-750.webp'
import imgFilaReservasVaga400 from '../../assets/manual/fila-reservas-vaga-400.webp'
import imgFilaReservasVaga750 from '../../assets/manual/fila-reservas-vaga-750.webp'
import imgHomeGameNovo400 from '../../assets/manual/home-game-novo-400.webp'
import imgHomeGameNovo750 from '../../assets/manual/home-game-novo-750.webp'
import imgHomeGamePix400 from '../../assets/manual/home-game-pix-400.webp'
import imgHomeGamePix750 from '../../assets/manual/home-game-pix-750.webp'
import imgHomeGameTorneios400 from '../../assets/manual/home-game-torneios-400.webp'
import imgHomeGameTorneios750 from '../../assets/manual/home-game-torneios-750.webp'
import imgInicio400 from '../../assets/manual/inicio-400.webp'
import imgInicio750 from '../../assets/manual/inicio-750.webp'
import imgInicioJogouComVoce400 from '../../assets/manual/inicio-jogou-com-voce-400.webp'
import imgInicioJogouComVoce750 from '../../assets/manual/inicio-jogou-com-voce-750.webp'
import imgJogadorAoVivo400 from '../../assets/manual/jogador-ao-vivo-400.webp'
import imgJogadorAoVivo750 from '../../assets/manual/jogador-ao-vivo-750.webp'
import imgJogadorCartao400 from '../../assets/manual/jogador-cartao-400.webp'
import imgJogadorCartao750 from '../../assets/manual/jogador-cartao-750.webp'
import imgJogadorConvite400 from '../../assets/manual/jogador-convite-400.webp'
import imgJogadorConvite750 from '../../assets/manual/jogador-convite-750.webp'
import imgJogadorConviteAguardando400 from '../../assets/manual/jogador-convite-aguardando-400.webp'
import imgJogadorConviteAguardando750 from '../../assets/manual/jogador-convite-aguardando-750.webp'
import imgJogadorFicha400 from '../../assets/manual/jogador-ficha-400.webp'
import imgJogadorFicha750 from '../../assets/manual/jogador-ficha-750.webp'
import imgJogadorFoto400 from '../../assets/manual/jogador-foto-400.webp'
import imgJogadorFoto750 from '../../assets/manual/jogador-foto-750.webp'
import imgJogadorInicio400 from '../../assets/manual/jogador-inicio-400.webp'
import imgJogadorInicio750 from '../../assets/manual/jogador-inicio-750.webp'
import imgJogadorMesa400 from '../../assets/manual/jogador-mesa-400.webp'
import imgJogadorMesa750 from '../../assets/manual/jogador-mesa-750.webp'
import imgJogadorMeusRankings400 from '../../assets/manual/jogador-meus-rankings-400.webp'
import imgJogadorMeusRankings750 from '../../assets/manual/jogador-meus-rankings-750.webp'
import imgJogadorMeusTorneios400 from '../../assets/manual/jogador-meus-torneios-400.webp'
import imgJogadorMeusTorneios750 from '../../assets/manual/jogador-meus-torneios-750.webp'
import imgJogadorNovo400 from '../../assets/manual/jogador-novo-400.webp'
import imgJogadorNovo750 from '../../assets/manual/jogador-novo-750.webp'
import imgJogadorPerfilAmizade400 from '../../assets/manual/jogador-perfil-amizade-400.webp'
import imgJogadorPerfilAmizade750 from '../../assets/manual/jogador-perfil-amizade-750.webp'
import imgJogadorPerfilPublico400 from '../../assets/manual/jogador-perfil-publico-400.webp'
import imgJogadorPerfilPublico750 from '../../assets/manual/jogador-perfil-publico-750.webp'
import imgJogadoresLista400 from '../../assets/manual/jogadores-lista-400.webp'
import imgJogadoresLista750 from '../../assets/manual/jogadores-lista-750.webp'
import imgMembrosAdicionar400 from '../../assets/manual/membros-adicionar-400.webp'
import imgMembrosAdicionar750 from '../../assets/manual/membros-adicionar-750.webp'
import imgMensagensConversa400 from '../../assets/manual/mensagens-conversa-400.webp'
import imgMensagensConversa750 from '../../assets/manual/mensagens-conversa-750.webp'
import imgMensagensDenunciar400 from '../../assets/manual/mensagens-denunciar-400.webp'
import imgMensagensDenunciar750 from '../../assets/manual/mensagens-denunciar-750.webp'
import imgMensagensLista400 from '../../assets/manual/mensagens-lista-400.webp'
import imgMensagensLista750 from '../../assets/manual/mensagens-lista-750.webp'
import imgMeuPlano400 from '../../assets/manual/meu-plano-400.webp'
import imgMeuPlano750 from '../../assets/manual/meu-plano-750.webp'
import imgPainelAdicionar400 from '../../assets/manual/painel-adicionar-400.webp'
import imgPainelAdicionar750 from '../../assets/manual/painel-adicionar-750.webp'
import imgPainelBlinds400 from '../../assets/manual/painel-blinds-400.webp'
import imgPainelBlinds750 from '../../assets/manual/painel-blinds-750.webp'
import imgPainelConvidar400 from '../../assets/manual/painel-convidar-400.webp'
import imgPainelConvidar750 from '../../assets/manual/painel-convidar-750.webp'
import imgPainelCustos400 from '../../assets/manual/painel-custos-400.webp'
import imgPainelCustos750 from '../../assets/manual/painel-custos-750.webp'
import imgPainelFinanceiro400 from '../../assets/manual/painel-financeiro-400.webp'
import imgPainelFinanceiro750 from '../../assets/manual/painel-financeiro-750.webp'
import imgPainelHistorico400 from '../../assets/manual/painel-historico-400.webp'
import imgPainelHistorico750 from '../../assets/manual/painel-historico-750.webp'
import imgPainelJogadores400 from '../../assets/manual/painel-jogadores-400.webp'
import imgPainelJogadores750 from '../../assets/manual/painel-jogadores-750.webp'
import imgPainelMesas400 from '../../assets/manual/painel-mesas-400.webp'
import imgPainelMesas750 from '../../assets/manual/painel-mesas-750.webp'
import imgPainelPagamentos400 from '../../assets/manual/painel-pagamentos-400.webp'
import imgPainelPagamentos750 from '../../assets/manual/painel-pagamentos-750.webp'
import imgPainelPedidoVinculo400 from '../../assets/manual/painel-pedido-vinculo-400.webp'
import imgPainelPedidoVinculo750 from '../../assets/manual/painel-pedido-vinculo-750.webp'
import imgPainelPremiacao400 from '../../assets/manual/painel-premiacao-400.webp'
import imgPainelPremiacao750 from '../../assets/manual/painel-premiacao-750.webp'
import imgParearCelular400 from '../../assets/manual/parear-celular-400.webp'
import imgParearCelular750 from '../../assets/manual/parear-celular-750.webp'
import imgPcAdminDenuncias640 from '../../assets/manual/pc-admin-denuncias-640.webp'
import imgPcAdminDenuncias1280 from '../../assets/manual/pc-admin-denuncias-1280.webp'
import imgPcEstruturaNiveis640 from '../../assets/manual/pc-estrutura-niveis-640.webp'
import imgPcEstruturaNiveis1280 from '../../assets/manual/pc-estrutura-niveis-1280.webp'
import imgPcInicio640 from '../../assets/manual/pc-inicio-640.webp'
import imgPcInicio1280 from '../../assets/manual/pc-inicio-1280.webp'
import imgPcPainelTorneio640 from '../../assets/manual/pc-painel-torneio-640.webp'
import imgPcPainelTorneio1280 from '../../assets/manual/pc-painel-torneio-1280.webp'
import imgPcTorneios640 from '../../assets/manual/pc-torneios-640.webp'
import imgPcTorneios1280 from '../../assets/manual/pc-torneios-1280.webp'
import imgPedidosDeVaga400 from '../../assets/manual/pedidos-de-vaga-400.webp'
import imgPedidosDeVaga750 from '../../assets/manual/pedidos-de-vaga-750.webp'
import imgPedirVaga400 from '../../assets/manual/pedir-vaga-400.webp'
import imgPedirVaga750 from '../../assets/manual/pedir-vaga-750.webp'
import imgPerfilBloqueados400 from '../../assets/manual/perfil-bloqueados-400.webp'
import imgPerfilBloqueados750 from '../../assets/manual/perfil-bloqueados-750.webp'
import imgPerfilOndeJoga400 from '../../assets/manual/perfil-onde-joga-400.webp'
import imgPerfilOndeJoga750 from '../../assets/manual/perfil-onde-joga-750.webp'
import imgPerfilPrivacidade400 from '../../assets/manual/perfil-privacidade-400.webp'
import imgPerfilPrivacidade750 from '../../assets/manual/perfil-privacidade-750.webp'
import imgPerfilPublicoEditar400 from '../../assets/manual/perfil-publico-editar-400.webp'
import imgPerfilPublicoEditar750 from '../../assets/manual/perfil-publico-editar-750.webp'
import imgProximosComoChegar400 from '../../assets/manual/proximos-como-chegar-400.webp'
import imgProximosComoChegar750 from '../../assets/manual/proximos-como-chegar-750.webp'
import imgRankingPublico400 from '../../assets/manual/ranking-publico-400.webp'
import imgRankingPublico750 from '../../assets/manual/ranking-publico-750.webp'
import imgRankingTemporada400 from '../../assets/manual/ranking-temporada-400.webp'
import imgRankingTemporada750 from '../../assets/manual/ranking-temporada-750.webp'
import imgSeletorLiga400 from '../../assets/manual/seletor-liga-400.webp'
import imgSeletorLiga750 from '../../assets/manual/seletor-liga-750.webp'
import imgTerminalAddon400 from '../../assets/manual/terminal-addon-400.webp'
import imgTerminalAddon750 from '../../assets/manual/terminal-addon-750.webp'
import imgTerminalAdicionar400 from '../../assets/manual/terminal-adicionar-400.webp'
import imgTerminalAdicionar750 from '../../assets/manual/terminal-adicionar-750.webp'
import imgTerminalBlinds400 from '../../assets/manual/terminal-blinds-400.webp'
import imgTerminalBlinds750 from '../../assets/manual/terminal-blinds-750.webp'
import imgTerminalEliminar400 from '../../assets/manual/terminal-eliminar-400.webp'
import imgTerminalEliminar750 from '../../assets/manual/terminal-eliminar-750.webp'
import imgTerminalHistorico400 from '../../assets/manual/terminal-historico-400.webp'
import imgTerminalHistorico750 from '../../assets/manual/terminal-historico-750.webp'
import imgTerminalIniciar400 from '../../assets/manual/terminal-iniciar-400.webp'
import imgTerminalIniciar750 from '../../assets/manual/terminal-iniciar-750.webp'
import imgTerminalMais400 from '../../assets/manual/terminal-mais-400.webp'
import imgTerminalMais750 from '../../assets/manual/terminal-mais-750.webp'
import imgTerminalMesa400 from '../../assets/manual/terminal-mesa-400.webp'
import imgTerminalMesa750 from '../../assets/manual/terminal-mesa-750.webp'
import imgTerminalMesas400 from '../../assets/manual/terminal-mesas-400.webp'
import imgTerminalMesas750 from '../../assets/manual/terminal-mesas-750.webp'
import imgTerminalPagar400 from '../../assets/manual/terminal-pagar-400.webp'
import imgTerminalPagar750 from '../../assets/manual/terminal-pagar-750.webp'
import imgTerminalPagarQr400 from '../../assets/manual/terminal-pagar-qr-400.webp'
import imgTerminalPagarQr750 from '../../assets/manual/terminal-pagar-qr-750.webp'
import imgTerminalPago400 from '../../assets/manual/terminal-pago-400.webp'
import imgTerminalPago750 from '../../assets/manual/terminal-pago-750.webp'
import imgTerminalRebuy400 from '../../assets/manual/terminal-rebuy-400.webp'
import imgTerminalRebuy750 from '../../assets/manual/terminal-rebuy-750.webp'
import imgTerminalSom400 from '../../assets/manual/terminal-som-400.webp'
import imgTerminalSom750 from '../../assets/manual/terminal-som-750.webp'
import imgTerminalTelao400 from '../../assets/manual/terminal-telao-400.webp'
import imgTerminalTelao750 from '../../assets/manual/terminal-telao-750.webp'
import imgTerminalTimebank400 from '../../assets/manual/terminal-timebank-400.webp'
import imgTerminalTimebank750 from '../../assets/manual/terminal-timebank-750.webp'
import imgTerminalTimebankContagem400 from '../../assets/manual/terminal-timebank-contagem-400.webp'
import imgTerminalTimebankContagem750 from '../../assets/manual/terminal-timebank-contagem-750.webp'
import imgTorneioEditarAndamento400 from '../../assets/manual/torneio-editar-andamento-400.webp'
import imgTorneioEditarAndamento750 from '../../assets/manual/torneio-editar-andamento-750.webp'
import imgTorneioNovo400 from '../../assets/manual/torneio-novo-400.webp'
import imgTorneioNovo750 from '../../assets/manual/torneio-novo-750.webp'
import imgTorneioNovoDealers400 from '../../assets/manual/torneio-novo-dealers-400.webp'
import imgTorneioNovoDealers750 from '../../assets/manual/torneio-novo-dealers-750.webp'
import imgTorneioPublico400 from '../../assets/manual/torneio-publico-400.webp'
import imgTorneioPublico750 from '../../assets/manual/torneio-publico-750.webp'
import imgTorneiosPerto400 from '../../assets/manual/torneios-perto-400.webp'
import imgTorneiosPerto750 from '../../assets/manual/torneios-perto-750.webp'
import imgTvAguardando640 from '../../assets/manual/tv-aguardando-640.webp'
import imgTvAguardando1280 from '../../assets/manual/tv-aguardando-1280.webp'
import imgTvTelao640 from '../../assets/manual/tv-telao-640.webp'
import imgTvTelao1280 from '../../assets/manual/tv-telao-1280.webp'

export interface ManualImage {
  /** Menor versão (fallback do `src`) */
  src: string
  /** Maior versão (para ampliar o print) */
  full: string
  srcSet: string
  /** Tamanho da maior versão (o `<img>` reserva o espaço: sem pulo de layout) */
  width: number
  height: number
  /** Celular (moldura estreita) ou tela larga (TV/computador) */
  kind: 'phone' | 'wide'
}

export const MANUAL_IMAGES = {
  'amigos-lista': {
    src: imgAmigosLista400,
    full: imgAmigosLista750,
    srcSet: `${imgAmigosLista400} 400w, ${imgAmigosLista750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'amigos-pedidos': {
    src: imgAmigosPedidos400,
    full: imgAmigosPedidos750,
    srcSet: `${imgAmigosPedidos400} 400w, ${imgAmigosPedidos750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'boas-vindas-perfil': {
    src: imgBoasVindasPerfil400,
    full: imgBoasVindasPerfil750,
    srcSet: `${imgBoasVindasPerfil400} 400w, ${imgBoasVindasPerfil750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'boas-vindas-plano': {
    src: imgBoasVindasPlano400,
    full: imgBoasVindasPlano750,
    srcSet: `${imgBoasVindasPlano400} 400w, ${imgBoasVindasPlano750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'clube-endereco': {
    src: imgClubeEndereco400,
    full: imgClubeEndereco750,
    srcSet: `${imgClubeEndereco400} 400w, ${imgClubeEndereco750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'configuracoes': {
    src: imgConfiguracoes400,
    full: imgConfiguracoes750,
    srcSet: `${imgConfiguracoes400} 400w, ${imgConfiguracoes750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'conta-biometria': {
    src: imgContaBiometria400,
    full: imgContaBiometria750,
    srcSet: `${imgContaBiometria400} 400w, ${imgContaBiometria750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'conta-cadastro': {
    src: imgContaCadastro400,
    full: imgContaCadastro750,
    srcSet: `${imgContaCadastro400} 400w, ${imgContaCadastro750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'conta-confira-email': {
    src: imgContaConfiraEmail400,
    full: imgContaConfiraEmail750,
    srcSet: `${imgContaConfiraEmail400} 400w, ${imgContaConfiraEmail750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'conta-entrar': {
    src: imgContaEntrar400,
    full: imgContaEntrar750,
    srcSet: `${imgContaEntrar400} 400w, ${imgContaEntrar750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'conta-notificacoes': {
    src: imgContaNotificacoes400,
    full: imgContaNotificacoes750,
    srcSet: `${imgContaNotificacoes400} 400w, ${imgContaNotificacoes750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'dealer-aguardando': {
    src: imgDealerAguardando400,
    full: imgDealerAguardando750,
    srcSet: `${imgDealerAguardando400} 400w, ${imgDealerAguardando750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'dealer-autorizar': {
    src: imgDealerAutorizar400,
    full: imgDealerAutorizar750,
    srcSet: `${imgDealerAutorizar400} 400w, ${imgDealerAutorizar750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'dealer-pedido': {
    src: imgDealerPedido400,
    full: imgDealerPedido750,
    srcSet: `${imgDealerPedido400} 400w, ${imgDealerPedido750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'dealer-qr': {
    src: imgDealerQr400,
    full: imgDealerQr750,
    srcSet: `${imgDealerQr400} 400w, ${imgDealerQr750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'divulgar-torneio': {
    src: imgDivulgarTorneio400,
    full: imgDivulgarTorneio750,
    srcSet: `${imgDivulgarTorneio400} 400w, ${imgDivulgarTorneio750} 750w`,
    width: 750,
    height: 1623,
    kind: 'phone',
  },
  'estrutura-addon': {
    src: imgEstruturaAddon400,
    full: imgEstruturaAddon750,
    srcSet: `${imgEstruturaAddon400} 400w, ${imgEstruturaAddon750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'estrutura-custos': {
    src: imgEstruturaCustos400,
    full: imgEstruturaCustos750,
    srcSet: `${imgEstruturaCustos400} 400w, ${imgEstruturaCustos750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'estrutura-dealer': {
    src: imgEstruturaDealer400,
    full: imgEstruturaDealer750,
    srcSet: `${imgEstruturaDealer400} 400w, ${imgEstruturaDealer750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'estrutura-knockout': {
    src: imgEstruturaKnockout400,
    full: imgEstruturaKnockout750,
    srcSet: `${imgEstruturaKnockout400} 400w, ${imgEstruturaKnockout750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'estrutura-valores': {
    src: imgEstruturaValores400,
    full: imgEstruturaValores750,
    srcSet: `${imgEstruturaValores400} 400w, ${imgEstruturaValores750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'fila-reservas': {
    src: imgFilaReservas400,
    full: imgFilaReservas750,
    srcSet: `${imgFilaReservas400} 400w, ${imgFilaReservas750} 750w`,
    width: 750,
    height: 1623,
    kind: 'phone',
  },
  'final-formulario': {
    src: imgFinalFormulario400,
    full: imgFinalFormulario750,
    srcSet: `${imgFinalFormulario400} 400w, ${imgFinalFormulario750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'final-painel': {
    src: imgFinalPainel400,
    full: imgFinalPainel750,
    srcSet: `${imgFinalPainel400} 400w, ${imgFinalPainel750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'final-ranking': {
    src: imgFinalRanking400,
    full: imgFinalRanking750,
    srcSet: `${imgFinalRanking400} 400w, ${imgFinalRanking750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'satelite-formulario': {
    src: imgSateliteFormulario400,
    full: imgSateliteFormulario750,
    srcSet: `${imgSateliteFormulario400} 400w, ${imgSateliteFormulario750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'final-bonus-fichas': {
    src: imgFinalBonusFichas400,
    full: imgFinalBonusFichas750,
    srcSet: `${imgFinalBonusFichas400} 400w, ${imgFinalBonusFichas750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'satelite-vagas': {
    src: imgSateliteVagas400,
    full: imgSateliteVagas750,
    srcSet: `${imgSateliteVagas400} 400w, ${imgSateliteVagas750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'fila-reservas-vaga': {
    src: imgFilaReservasVaga400,
    full: imgFilaReservasVaga750,
    srcSet: `${imgFilaReservasVaga400} 400w, ${imgFilaReservasVaga750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'home-game-novo': {
    src: imgHomeGameNovo400,
    full: imgHomeGameNovo750,
    srcSet: `${imgHomeGameNovo400} 400w, ${imgHomeGameNovo750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'home-game-pix': {
    src: imgHomeGamePix400,
    full: imgHomeGamePix750,
    srcSet: `${imgHomeGamePix400} 400w, ${imgHomeGamePix750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'home-game-torneios': {
    src: imgHomeGameTorneios400,
    full: imgHomeGameTorneios750,
    srcSet: `${imgHomeGameTorneios400} 400w, ${imgHomeGameTorneios750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'inicio': {
    src: imgInicio400,
    full: imgInicio750,
    srcSet: `${imgInicio400} 400w, ${imgInicio750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'inicio-jogou-com-voce': {
    src: imgInicioJogouComVoce400,
    full: imgInicioJogouComVoce750,
    srcSet: `${imgInicioJogouComVoce400} 400w, ${imgInicioJogouComVoce750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'jogador-ao-vivo': {
    src: imgJogadorAoVivo400,
    full: imgJogadorAoVivo750,
    srcSet: `${imgJogadorAoVivo400} 400w, ${imgJogadorAoVivo750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'jogador-cartao': {
    src: imgJogadorCartao400,
    full: imgJogadorCartao750,
    srcSet: `${imgJogadorCartao400} 400w, ${imgJogadorCartao750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'jogador-convite': {
    src: imgJogadorConvite400,
    full: imgJogadorConvite750,
    srcSet: `${imgJogadorConvite400} 400w, ${imgJogadorConvite750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'jogador-convite-aguardando': {
    src: imgJogadorConviteAguardando400,
    full: imgJogadorConviteAguardando750,
    srcSet: `${imgJogadorConviteAguardando400} 400w, ${imgJogadorConviteAguardando750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'jogador-ficha': {
    src: imgJogadorFicha400,
    full: imgJogadorFicha750,
    srcSet: `${imgJogadorFicha400} 400w, ${imgJogadorFicha750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'jogador-foto': {
    src: imgJogadorFoto400,
    full: imgJogadorFoto750,
    srcSet: `${imgJogadorFoto400} 400w, ${imgJogadorFoto750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'jogador-inicio': {
    src: imgJogadorInicio400,
    full: imgJogadorInicio750,
    srcSet: `${imgJogadorInicio400} 400w, ${imgJogadorInicio750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'jogador-mesa': {
    src: imgJogadorMesa400,
    full: imgJogadorMesa750,
    srcSet: `${imgJogadorMesa400} 400w, ${imgJogadorMesa750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'jogador-meus-rankings': {
    src: imgJogadorMeusRankings400,
    full: imgJogadorMeusRankings750,
    srcSet: `${imgJogadorMeusRankings400} 400w, ${imgJogadorMeusRankings750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'jogador-meus-torneios': {
    src: imgJogadorMeusTorneios400,
    full: imgJogadorMeusTorneios750,
    srcSet: `${imgJogadorMeusTorneios400} 400w, ${imgJogadorMeusTorneios750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'jogador-novo': {
    src: imgJogadorNovo400,
    full: imgJogadorNovo750,
    srcSet: `${imgJogadorNovo400} 400w, ${imgJogadorNovo750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'jogador-perfil-amizade': {
    src: imgJogadorPerfilAmizade400,
    full: imgJogadorPerfilAmizade750,
    srcSet: `${imgJogadorPerfilAmizade400} 400w, ${imgJogadorPerfilAmizade750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'jogador-perfil-publico': {
    src: imgJogadorPerfilPublico400,
    full: imgJogadorPerfilPublico750,
    srcSet: `${imgJogadorPerfilPublico400} 400w, ${imgJogadorPerfilPublico750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'jogadores-lista': {
    src: imgJogadoresLista400,
    full: imgJogadoresLista750,
    srcSet: `${imgJogadoresLista400} 400w, ${imgJogadoresLista750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'membros-adicionar': {
    src: imgMembrosAdicionar400,
    full: imgMembrosAdicionar750,
    srcSet: `${imgMembrosAdicionar400} 400w, ${imgMembrosAdicionar750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'mensagens-conversa': {
    src: imgMensagensConversa400,
    full: imgMensagensConversa750,
    srcSet: `${imgMensagensConversa400} 400w, ${imgMensagensConversa750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'mensagens-denunciar': {
    src: imgMensagensDenunciar400,
    full: imgMensagensDenunciar750,
    srcSet: `${imgMensagensDenunciar400} 400w, ${imgMensagensDenunciar750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'mensagens-lista': {
    src: imgMensagensLista400,
    full: imgMensagensLista750,
    srcSet: `${imgMensagensLista400} 400w, ${imgMensagensLista750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'meu-plano': {
    src: imgMeuPlano400,
    full: imgMeuPlano750,
    srcSet: `${imgMeuPlano400} 400w, ${imgMeuPlano750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'painel-adicionar': {
    src: imgPainelAdicionar400,
    full: imgPainelAdicionar750,
    srcSet: `${imgPainelAdicionar400} 400w, ${imgPainelAdicionar750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'painel-blinds': {
    src: imgPainelBlinds400,
    full: imgPainelBlinds750,
    srcSet: `${imgPainelBlinds400} 400w, ${imgPainelBlinds750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'painel-convidar': {
    src: imgPainelConvidar400,
    full: imgPainelConvidar750,
    srcSet: `${imgPainelConvidar400} 400w, ${imgPainelConvidar750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'painel-custos': {
    src: imgPainelCustos400,
    full: imgPainelCustos750,
    srcSet: `${imgPainelCustos400} 400w, ${imgPainelCustos750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'painel-financeiro': {
    src: imgPainelFinanceiro400,
    full: imgPainelFinanceiro750,
    srcSet: `${imgPainelFinanceiro400} 400w, ${imgPainelFinanceiro750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'painel-historico': {
    src: imgPainelHistorico400,
    full: imgPainelHistorico750,
    srcSet: `${imgPainelHistorico400} 400w, ${imgPainelHistorico750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'painel-jogadores': {
    src: imgPainelJogadores400,
    full: imgPainelJogadores750,
    srcSet: `${imgPainelJogadores400} 400w, ${imgPainelJogadores750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'painel-mesas': {
    src: imgPainelMesas400,
    full: imgPainelMesas750,
    srcSet: `${imgPainelMesas400} 400w, ${imgPainelMesas750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'painel-pagamentos': {
    src: imgPainelPagamentos400,
    full: imgPainelPagamentos750,
    srcSet: `${imgPainelPagamentos400} 400w, ${imgPainelPagamentos750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'painel-pedido-vinculo': {
    src: imgPainelPedidoVinculo400,
    full: imgPainelPedidoVinculo750,
    srcSet: `${imgPainelPedidoVinculo400} 400w, ${imgPainelPedidoVinculo750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'painel-premiacao': {
    src: imgPainelPremiacao400,
    full: imgPainelPremiacao750,
    srcSet: `${imgPainelPremiacao400} 400w, ${imgPainelPremiacao750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'parear-celular': {
    src: imgParearCelular400,
    full: imgParearCelular750,
    srcSet: `${imgParearCelular400} 400w, ${imgParearCelular750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'pc-admin-denuncias': {
    src: imgPcAdminDenuncias640,
    full: imgPcAdminDenuncias1280,
    srcSet: `${imgPcAdminDenuncias640} 640w, ${imgPcAdminDenuncias1280} 1280w`,
    width: 1280,
    height: 800,
    kind: 'wide',
  },
  'pc-estrutura-niveis': {
    src: imgPcEstruturaNiveis640,
    full: imgPcEstruturaNiveis1280,
    srcSet: `${imgPcEstruturaNiveis640} 640w, ${imgPcEstruturaNiveis1280} 1280w`,
    width: 1280,
    height: 800,
    kind: 'wide',
  },
  'pc-inicio': {
    src: imgPcInicio640,
    full: imgPcInicio1280,
    srcSet: `${imgPcInicio640} 640w, ${imgPcInicio1280} 1280w`,
    width: 1280,
    height: 800,
    kind: 'wide',
  },
  'pc-painel-torneio': {
    src: imgPcPainelTorneio640,
    full: imgPcPainelTorneio1280,
    srcSet: `${imgPcPainelTorneio640} 640w, ${imgPcPainelTorneio1280} 1280w`,
    width: 1280,
    height: 800,
    kind: 'wide',
  },
  'pc-torneios': {
    src: imgPcTorneios640,
    full: imgPcTorneios1280,
    srcSet: `${imgPcTorneios640} 640w, ${imgPcTorneios1280} 1280w`,
    width: 1280,
    height: 800,
    kind: 'wide',
  },
  'pedidos-de-vaga': {
    src: imgPedidosDeVaga400,
    full: imgPedidosDeVaga750,
    srcSet: `${imgPedidosDeVaga400} 400w, ${imgPedidosDeVaga750} 750w`,
    width: 750,
    height: 1623,
    kind: 'phone',
  },
  'pedir-vaga': {
    src: imgPedirVaga400,
    full: imgPedirVaga750,
    srcSet: `${imgPedirVaga400} 400w, ${imgPedirVaga750} 750w`,
    width: 750,
    height: 1623,
    kind: 'phone',
  },
  'perfil-bloqueados': {
    src: imgPerfilBloqueados400,
    full: imgPerfilBloqueados750,
    srcSet: `${imgPerfilBloqueados400} 400w, ${imgPerfilBloqueados750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'perfil-onde-joga': {
    src: imgPerfilOndeJoga400,
    full: imgPerfilOndeJoga750,
    srcSet: `${imgPerfilOndeJoga400} 400w, ${imgPerfilOndeJoga750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'perfil-privacidade': {
    src: imgPerfilPrivacidade400,
    full: imgPerfilPrivacidade750,
    srcSet: `${imgPerfilPrivacidade400} 400w, ${imgPerfilPrivacidade750} 750w`,
    width: 750,
    height: 2240,
    kind: 'phone',
  },
  'perfil-publico-editar': {
    src: imgPerfilPublicoEditar400,
    full: imgPerfilPublicoEditar750,
    srcSet: `${imgPerfilPublicoEditar400} 400w, ${imgPerfilPublicoEditar750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'proximos-como-chegar': {
    src: imgProximosComoChegar400,
    full: imgProximosComoChegar750,
    srcSet: `${imgProximosComoChegar400} 400w, ${imgProximosComoChegar750} 750w`,
    width: 750,
    height: 1623,
    kind: 'phone',
  },
  'ranking-publico': {
    src: imgRankingPublico400,
    full: imgRankingPublico750,
    srcSet: `${imgRankingPublico400} 400w, ${imgRankingPublico750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'ranking-temporada': {
    src: imgRankingTemporada400,
    full: imgRankingTemporada750,
    srcSet: `${imgRankingTemporada400} 400w, ${imgRankingTemporada750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'seletor-liga': {
    src: imgSeletorLiga400,
    full: imgSeletorLiga750,
    srcSet: `${imgSeletorLiga400} 400w, ${imgSeletorLiga750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-addon': {
    src: imgTerminalAddon400,
    full: imgTerminalAddon750,
    srcSet: `${imgTerminalAddon400} 400w, ${imgTerminalAddon750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-adicionar': {
    src: imgTerminalAdicionar400,
    full: imgTerminalAdicionar750,
    srcSet: `${imgTerminalAdicionar400} 400w, ${imgTerminalAdicionar750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  // SPEC-20261202-1956: gerado pela suíte `tools-ia/suites/1956/ui-1956.mjs --print` (375×812 @2x), não pelo manual-prints.mjs
  'terminal-blinds': {
    src: imgTerminalBlinds400,
    full: imgTerminalBlinds750,
    srcSet: `${imgTerminalBlinds400} 400w, ${imgTerminalBlinds750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'terminal-eliminar': {
    src: imgTerminalEliminar400,
    full: imgTerminalEliminar750,
    srcSet: `${imgTerminalEliminar400} 400w, ${imgTerminalEliminar750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-historico': {
    src: imgTerminalHistorico400,
    full: imgTerminalHistorico750,
    srcSet: `${imgTerminalHistorico400} 400w, ${imgTerminalHistorico750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-iniciar': {
    src: imgTerminalIniciar400,
    full: imgTerminalIniciar750,
    srcSet: `${imgTerminalIniciar400} 400w, ${imgTerminalIniciar750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-mais': {
    src: imgTerminalMais400,
    full: imgTerminalMais750,
    srcSet: `${imgTerminalMais400} 400w, ${imgTerminalMais750} 750w`,
    width: 750,
    height: 1624,
    kind: 'phone',
  },
  'terminal-mesa': {
    src: imgTerminalMesa400,
    full: imgTerminalMesa750,
    srcSet: `${imgTerminalMesa400} 400w, ${imgTerminalMesa750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-mesas': {
    src: imgTerminalMesas400,
    full: imgTerminalMesas750,
    srcSet: `${imgTerminalMesas400} 400w, ${imgTerminalMesas750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-pagar': {
    src: imgTerminalPagar400,
    full: imgTerminalPagar750,
    srcSet: `${imgTerminalPagar400} 400w, ${imgTerminalPagar750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-pagar-qr': {
    src: imgTerminalPagarQr400,
    full: imgTerminalPagarQr750,
    srcSet: `${imgTerminalPagarQr400} 400w, ${imgTerminalPagarQr750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-pago': {
    src: imgTerminalPago400,
    full: imgTerminalPago750,
    srcSet: `${imgTerminalPago400} 400w, ${imgTerminalPago750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-rebuy': {
    src: imgTerminalRebuy400,
    full: imgTerminalRebuy750,
    srcSet: `${imgTerminalRebuy400} 400w, ${imgTerminalRebuy750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-som': {
    src: imgTerminalSom400,
    full: imgTerminalSom750,
    srcSet: `${imgTerminalSom400} 400w, ${imgTerminalSom750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-telao': {
    src: imgTerminalTelao400,
    full: imgTerminalTelao750,
    srcSet: `${imgTerminalTelao400} 400w, ${imgTerminalTelao750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-timebank': {
    src: imgTerminalTimebank400,
    full: imgTerminalTimebank750,
    srcSet: `${imgTerminalTimebank400} 400w, ${imgTerminalTimebank750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'terminal-timebank-contagem': {
    src: imgTerminalTimebankContagem400,
    full: imgTerminalTimebankContagem750,
    srcSet: `${imgTerminalTimebankContagem400} 400w, ${imgTerminalTimebankContagem750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'torneio-editar-andamento': {
    src: imgTorneioEditarAndamento400,
    full: imgTorneioEditarAndamento750,
    srcSet: `${imgTorneioEditarAndamento400} 400w, ${imgTorneioEditarAndamento750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'torneio-novo': {
    src: imgTorneioNovo400,
    full: imgTorneioNovo750,
    srcSet: `${imgTorneioNovo400} 400w, ${imgTorneioNovo750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'torneio-novo-dealers': {
    src: imgTorneioNovoDealers400,
    full: imgTorneioNovoDealers750,
    srcSet: `${imgTorneioNovoDealers400} 400w, ${imgTorneioNovoDealers750} 750w`,
    width: 750,
    height: 1520,
    kind: 'phone',
  },
  'torneio-publico': {
    src: imgTorneioPublico400,
    full: imgTorneioPublico750,
    srcSet: `${imgTorneioPublico400} 400w, ${imgTorneioPublico750} 750w`,
    width: 750,
    height: 1623,
    kind: 'phone',
  },
  'torneios-perto': {
    src: imgTorneiosPerto400,
    full: imgTorneiosPerto750,
    srcSet: `${imgTorneiosPerto400} 400w, ${imgTorneiosPerto750} 750w`,
    width: 750,
    height: 1623,
    kind: 'phone',
  },
  'tv-aguardando': {
    src: imgTvAguardando640,
    full: imgTvAguardando1280,
    srcSet: `${imgTvAguardando640} 640w, ${imgTvAguardando1280} 1280w`,
    width: 1280,
    height: 720,
    kind: 'wide',
  },
  'tv-telao': {
    src: imgTvTelao640,
    full: imgTvTelao1280,
    srcSet: `${imgTvTelao640} 640w, ${imgTvTelao1280} 1280w`,
    width: 1280,
    height: 720,
    kind: 'wide',
  },
} as const satisfies Record<string, ManualImage>

export type ManualImageKey = keyof typeof MANUAL_IMAGES
