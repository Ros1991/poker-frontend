import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { useForm, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft, Minus, Plus } from 'lucide-react'
import * as tournamentsApi from '../../api/tournaments.api'
import * as homeGamesApi from '../../api/homeGames.api'
import * as rankingsApi from '../../api/rankings.api'
import * as blindStructuresApi from '../../api/blindStructures.api'
import * as costExtrasApi from '../../api/costExtras.api'
import { COST_TYPE_DEFAULT } from '../../types/costExtra.types'
import { isPlanLimitError } from '../../api/client'
import { hasFeature, MY_PLAN_QUERY_KEY } from '../../hooks/usePlan'
import { Button } from '../../components/ui/Button'
import { NumberInput } from '../../components/ui/NumberInput'
import { FormPageBar } from '../../components/ui/FormTopBar'
import { Input } from '../../components/ui/Input'
import { PixKeyInput } from '../../components/pix/PixKeyInput'
import { KnockoutFields } from '../../components/tournament/KnockoutFields'
import { TimebankFields } from '../../components/tournament/TimebankFields'
import { PublicityFields } from '../../components/tournament/PublicityFields'
import { SeasonFinalFields } from '../../components/tournament/SeasonFinalFields'
import { SatelliteFields } from '../../components/tournament/SatelliteFields'
import { EMPTY_PUBLICITY, publicityFieldErrors, publicityPayload, type PublicityErrors, type PublicityValues } from '../../components/tournament/publicity'
import { TIMEBANK_DEFAULT_SECONDS, timebankFieldErrors } from '../../utils/timebank'
import { checkPixKey, toPixKeyPayload, type PixKeyType } from '../../utils/pix'
import { bountyError, knockoutTypeOf } from '../../utils/knockout'
import { suggestedRankingId, suggestedStructureId } from '../../utils/tournamentSuggestions'
import { bonusChipsError, isSatellite, isSeasonFinal, parseBonusChips } from '../../utils/seasonFinal'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { tournamentDashboardPath } from '../../constants/routes'
import type { BonusChipsRow, FinalEligibility, SatelliteContribMode, Tournament } from '../../types/tournament.types'

const tournamentSchema = z.object({
  name: z.string().min(1, 'Nome obrigatório'),
  date: z.string().min(1, 'Data obrigatória'),
  rankingId: z.string().optional(),
  blindStructureId: z.string().optional(),
  buyInAmount: z.coerce.number().min(0, 'Valor inválido'),
  rebuyAmount: z.coerce.number().min(0, 'Valor inválido'),
  addonAmount: z.coerce.number().min(0, 'Valor inválido'),
  startingStack: z.coerce.number().min(1, 'Stack inválido'),
  rebuyStack: z.coerce.number().min(0, 'Valor inválido'),
  addonStack: z.coerce.number().min(0, 'Valor inválido'),
  maxRebuys: z.coerce.number().min(0, 'Valor inválido'),
  addonAllowed: z.boolean(),
  // Máximo de add-ons por jogador (SPEC-20261027-1311): 0 = ilimitado, padrão 1; conferido abaixo só com add-on permitido.
  // Campo vazio vira NaN (e não 0 = ilimitado sem aviso), igual ao formulário da estrutura de blinds
  maxAddons: z.preprocess((v) => (v === '' || v == null ? Number.NaN : Number(v)), z.number().or(z.nan())),
  seatsPerTable: z.coerce.number().min(2, 'Mínimo 2').max(12, 'Máximo 12'),
  responsiblePixKey: z.string().optional(),
  staffAmount: z.coerce.number().min(0, 'Valor inválido'),
  rankingContribMode: z.enum(['PerPlayer', 'Percent']),
  rankingContribValue: z.coerce.number().min(0, 'Valor inválido'),
  // Knockout (SPEC-20261026-1909): formato e bounty (texto do campo; conferido no envio com bountyError)
  knockoutType: z.enum(['None', 'Simple', 'Progressive']),
  bountyAmount: z.string(),
  // Timebank (SPEC-20261029-1722): liga/desliga e o texto dos campos (conferidos no envio com timebankFieldErrors)
  timebankEnabled: z.boolean(),
  timebankCount: z.string(),
  timebankSeconds: z.string(),
  // Final da temporada (SPEC-20261210-1358): liga/desliga, quem joga (texto do Top N conferido no envio) e os pontos
  isSeasonFinal: z.boolean(),
  finalEligibility: z.enum(['Everyone', 'TopN']),
  finalTopN: z.string(),
  countsForRanking: z.boolean(),
  // Satélite do final (SPEC-20261210-1359): liga/desliga, o final, o modo e o texto do valor (conferido no envio)
  isSatellite: z.boolean(),
  seasonFinalTournamentId: z.string(),
  satelliteContribMode: z.enum(['Percent', 'Fixed']),
  satelliteContribValue: z.string(),
  // Vagas no final (SPEC-20261210-1400): texto do campo (vazio = sem vagas; conferido no envio)
  satelliteSeats: z.string(),
}).superRefine((v, ctx) => {
  // Mesmo limite do servidor (0 a 99, inteiro); campo escondido (add-on desmarcado) não trava o envio
  if (v.addonAllowed && (!Number.isInteger(v.maxAddons) || v.maxAddons < 0 || v.maxAddons > 99))
    ctx.addIssue({ code: 'custom', path: ['maxAddons'], message: 'Use de 0 (ilimitado) a 99' })
})

type TournamentFormData = z.infer<typeof tournamentSchema>

/** Mesmo limite do backend (TournamentService.MaxDealerCount). */
const MAX_DEALERS = 20

/** Edição com o home game ainda carregando (ou com a leitura falhando): salvar espera (revisão da SPEC-20261103-1927) */
const HOME_GAME_WAIT_TEXT = 'Aguarde carregar o home game do torneio para salvar.'

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

/**
 * Algum valor que mexe no dinheiro mudou (SPEC-20261103-1927)? Nulo e zero são iguais, como no servidor; a contribuição ao
 * ranking sem valor não conta.
 */
function moneyChangedFrom(
  a: Pick<Tournament, 'buyInAmount' | 'rebuyAmount' | 'addonAmount' | 'staffAmount' | 'rankingContribMode' | 'rankingContribValue' | 'knockoutType' | 'bountyAmount'>,
  b: typeof a,
): boolean {
  const n = (v: number | null | undefined) => v ?? 0
  const ranking = (t: typeof a) => (t.rankingContribMode && n(t.rankingContribValue) > 0 ? `${t.rankingContribMode}:${n(t.rankingContribValue)}` : '')
  return (
    n(a.buyInAmount) !== n(b.buyInAmount) ||
    n(a.rebuyAmount) !== n(b.rebuyAmount) ||
    n(a.addonAmount) !== n(b.addonAmount) ||
    n(a.staffAmount) !== n(b.staffAmount) ||
    ranking(a) !== ranking(b) ||
    a.knockoutType !== b.knockoutType ||
    n(a.bountyAmount) !== n(b.bountyAmount)
  )
}

export function TournamentFormPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const queryClient = useQueryClient()

  // Modo edicao: /tournaments/:id/edit (id e o tournamentId)
  // Modo criacao: /home-games/:id/tournaments/new (id e o homeGameId)
  const isEditMode = location.pathname.endsWith('/edit')
  const tournamentId = isEditMode ? id : undefined

  // Em modo criacao, homeGameId vem da URL. Em edicao, virá do torneio carregado.
  const { data: existingTournament, isLoading: tournamentLoading } = useQuery({
    queryKey: ['tournament', tournamentId],
    queryFn: () => tournamentsApi.getById(tournamentId!),
    enabled: !!tournamentId,
  })

  const homeGameId = isEditMode ? existingTournament?.homeGameId : id

  // Torneio iniciado também se edita (SPEC-20261103-1927): depois de começar, a estrutura de blinds e o formato knockout
  // ficam travados (os níveis se editam na aba Blinds); com inscritos, mudar valores recalcula o devido de cada jogador e os
  // totais (o servidor faz). Com a premiação confirmada, os valores (e o ranking) ficam travados: desfaz-se a confirmação na
  // Premiação. "Começou" é a regra do relógio no servidor (IsBeforeStart): inscrições abertas ainda trocam estrutura e formato
  const started =
    isEditMode &&
    !!existingTournament &&
    existingTournament.status !== 'Draft' &&
    existingTournament.status !== 'OpenForRegistration'
  const hasEntries = isEditMode && (existingTournament?.totalEntries ?? 0) > 0
  const moneyLocked = isEditMode && !!existingTournament?.prizeConfirmed
  const MONEY_LOCKED_TEXT = 'A premiação já foi confirmada: para mudar este valor, desfaça a confirmação na aba Premiação.'

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    watch,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<TournamentFormData>({
    resolver: zodResolver(tournamentSchema) as Resolver<TournamentFormData>,
    defaultValues: {
      name: '',
      date: '',
      rankingId: '',
      blindStructureId: '',
      buyInAmount: 0,
      rebuyAmount: 0,
      addonAmount: 0,
      startingStack: 0,
      rebuyStack: 0,
      addonStack: 0,
      maxRebuys: 0,
      addonAllowed: true,
      maxAddons: 1,
      seatsPerTable: 9,
      responsiblePixKey: '',
      staffAmount: 0,
      rankingContribMode: 'PerPlayer',
      rankingContribValue: 0,
      knockoutType: 'None',
      bountyAmount: '',
      timebankEnabled: false,
      timebankCount: '3',
      timebankSeconds: String(TIMEBANK_DEFAULT_SECONDS),
      isSeasonFinal: false,
      finalEligibility: 'Everyone',
      finalTopN: '',
      countsForRanking: false,
      isSatellite: false,
      seasonFinalTournamentId: '',
      satelliteContribMode: 'Percent',
      satelliteContribValue: '',
      satelliteSeats: '',
    },
  })

  const selectedBlindStructureId = watch('blindStructureId')
  // Bônus de fichas por posição no ranking (SPEC-20261210-1400): fora do zod (tabela por posição, conferida no envio)
  const [bonusEnabled, setBonusEnabled] = useState(false)
  const [bonusRows, setBonusRows] = useState<BonusChipsRow[]>([])
  const [bonusError, setBonusError] = useState<string | null>(null)
  // PIX do dia (SPEC-20261023-1218): texto do campo no form; o tipo escolhido (null = automático) fica aqui
  const pixKeyValue = watch('responsiblePixKey') ?? ''
  const [pixKeyType, setPixKeyType] = useState<PixKeyType | null>(null)
  // Divulgação (SPEC-20261108-1639): fora do zod (campos simples, validados no envio com publicityFieldErrors)
  const [publicity, setPublicity] = useState<PublicityValues>(EMPTY_PUBLICITY)
  const [publicityErrors, setPublicityErrors] = useState<PublicityErrors>({})
  // Em modo edicao, nao queremos sobrescrever os valores carregados quando
  // o formulario faz reset() com o blindStructureId original. Guardamos esse
  // id inicial para ignorar a primeira execucao do prefill.
  const initialLoadedStructureIdRef = useRef<string | null>(null)

  // Home game info (para mostrar o nome)
  const {
    data: homeGame,
    isError: homeGameFailed,
    isFetching: homeGameFetching,
    refetch: refetchHomeGame,
  } = useQuery({
    queryKey: ['homeGame', homeGameId],
    queryFn: () => homeGamesApi.getById(homeGameId!),
    enabled: !!homeGameId,
  })
  // Edição sem o home game (ainda carregando ou a leitura falhou): o plano é desconhecido e os campos de staff, ranking e PIX
  // do dia nem aparecem — antes, salvar assim tirava o staff e o ranking de todos os jogadores e apagava o PIX do dia (revisão
  // da SPEC-20261103-1927; o servidor agora também mantém o campo ausente). Salvar fica desligado até ele chegar
  const waitingHomeGame = isEditMode && !homeGame

  // Recursos do plano do DONO do home game (SPEC-20261023-1205). Só decide com o home game
  // carregado: sem Payments somem staff, contribuição/ranking e PIX do dia (no Mesa o torneio não
  // cria custos automáticos — D3); sem Rankings a lista nem é consultada (daria 402); sem Tables
  // some "Jogadores por mesa".
  const planKnown = !!homeGame
  const canPay = planKnown && hasFeature(homeGame?.planFeatures, 'Payments')
  const canRank = planKnown && hasFeature(homeGame?.planFeatures, 'Rankings')
  const canTables = planKnown && hasFeature(homeGame?.planFeatures, 'Tables')
  // Custos padrão da estrutura e custo de dealer só com CostExtras (no Mesa o backend não copia nada)
  const canCosts = planKnown && hasFeature(homeGame?.planFeatures, 'CostExtras')
  const showRanking = canPay && canRank
  // Final da temporada e satélite mexem no dinheiro de outro torneio/ranking: só quem gerencia o home game (dono, membro
  // administrador ou Admin) vê os cartões; o membro comum edita o resto e o servidor mantém o tipo gravado (SPEC-20261210-1359)
  const canManageHomeGame = homeGame?.canManage !== false
  const showKindCards = showRanking && canManageHomeGame
  // "Quantos dealers neste torneio?" (SPEC-20261023-1215): de 0 a 20, começa em 1
  const [dealerCount, setDealerCount] = useState(1)

  // Rankings do home game
  const { data: rankings } = useQuery({
    queryKey: ['rankings', homeGameId],
    queryFn: () => rankingsApi.getAll(homeGameId!),
    enabled: !!homeGameId && canRank,
  })

  // Finais da temporada em aberto do home game (SPEC-20261210-1359): o seletor do cartão "Satélite do final"
  const { data: openFinals } = useQuery({
    queryKey: ['season-finals', homeGameId],
    queryFn: () => tournamentsApi.getOpenSeasonFinals(homeGameId!),
    enabled: !!homeGameId && showKindCards,
  })

  // Estruturas do home game (+ globais)
  const { data: blindStructures } = useQuery({
    queryKey: ['blindStructures', homeGameId],
    queryFn: () => blindStructuresApi.getAll({ homeGameId }),
    enabled: !!homeGameId,
  })

  // Torneios do clube, só na criação, para sugerir a estrutura do último criado (SPEC-20261105-1708). A lista vem pela data
  // do torneio (sem os cancelados); entre os 100 mais recentes, o último criado é o de `createdAt` mais novo
  const { data: recentTournaments, isError: recentTournamentsFailed } = useQuery({
    queryKey: ['tournaments', homeGameId, 'suggestion'],
    queryFn: () => tournamentsApi.getAll(homeGameId!, { page: 1, pageSize: 100 }),
    enabled: !isEditMode && !!homeGameId,
    retry: false,
  })

  // Sugestões da criação (SPEC-20261105-1708), uma vez cada e só se o campo ainda está vazio: o ranking mais recente do
  // clube (quando o plano tem rankings) e a estrutura do último torneio criado (ou a mais recente). A estrutura entra
  // pelo mesmo campo da escolha na mão, então o pré-preenchimento abaixo aplica os padrões dela (valores, custos, timebank,
  // knockout). Nunca na edição; a pessoa troca ou tira as duas à vontade.
  const suggestionApplied = useRef({ structure: false, ranking: false })
  useEffect(() => {
    if (isEditMode || suggestionApplied.current.structure || !blindStructures) return
    if (!recentTournaments && !recentTournamentsFailed) return
    suggestionApplied.current.structure = true
    if (getValues('blindStructureId')) return
    const suggested = suggestedStructureId(recentTournaments?.data ?? [], blindStructures, homeGameId)
    if (suggested) setValue('blindStructureId', suggested)
  }, [isEditMode, blindStructures, recentTournaments, recentTournamentsFailed, homeGameId, getValues, setValue])

  useEffect(() => {
    if (isEditMode || suggestionApplied.current.ranking || !showRanking || !rankings) return
    suggestionApplied.current.ranking = true
    if (getValues('rankingId')) return
    const suggested = suggestedRankingId(rankings)
    if (suggested) setValue('rankingId', suggested)
  }, [isEditMode, showRanking, rankings, getValues, setValue])

  // Custos padrão da estrutura escolhida (SPEC-20261023-1215). Na criação todos entram (prévia só leitura);
  // na edição só no caso "rascunho sem estrutura recebe a primeira" e se o torneio ainda não tem custo Padrão
  // (o backend aplica a mesma regra); trocar de estrutura não mexe nos custos já lançados.
  const selectedStructure = blindStructures?.find((bs) => bs.id === selectedBlindStructureId)
  const hadNoStructure = isEditMode && !!existingTournament && !existingTournament.blindStructureId
  const { data: existingCosts } = useQuery({
    queryKey: ['costExtras', tournamentId],
    queryFn: () => costExtrasApi.getAll(tournamentId!),
    enabled: hadNoStructure && canCosts && !!tournamentId,
  })
  const alreadyHasDefaults = (existingCosts ?? []).some((c) => c.costType === COST_TYPE_DEFAULT)
  const structureCosts = [...(selectedStructure?.defaultCosts ?? [])].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  )
  const structureDealerFee =
    selectedStructure?.defaultHasDealer && (selectedStructure.defaultDealerFee ?? 0) > 0
      ? (selectedStructure.defaultDealerFee as number)
      : null
  const defaultsApply =
    canCosts &&
    !!selectedStructure &&
    (!isEditMode || (hadNoStructure && existingCosts !== undefined && !alreadyHasDefaults))
  const showDefaultsPreview = defaultsApply && (structureCosts.length > 0 || structureDealerFee != null)
  const askDealers = defaultsApply && structureDealerFee != null
  const isSwitchingStructure =
    isEditMode &&
    !!existingTournament?.blindStructureId &&
    !!selectedBlindStructureId &&
    selectedBlindStructureId !== existingTournament.blindStructureId
  const fixedCostsTotal = structureCosts.reduce((sum, c) => sum + c.amount, 0)
  const dealerTotal = askDealers ? dealerCount * (structureDealerFee ?? 0) : 0
  const previewTotal = fixedCostsTotal + dealerTotal

  // Pre-preencher valores ao selecionar estrutura
  useEffect(() => {
    if (!selectedBlindStructureId) return
    // Em modo edicao, pula o prefill quando o id e o mesmo que foi carregado
    // inicialmente do torneio (para nao sobrescrever overrides do usuario).
    if (
      isEditMode &&
      initialLoadedStructureIdRef.current === selectedBlindStructureId
    ) {
      return
    }
    const structure = blindStructures?.find(
      (bs) => bs.id === selectedBlindStructureId,
    )
    if (!structure) return

    if (structure.defaultBuyIn != null)
      setValue('buyInAmount', structure.defaultBuyIn)
    if (structure.defaultRebuy != null)
      setValue('rebuyAmount', structure.defaultRebuy)
    if (structure.defaultAddon != null)
      setValue('addonAmount', structure.defaultAddon)
    if (structure.defaultStartingStack != null)
      setValue('startingStack', structure.defaultStartingStack)
    if (structure.defaultRebuyStack != null)
      setValue('rebuyStack', structure.defaultRebuyStack)
    if (structure.defaultAddonStack != null)
      setValue('addonStack', structure.defaultAddonStack)
    if (structure.defaultMaxRebuys != null)
      setValue('maxRebuys', structure.defaultMaxRebuys)
    if (structure.defaultAddonAllowed != null)
      setValue('addonAllowed', structure.defaultAddonAllowed)
    if (structure.defaultMaxAddons != null)
      setValue('maxAddons', structure.defaultMaxAddons)
    if (structure.defaultSeatsPerTable != null)
      setValue('seatsPerTable', structure.defaultSeatsPerTable)
    if (structure.defaultStaffAmount != null)
      setValue('staffAmount', structure.defaultStaffAmount)
    if (structure.defaultRankingContribMode)
      setValue(
        'rankingContribMode',
        structure.defaultRankingContribMode as 'PerPlayer' | 'Percent',
      )
    if (structure.defaultRankingContribValue != null)
      setValue('rankingContribValue', structure.defaultRankingContribValue)
    // Knockout padrão da estrutura (SPEC-20261026-1909): formato e bounty herdados; o organizador pode trocar abaixo
    if (structure.defaultKnockoutType) {
      setValue('knockoutType', knockoutTypeOf({ knockoutType: structure.defaultKnockoutType }))
      setValue('bountyAmount', structure.defaultBountyAmount != null ? String(structure.defaultBountyAmount) : '')
      clearErrors('bountyAmount')
    }
    // Timebank padrão da estrutura (SPEC-20261029-1722): ligado com a quantidade e os segundos dela; estrutura sem timebank
    // desliga (o organizador pode ligar abaixo)
    const tbCount = structure.defaultTimebankCount ?? 0
    setValue('timebankEnabled', tbCount > 0)
    if (tbCount > 0) {
      setValue('timebankCount', String(tbCount))
      setValue('timebankSeconds', String(structure.defaultTimebankSeconds ?? TIMEBANK_DEFAULT_SECONDS))
    }
    clearErrors(['timebankCount', 'timebankSeconds'])
  }, [selectedBlindStructureId, blindStructures, setValue, clearErrors])

  // O <select> só mostra o valor quando a opção já existe: se o torneio carregou antes da lista de estruturas, o
  // campo aparecia como "Selecione..." (o formulário guardava o id certo). Reaplica o valor quando a lista chega.
  useEffect(() => {
    if (!isEditMode || !blindStructures) return
    const current = getValues('blindStructureId')
    if (current) setValue('blindStructureId', current)
  }, [isEditMode, blindStructures, getValues, setValue])

  // Mesmo caso do ranking (revisão da SPEC-20261103-1927): a lista só é pedida depois do home game, então o seletor aparecia
  // como "Nenhum" com o ranking do torneio guardado no formulário — e, travado pela premiação confirmada, não dava nem para
  // conferir. Reaplica o valor quando a lista chega
  useEffect(() => {
    if (!isEditMode || !rankings) return
    const current = getValues('rankingId')
    if (current) setValue('rankingId', current)
  }, [isEditMode, rankings, getValues, setValue])

  // Pre-preencher campos em modo edicao
  useEffect(() => {
    if (!isEditMode || !existingTournament) return
    // Formato datetime-local: yyyy-MM-ddTHH:mm
    const dateStr = existingTournament.date
      ? new Date(existingTournament.date).toISOString().slice(0, 16)
      : ''
    initialLoadedStructureIdRef.current =
      existingTournament.blindStructureId ?? null
    reset({
      name: existingTournament.name,
      date: dateStr,
      rankingId: existingTournament.rankingId ?? '',
      blindStructureId: existingTournament.blindStructureId ?? '',
      buyInAmount: existingTournament.buyInAmount,
      rebuyAmount: existingTournament.rebuyAmount,
      addonAmount: existingTournament.addonAmount,
      startingStack: existingTournament.startingStack,
      rebuyStack: existingTournament.rebuyStack ?? 0,
      addonStack: existingTournament.addonStack ?? 0,
      maxRebuys: existingTournament.maxRebuys,
      addonAllowed: existingTournament.addonAllowed,
      maxAddons: existingTournament.maxAddons ?? 1,
      seatsPerTable: existingTournament.seatsPerTable,
      responsiblePixKey: existingTournament.responsiblePixKey ?? '',
      staffAmount: existingTournament.staffAmount ?? 0,
      rankingContribMode:
        (existingTournament.rankingContribMode as 'PerPlayer' | 'Percent') ??
        'PerPlayer',
      rankingContribValue: existingTournament.rankingContribValue ?? 0,
      knockoutType: knockoutTypeOf(existingTournament),
      bountyAmount: existingTournament.bountyAmount != null ? String(existingTournament.bountyAmount) : '',
      timebankEnabled: (existingTournament.timebankCount ?? 0) > 0,
      timebankCount: String(existingTournament.timebankCount ?? 3),
      timebankSeconds: String(existingTournament.timebankSeconds ?? TIMEBANK_DEFAULT_SECONDS),
      // Final da temporada (SPEC-20261210-1358)
      isSeasonFinal: isSeasonFinal(existingTournament),
      finalEligibility: existingTournament.finalEligibility === 'TopN' ? 'TopN' : 'Everyone',
      finalTopN: existingTournament.finalTopN != null ? String(existingTournament.finalTopN) : '',
      countsForRanking: existingTournament.countsForRanking ?? false,
      // Satélite do final (SPEC-20261210-1359)
      isSatellite: isSatellite(existingTournament),
      seasonFinalTournamentId: existingTournament.seasonFinalTournamentId ?? '',
      satelliteContribMode: existingTournament.satelliteContribMode === 'Fixed' ? 'Fixed' : 'Percent',
      satelliteContribValue: existingTournament.satelliteContribValue != null ? String(existingTournament.satelliteContribValue) : '',
      satelliteSeats: existingTournament.satelliteSeats ? String(existingTournament.satelliteSeats) : '',
    })
    // Bônus de fichas por posição (SPEC-20261210-1400)
    const bonus = parseBonusChips(existingTournament.rankingBonusChips)
    setBonusRows(bonus)
    setBonusEnabled(bonus.length > 0)
    setBonusError(null)
    // Divulgação (SPEC-20261108-1639)
    setPublicity({
      isPublic: existingTournament.isPublic ?? false,
      publicDescription: existingTournament.publicDescription ?? '',
      maxPlayers: existingTournament.maxPlayers != null ? String(existingTournament.maxPlayers) : '',
      showOrganizerWhatsapp: existingTournament.showOrganizerWhatsapp ?? false,
    })
  }, [isEditMode, existingTournament, reset])

  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      tournamentsApi.create(
        homeGameId!,
        data as unknown as Parameters<typeof tournamentsApi.create>[1],
      ),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tournaments'] })
      // Uso da semana (torneios nos últimos 7 dias) mudou
      void queryClient.invalidateQueries({ queryKey: MY_PLAN_QUERY_KEY })
      toast.success('Torneio criado com sucesso!')
      navigate(tournamentDashboardPath(data.id))
    },
    onError: (err: unknown) => {
      // 402 (ex.: limite de torneios da semana): o modal de upgrade já abriu com a contagem regressiva
      if (isPlanLimitError(err)) {
        void queryClient.invalidateQueries({ queryKey: MY_PLAN_QUERY_KEY })
        return
      }
      const resp = (err as { response?: { status?: number; data?: { message?: string } } })?.response
      const msg = resp?.data?.message
      console.error('Erro ao criar torneio:', resp?.status, msg, err)
      toast.error(msg || `Erro ao criar torneio (${resp?.status || 'desconhecido'}).`)
    },
  })

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      tournamentsApi.update(
        homeGameId!,
        tournamentId!,
        data as unknown as Parameters<typeof tournamentsApi.update>[2],
      ),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tournaments'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
      // Valores mudados recalculam o devido, os custos automáticos e os totais (SPEC-20261103-1927)
      for (const key of ['entries', 'costExtras', 'paymentSummary', 'paymentTotalsByMethod', 'paymentBreakdown', 'pixSuggestions', 'history'])
        queryClient.invalidateQueries({ queryKey: [key, tournamentId] })
      const recalculated = hasEntries && !!existingTournament && moneyChangedFrom(existingTournament, data)
      toast.success(
        recalculated
          ? 'Torneio atualizado! O que cada jogador deve foi recalculado.'
          : 'Torneio atualizado com sucesso!',
      )
      navigate(tournamentDashboardPath(data.id))
    },
    onError: (err: unknown) => {
      if (isPlanLimitError(err)) return
      const resp = (err as { response?: { status?: number; data?: { message?: string } } })?.response
      const msg = resp?.data?.message
      console.error('Erro ao atualizar torneio:', resp?.status, msg, err)
      toast.error(msg || `Erro ao atualizar torneio (${resp?.status || 'desconhecido'}).`)
    },
  })

  function onSubmit(data: TournamentFormData) {
    // Mesmo com o botão desligado (Enter num campo): sem o home game o envio sairia sem staff, ranking e PIX do dia
    if (waitingHomeGame) {
      toast.error(HOME_GAME_WAIT_TEXT)
      return
    }
    const hasRanking = showRanking && !!data.rankingId
    // Chave do dia no formato dos bancos: inválida ou ambígua (CPF × celular sem escolha) não deixa salvar
    const savedPix = existingTournament?.responsiblePixKey ?? null
    if (canPay) {
      const pixCheck = checkPixKey(data.responsiblePixKey, pixKeyType, savedPix)
      if (pixCheck.error) {
        setError('responsiblePixKey', { message: pixCheck.error }, { shouldFocus: true })
        toast.error(pixCheck.error)
        return
      }
    }
    const pix = toPixKeyPayload(data.responsiblePixKey, pixKeyType, savedPix)
    // Knockout (SPEC-20261026-1909): bounty obrigatório, menor que o buy-in e até o rebuy (o servidor confere de novo)
    const bounty = Number(data.bountyAmount) || 0
    const koError = bountyError(data.knockoutType, bounty, data.buyInAmount, data.rebuyAmount)
    if (koError) {
      setError('bountyAmount', { message: koError }, { shouldFocus: true })
      toast.error(koError)
      return
    }
    // Timebank (SPEC-20261029-1722): ligado, 1 a 99 por jogador e 5 a 300 segundos (o servidor confere de novo)
    if (data.timebankEnabled) {
      const tb = timebankFieldErrors(data.timebankCount, data.timebankSeconds)
      if (tb.count || tb.seconds) {
        if (tb.count) setError('timebankCount', { message: tb.count })
        if (tb.seconds) setError('timebankSeconds', { message: tb.seconds })
        document.getElementById(tb.count ? 'torneio-timebank-quantidade' : 'torneio-timebank-segundos')?.focus()
        toast.error(`Timebank: ${(tb.count ?? tb.seconds ?? '').toLowerCase()}.`)
        return
      }
    }
    // Final da temporada (SPEC-20261210-1358): precisa de ranking; Top N de 1 a 999 (o servidor confere de novo). Só quem
    // gerencia vê os cartões de tipo (final e satélite): sem eles, o tipo não vai no corpo e o servidor mantém o gravado
    const seasonFinal = showKindCards && data.isSeasonFinal
    // Satélite do final (SPEC-20261210-1359): exclusivo com o final; precisa do final e de um valor válido
    const satellite = showKindCards && !seasonFinal && data.isSatellite
    const contribText = String(data.satelliteContribValue).trim()
    const contribValue = Number(contribText.replace(',', '.'))
    // Vagas no final (SPEC-20261210-1400): vazio = sem vagas; com vagas, o aporte em dinheiro é opcional (vazio = só vagas)
    const seatsText = data.satelliteSeats.trim()
    const seatsValue = seatsText === '' ? null : Number(seatsText)
    const hasSeats = seatsValue != null && seatsValue > 0
    const hasCash = contribText !== ''
    if (satellite && !data.seasonFinalTournamentId) {
      setError('seasonFinalTournamentId', { message: 'Escolha o final que recebe o aporte.' })
      document.getElementById('torneio-satelite-final')?.focus()
      toast.error('Satélite do final: escolha o final que recebe o aporte.')
      return
    }
    if (satellite && seatsValue != null && (!Number.isInteger(seatsValue) || seatsValue < 0 || seatsValue > 999)) {
      setError('satelliteSeats', { message: 'Use de 1 a 999 (ou deixe em branco)' })
      document.getElementById('torneio-satelite-vagas')?.focus()
      toast.error('Satélite do final: vagas de 1 a 999 (ou em branco, sem vagas).')
      return
    }
    if (satellite && !hasSeats && !hasCash) {
      setError('satelliteContribValue', { message: 'Informe o aporte em dinheiro ou as vagas no final' })
      document.getElementById('torneio-satelite-valor')?.focus()
      toast.error('Satélite do final: informe o que vai para o final — vagas, um aporte em dinheiro, ou os dois.')
      return
    }
    if (
      satellite &&
      hasCash &&
      (!Number.isFinite(contribValue) || contribValue <= 0 || (data.satelliteContribMode === 'Percent' && contribValue > 100))
    ) {
      setError('satelliteContribValue', {
        message: data.satelliteContribMode === 'Percent' ? 'Use de 0,01 a 100' : 'Use um valor maior que zero',
      })
      document.getElementById('torneio-satelite-valor')?.focus()
      toast.error('Satélite do final: informe quanto vai para o final (percentual de 0,01 a 100 ou valor fixo maior que zero).')
      return
    }
    // Bônus de fichas por posição (SPEC-20261210-1400): tabela válida (o servidor confere de novo)
    const bonusIssue = seasonFinal && bonusEnabled ? bonusChipsError(bonusRows) : null
    if (bonusIssue) {
      setBonusError(bonusIssue)
      document.getElementById('torneio-final-bonus')?.focus()
      toast.error(`Bônus de fichas: ${bonusIssue}`)
      return
    }
    setBonusError(null)
    if (seasonFinal && !hasRanking) {
      setError('rankingId', { message: 'O final da temporada precisa de um ranking.' }, { shouldFocus: true })
      toast.error('Escolha o ranking da temporada: o final precisa de um.')
      return
    }
    const topN = Number(data.finalTopN)
    if (seasonFinal && data.finalEligibility === 'TopN' && (!Number.isInteger(topN) || topN < 1 || topN > 999)) {
      setError('finalTopN', { message: 'Use de 1 a 999' })
      document.getElementById('torneio-final-top-n')?.focus()
      toast.error('Final da temporada: informe quantos classificados jogam (Top N, de 1 a 999).')
      return
    }
    // Divulgação (SPEC-20261108-1639): descrição até 1.000 e vagas de 2 a 999 (o servidor confere de novo)
    const pubErrors = publicityFieldErrors(publicity)
    if (pubErrors.publicDescription || pubErrors.maxPlayers) {
      setPublicityErrors(pubErrors)
      document.getElementById(pubErrors.maxPlayers ? 'torneio-vagas' : 'torneio-descricao')?.focus()
      toast.error(pubErrors.maxPlayers ?? pubErrors.publicDescription ?? 'Confira a divulgação.')
      return
    }
    // Ranking (vínculo, modo e valor da contribuição) e staff só vão quando aparecem na tela: sem o campo no corpo, a edição
    // mantém o gravado (o servidor confere); "nenhum ranking" vai como null explícito
    const ranking = showRanking
      ? {
          rankingId: hasRanking ? data.rankingId : null,
          // Sem ranking vinculado, não faz sentido contribuição acumulada. O final da temporada não contribui para a
          // própria caixinha (SPEC-20261210-1358): vai sem modo e sem valor
          rankingContribMode: hasRanking && !seasonFinal ? data.rankingContribMode : null,
          rankingContribValue: hasRanking && !seasonFinal ? data.rankingContribValue : null,
          // Final da temporada e satélite: tipo, quem joga, pontos e aporte sempre explícitos quando os cartões aparecem
          // (só para quem gerencia); sem os cartões, o tipo não vai e o servidor mantém o gravado
          ...(showKindCards
            ? {
                kind: (satellite ? 'Satellite' : seasonFinal ? 'SeasonFinal' : 'Regular') as Tournament['kind'],
                finalEligibility: seasonFinal ? data.finalEligibility : 'Everyone',
                finalTopN: seasonFinal && data.finalEligibility === 'TopN' ? topN : null,
                countsForRanking: seasonFinal ? data.countsForRanking : false,
                // Bônus de fichas por posição (SPEC-20261210-1400): a tabela ordenada; null desliga
                rankingBonusChips:
                  seasonFinal && bonusEnabled && bonusRows.length > 0
                    ? JSON.stringify([...bonusRows].sort((a, b) => a.position - b.position))
                    : null,
                // Satélite (SPEC-20261210-1359): o final, o modo e o valor; null desliga. Com vagas (SPEC-20261210-1400) o
                // aporte em dinheiro é opcional: sem valor vai nulo
                seasonFinalTournamentId: satellite ? data.seasonFinalTournamentId : null,
                satelliteContribMode: satellite && hasCash ? data.satelliteContribMode : null,
                satelliteContribValue: satellite && hasCash ? contribValue : null,
                satelliteSeats: satellite && hasSeats ? seatsValue : null,
              }
            : {
                kind: undefined,
                finalEligibility: undefined,
                finalTopN: undefined,
                countsForRanking: undefined,
                rankingBonusChips: undefined,
                seasonFinalTournamentId: undefined,
                satelliteContribMode: undefined,
                satelliteContribValue: undefined,
                satelliteSeats: undefined,
              }),
        }
      : {
          rankingId: undefined,
          rankingContribMode: undefined,
          rankingContribValue: undefined,
          kind: undefined,
          finalEligibility: undefined,
          finalTopN: undefined,
          countsForRanking: undefined,
          rankingBonusChips: undefined,
          seasonFinalTournamentId: undefined,
          satelliteContribMode: undefined,
          satelliteContribValue: undefined,
          satelliteSeats: undefined,
        }
    const payload = {
      ...data,
      ...ranking,
      // Campos só do formulário (o `...ranking` já mandou kind, finalEligibility, finalTopN, countsForRanking e o satélite)
      isSeasonFinal: undefined,
      isSatellite: undefined,
      blindStructureId: data.blindStructureId || undefined,
      // 0 = "não informado" → backend guarda null e o telão usa o stack inicial
      rebuyStack: data.rebuyStack || undefined,
      addonStack: data.addonStack || undefined,
      // Máximo de add-ons (0 = ilimitado) só com add-on permitido e dentro do limite do servidor (0 a 99): com o
      // campo escondido (add-on desmarcado) o valor guardado não vai — o servidor herda (criação) ou mantém (edição)
      maxAddons:
        data.addonAllowed && Number.isInteger(data.maxAddons) && data.maxAddons >= 0 && data.maxAddons <= 99
          ? data.maxAddons
          : undefined,
      // Sem Payments no plano: nada de staff nem PIX do dia (o backend mantém o gravado na edição e força nulo na criação)
      staffAmount: canPay ? data.staffAmount : undefined,
      responsiblePixKey: canPay ? pix.key : undefined,
      responsiblePixKeyType: canPay ? pix.type : undefined,
      // Só quando a pergunta aparece (estrutura com dealer pago e plano com custos); vira "Dealers (N × R$ X)"
      dealerCount: askDealers ? dealerCount : undefined,
      // Formato sempre explícito (o servidor só herda da estrutura quando o campo não vem)
      knockoutType: data.knockoutType,
      bountyAmount: data.knockoutType !== 'None' ? bounty : null,
      // Timebank sempre explícito (0 = desligado); mudar a quantidade no rascunho reaplica nas inscrições
      timebankEnabled: undefined,
      timebankCount: data.timebankEnabled ? Number(data.timebankCount) : 0,
      timebankSeconds: data.timebankEnabled ? Number(data.timebankSeconds) : undefined,
      // Divulgação explícita (SPEC-20261108-1639): público, descrição, vagas (null = sem limite) e WhatsApp — só de quem
      // gerencia o home game (o membro comum não vê o cartão e não manda os campos; o servidor os ignoraria)
      ...(homeGame?.canManage ? publicityPayload(publicity) : {}),
    }
    if (isEditMode) {
      updateMutation.mutate(payload as Record<string, unknown>)
    } else {
      createMutation.mutate(payload as Record<string, unknown>)
    }
  }

  if (isEditMode && tournamentLoading) {
    return (
      <div className="flex h-full items-center justify-center py-20">
        <LoadingSpinner size="lg" text="Carregando torneio..." />
      </div>
    )
  }

  if (!homeGameId) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-text-secondary">Home game não encontrado.</p>
      </div>
    )
  }

  const isPending = createMutation.isPending || updateMutation.isPending
  // Salvar desligado enquanto salva e, na edição, até o home game chegar
  const saveDisabled = isPending || waitingHomeGame

  return (
    <div className="mx-auto max-w-2xl p-4 sm:p-6">
      {/* Celular (< sm, SPEC-20261027-2132): barra fixa no topo com X (= Cancelar), título e ✓ (= Salvar alterações / Criar torneio); o cabeçalho e o
          rodapé da página somem e os campos ganham o espaço. Do sm para cima, como antes */}
      <FormPageBar
        title={isEditMode ? 'Editar Torneio' : 'Novo Torneio'}
        subtitle={homeGame?.name}
        onCancel={() => navigate(-1)}
        cancelDisabled={isPending}
        submit={{
          label: isEditMode ? 'Salvar alterações' : 'Criar torneio',
          form: 'tournament-form',
          loading: isPending,
          disabled: saveDisabled,
        }}
      />
      <div className="mb-6 hidden items-center gap-3 sm:flex">
        <button
          onClick={() => navigate(-1)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            {isEditMode ? 'Editar Torneio' : 'Novo Torneio'}
          </h1>
          {homeGame && (
            <p className="text-sm text-text-secondary">{homeGame.name}</p>
          )}
        </div>
      </div>

      {/* Edição sem o home game: carregando ou a leitura falhou (salvar fica desligado até ele chegar) */}
      {waitingHomeGame &&
        (homeGameFailed && !homeGameFetching ? (
          <div
            role="alert"
            className="mb-4 flex flex-col gap-3 rounded-xl border border-accent-red/40 bg-accent-red-soft p-4 text-sm text-text-primary sm:flex-row sm:items-center sm:justify-between"
            data-edit-homegame-error
          >
            <p>
              Não foi possível carregar o home game deste torneio. Sem ele, a tela não mostra o staff, o ranking e o PIX do
              dia; tente de novo para poder salvar.
            </p>
            <Button type="button" variant="secondary" size="md" onClick={() => void refetchHomeGame()}>
              Tentar de novo
            </Button>
          </div>
        ) : (
          <p className="mb-4 text-sm text-text-secondary" data-edit-homegame-loading>
            Carregando o home game do torneio… Salvar fica liberado quando ele chegar.
          </p>
        ))}

      {/* Torneio com inscritos (e já iniciado): o que muda ao salvar (SPEC-20261103-1927) */}
      {(started || hasEntries) && (
        <div
          className="mb-4 rounded-xl border border-accent-blue/30 bg-accent-blue-soft p-4 text-sm text-text-primary"
          data-edit-recalc-notice
        >
          {started && <p className="font-semibold">Este torneio já começou.</p>}
          <p className={started ? 'mt-1' : undefined}>
            Mudar buy-in, rebuy, add-on, staff, contribuição ao ranking ou bounty recalcula o que cada jogador deve e os
            totais do torneio (premiação, custos e líquido). O que já foi pago fica como está.
          </p>
          {started && (
            <p className="mt-1 text-text-secondary">
              A estrutura de blinds e o formato do torneio não mudam mais. Fichas, limites, PIX, timebank, nome e data podem
              mudar sem mexer no dinheiro.
            </p>
          )}
          {moneyLocked && (
            <p className="mt-1 font-semibold text-accent-gold-deep" data-edit-money-locked>
              A premiação já foi confirmada: os valores e o ranking ficam travados. Para mudar, desfaça a confirmação na aba
              Premiação.
            </p>
          )}
        </div>
      )}

      <form
        id="tournament-form"
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-6 rounded-xl border border-border-default bg-bg-secondary p-6"
      >
        {/* Nome e Data */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Nome *"
            {...register('name')}
            error={errors.name?.message}
            placeholder="Torneio Sexta-Feira"
          />
          <Input
            label="Data *"
            type="datetime-local"
            {...register('date')}
            error={errors.date?.message}
          />
        </div>

        {/* PIX do responsável pelo torneio no dia (opcional) — só com Payments no plano. Aceita do jeito que a
            pessoa digita e grava no formato dos bancos (SPEC-20261023-1218) */}
        {canPay && (
          <PixKeyInput
            id="responsible-pix-key"
            label="PIX do responsável no dia (opcional)"
            value={pixKeyValue}
            onChange={(v) => {
              setValue('responsiblePixKey', v, { shouldDirty: true })
              clearErrors('responsiblePixKey')
            }}
            type={pixKeyType}
            onTypeChange={(t) => {
              setPixKeyType(t)
              clearErrors('responsiblePixKey')
            }}
            savedKey={existingTournament?.responsiblePixKey ?? null}
            error={errors.responsiblePixKey?.message}
          />
        )}

        {/* Estrutura e Ranking */}
        <div className={`grid gap-4 ${showRanking ? 'sm:grid-cols-2' : ''}`}>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text-secondary">
              Estrutura de Torneio
            </label>
            <select
              {...register('blindStructureId')}
              disabled={started}
              className="min-h-[44px] w-full rounded-lg border border-border-input bg-bg-input px-3 py-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Selecione...</option>
              {blindStructures?.map((bs) => (
                <option key={bs.id} value={bs.id}>
                  {bs.name}
                  {bs.defaultBuyIn
                    ? ` (R$ ${bs.defaultBuyIn.toFixed(0)})`
                    : ''}
                </option>
              ))}
            </select>
            <p className="text-xs text-text-secondary" data-structure-hint>
              {started
                ? 'A estrutura não muda depois que o torneio começa. Para mudar os níveis, use a aba Blinds do painel.'
                : 'Ao selecionar, os valores abaixo serão preenchidos automaticamente'}
            </p>
          </div>

          {showRanking && (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-text-secondary">
                Ranking
              </label>
              {/* Com a premiação confirmada, trocar o ranking pode recriar o custo do acumulado (o líquido mudaria) */}
              <select
                {...register('rankingId')}
                disabled={moneyLocked}
                title={moneyLocked ? MONEY_LOCKED_TEXT : undefined}
                className="min-h-[44px] w-full rounded-lg border border-border-input bg-bg-input px-3 py-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Nenhum</option>
                {rankings?.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                    {/* Temporada encerrada (SPEC-20261210-1358): o servidor recusa torneio novo nela */}
                    {r.closedAt && r.id !== existingTournament?.rankingId ? ' (temporada encerrada)' : ''}
                  </option>
                ))}
              </select>
              {errors.rankingId?.message && <p className="text-xs text-accent-red-deep">{errors.rankingId.message}</p>}
            </div>
          )}
        </div>

        {/* Final da temporada (SPEC-20261210-1358): só com Rankings no plano do dono (D10). Ao marcar, a caixinha do ranking
            escolhido vira premiação do torneio (D7); quem joga (todos ou o Top N, com confirmação) e se conta pontos (D5) */}
        {showKindCards && (
          <SeasonFinalFields
            idPrefix="torneio"
            enabled={watch('isSeasonFinal')}
            onEnabledChange={(v) => {
              setValue('isSeasonFinal', v, { shouldDirty: true })
              // Final e satélite são exclusivos (SPEC-20261210-1359): ligar um desliga o outro
              if (v) setValue('isSatellite', false, { shouldDirty: true })
              clearErrors(['finalTopN', 'rankingId'])
            }}
            eligibility={watch('finalEligibility')}
            onEligibilityChange={(v: FinalEligibility) => {
              setValue('finalEligibility', v, { shouldDirty: true })
              clearErrors('finalTopN')
            }}
            topN={watch('finalTopN') ?? ''}
            onTopNChange={(v) => {
              setValue('finalTopN', v, { shouldDirty: true })
              clearErrors('finalTopN')
            }}
            countsForRanking={watch('countsForRanking')}
            onCountsForRankingChange={(v) => setValue('countsForRanking', v, { shouldDirty: true })}
            ranking={rankings?.find((r) => r.id === watch('rankingId')) ?? null}
            topNError={errors.finalTopN?.message}
            takenAmount={
              isEditMode && existingTournament && isSeasonFinal(existingTournament) && existingTournament.rankingId === watch('rankingId')
                ? existingTournament.rankingPrizeTaken ?? 0
                : null
            }
            lockedReason={moneyLocked ? MONEY_LOCKED_TEXT : null}
            bonusEnabled={bonusEnabled}
            onBonusEnabledChange={(v) => {
              setBonusEnabled(v)
              setBonusError(null)
            }}
            bonusRows={bonusRows}
            onBonusRowsChange={(rows) => {
              setBonusRows(rows)
              setBonusError(null)
            }}
            bonusError={bonusError}
            startingStack={Number(watch('startingStack')) || 0}
          />
        )}

        {/* Satélite do final (SPEC-20261210-1359): só com Rankings no plano do dono e para quem gerencia. Ao finalizar o
            satélite, o aporte (percentual do pool líquido ou fixo) vai para a premiação do final escolhido; com vagas
            (SPEC-20261210-1400), os primeiros ganham a entrada paga no final */}
        {showKindCards && (
          <SatelliteFields
            idPrefix="torneio"
            enabled={watch('isSatellite')}
            onEnabledChange={(v) => {
              setValue('isSatellite', v, { shouldDirty: true })
              if (v) setValue('isSeasonFinal', false, { shouldDirty: true })
              clearErrors(['seasonFinalTournamentId', 'satelliteContribValue', 'satelliteSeats'])
            }}
            finals={openFinals?.filter((f) => f.tournamentId !== existingTournament?.id)}
            finalId={watch('seasonFinalTournamentId') ?? ''}
            onFinalChange={(v) => {
              setValue('seasonFinalTournamentId', v, { shouldDirty: true })
              clearErrors('seasonFinalTournamentId')
            }}
            finalError={errors.seasonFinalTournamentId?.message}
            mode={watch('satelliteContribMode')}
            onModeChange={(v: SatelliteContribMode) => {
              setValue('satelliteContribMode', v, { shouldDirty: true })
              clearErrors('satelliteContribValue')
            }}
            value={watch('satelliteContribValue') ?? ''}
            onValueChange={(v) => {
              setValue('satelliteContribValue', v, { shouldDirty: true })
              clearErrors('satelliteContribValue')
            }}
            valueError={errors.satelliteContribValue?.message}
            seats={watch('satelliteSeats') ?? ''}
            onSeatsChange={(v) => {
              setValue('satelliteSeats', v, { shouldDirty: true })
              clearErrors(['satelliteSeats', 'satelliteContribValue'])
            }}
            seatsError={errors.satelliteSeats?.message}
            currentContribution={
              isEditMode && existingTournament && isSatellite(existingTournament) ? existingTournament.satelliteContribution : null
            }
            lockedReason={moneyLocked ? MONEY_LOCKED_TEXT : null}
            disabledReason={watch('isSeasonFinal') ? 'O final da temporada não é satélite: ele recebe os aportes.' : null}
          />
        )}

        {/* Custos padrão da estrutura + dealers (SPEC-20261023-1215) */}
        {showDefaultsPreview && (
          <div className="rounded-lg border border-border-default bg-bg-primary p-4">
            <h2 className="text-sm font-semibold text-text-primary">
              {isEditMode ? 'Custos que serão adicionados ao torneio' : 'Custos que entram neste torneio'}
            </h2>
            <ul className="mt-2 flex flex-col gap-1.5">
              {structureCosts.map((c, i) => (
                <li key={c.id ?? i} className="flex items-start justify-between gap-3 text-sm">
                  <span className="min-w-0 wrap-anywhere text-text-primary">
                    {c.description}
                    {c.beneficiary && <span className="text-text-secondary"> · Para: {c.beneficiary}</span>}
                  </span>
                  <span className="shrink-0 tabular-nums text-text-primary">{formatCurrency(c.amount)}</span>
                </li>
              ))}
              {askDealers && dealerCount > 0 && (
                <li className="flex items-start justify-between gap-3 text-sm">
                  <span className="min-w-0 text-text-primary">
                    {dealerCount === 1 ? 'Dealer' : `Dealers (${dealerCount} × ${formatCurrency(structureDealerFee ?? 0)})`}
                  </span>
                  <span className="shrink-0 tabular-nums text-text-primary">{formatCurrency(dealerTotal)}</span>
                </li>
              )}
            </ul>
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-border-default pt-2 text-sm font-semibold text-text-primary">
              <span>Total</span>
              <span className="tabular-nums">{formatCurrency(previewTotal)}</span>
            </div>

            {askDealers && (
              <div className="mt-4 flex flex-col gap-1.5">
                <label htmlFor="quantidade-dealers" className="text-sm font-medium text-text-secondary">
                  Quantos dealers neste torneio?
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDealerCount((n) => Math.max(0, n - 1))}
                      disabled={dealerCount <= 0}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-input bg-bg-input text-text-primary transition-colors hover:bg-bg-tertiary disabled:cursor-not-allowed disabled:text-text-muted"
                      aria-label="Menos um dealer"
                    >
                      <Minus className="h-4 w-4" aria-hidden />
                    </button>
                    <NumberInput
                      id="quantidade-dealers"
                      min={0}
                      max={MAX_DEALERS}
                      integer
                      value={dealerCount}
                      onValueChange={setDealerCount}
                      className="min-h-[44px] w-16 rounded-lg border border-border-input bg-bg-input px-2 text-center text-sm text-text-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-border-focus"
                    />
                    <button
                      type="button"
                      onClick={() => setDealerCount((n) => Math.min(MAX_DEALERS, n + 1))}
                      disabled={dealerCount >= MAX_DEALERS}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-input bg-bg-input text-text-primary transition-colors hover:bg-bg-tertiary disabled:cursor-not-allowed disabled:text-text-muted"
                      aria-label="Mais um dealer"
                    >
                      <Plus className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                  <span className="text-sm text-text-secondary tabular-nums" aria-live="polite">
                    {dealerCount === 0
                      ? 'Sem custo de dealer'
                      : `${dealerCount} × ${formatCurrency(structureDealerFee ?? 0)} = ${formatCurrency(dealerTotal)}`}
                  </span>
                </div>
              </div>
            )}

            <p className="mt-3 text-xs text-text-secondary">
              {isEditMode
                ? 'Você pode editar ou excluir na aba Custos depois de salvar.'
                : 'Você pode editar ou excluir na aba Custos depois de criar.'}
            </p>
          </div>
        )}
        {isSwitchingStructure && canCosts && (
          <p className="text-xs text-text-secondary">
            Trocar a estrutura não altera os custos já lançados (aba Custos).
          </p>
        )}

        {/* Valores */}
        <div>
          <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">
            Valores
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Buy-in (R$) *"
              type="number"
              step="0.01"
              {...register('buyInAmount')}
              disabled={moneyLocked}
              error={errors.buyInAmount?.message}
            />
            <Input
              label="Rebuy (R$) *"
              type="number"
              step="0.01"
              {...register('rebuyAmount')}
              disabled={moneyLocked}
              error={errors.rebuyAmount?.message}
            />
            <Input
              label="Add-on (R$) *"
              type="number"
              step="0.01"
              {...register('addonAmount')}
              disabled={moneyLocked}
              error={errors.addonAmount?.message}
            />
          </div>
          {canPay && (
            <p className="mt-2 text-xs text-text-secondary">
              O valor cobrado de cada jogador é buy-in + staff
              {showRanking && watch('rankingId') && watch('rankingContribMode') === 'PerPlayer'
                ? ' + ranking'
                : ''}
              . Tudo entra como receita; staff e ranking saem como custo do prêmio.
            </p>
          )}
        </div>

        {/* Formato knockout (SPEC-20261026-1909): herdado da estrutura, pode trocar; em todos os planos */}
        <KnockoutFields
          idPrefix="torneio"
          type={watch('knockoutType')}
          onTypeChange={(k) => {
            setValue('knockoutType', k, { shouldDirty: true })
            clearErrors('bountyAmount')
          }}
          bounty={watch('bountyAmount') ?? ''}
          onBountyChange={(v) => {
            setValue('bountyAmount', v, { shouldDirty: true })
            clearErrors('bountyAmount')
          }}
          buyIn={Number(watch('buyInAmount')) || 0}
          rebuy={Number(watch('rebuyAmount')) || 0}
          error={errors.bountyAmount?.message}
          typeLockedReason={started ? 'O formato não muda depois que o torneio começa.' : null}
          bountyLockedReason={moneyLocked ? MONEY_LOCKED_TEXT : null}
        />

        {/* Staff e Ranking (custos automáticos) — só com Payments no plano do dono */}
        {canPay && (
        <div>
          <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">
            Staff e Ranking
          </h2>
          <Input
            label="Staff por jogador (R$)"
            type="number"
            step="0.01"
            {...register('staffAmount')}
            disabled={moneyLocked}
            error={errors.staffAmount?.message}
          />
          {!showRanking ? null : watch('isSeasonFinal') ? (
            <p className="mt-2 text-xs text-text-secondary" data-season-final-no-contrib>
              O final da temporada não contribui para a caixinha: o acumulado do ranking vira a premiação dele.
            </p>
          ) : watch('rankingId') ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-text-secondary">
                  Contribuição p/ ranking
                </label>
                <select
                  {...register('rankingContribMode')}
                  disabled={moneyLocked}
                  className="min-h-[44px] w-full rounded-lg border border-border-input bg-bg-input px-3 py-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="PerPlayer">Valor fixo por jogador</option>
                  <option value="Percent">% do líquido</option>
                </select>
              </div>
              <Input
                label={
                  watch('rankingContribMode') === 'Percent'
                    ? '% do líquido (arredonda p/ múltiplo de 10)'
                    : 'Valor por jogador (R$)'
                }
                type="number"
                step="0.01"
                {...register('rankingContribValue')}
                disabled={moneyLocked}
                error={errors.rankingContribValue?.message}
              />
            </div>
          ) : (
            <p className="mt-2 text-xs text-text-secondary">
              Selecione um ranking acima para definir a contribuição acumulada.
            </p>
          )}
        </div>
        )}

        {/* Stack e Regras */}
        <div>
          <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">
            Stack e Regras
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Stack Inicial"
              type="number"
              {...register('startingStack')}
              error={errors.startingStack?.message}
            />
            <Input
              label="Fichas do Rebuy (0 = igual ao inicial)"
              type="number"
              {...register('rebuyStack')}
              error={errors.rebuyStack?.message}
            />
            <Input
              label="Fichas do Add-on (0 = igual ao inicial)"
              type="number"
              {...register('addonStack')}
              error={errors.addonStack?.message}
            />
            <Input
              label="Max Rebuys (0 = ilimitado)"
              type="number"
              {...register('maxRebuys')}
              error={errors.maxRebuys?.message}
            />
            {canTables && (
              <Input
                label="Jogadores por Mesa"
                type="number"
                min={2}
                max={12}
                {...register('seatsPerTable')}
                error={errors.seatsPerTable?.message}
              />
            )}
          </div>
          {/* Add-on (SPEC-20261027-1311): "Permitir add-on" e, marcado, o máximo por jogador no estilo do Max Rebuys */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2" data-addon-rules>
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 sm:col-span-2">
              <input
                type="checkbox"
                {...register('addonAllowed')}
                className="h-5 w-5 rounded border-border-input bg-bg-input text-accent-blue focus:ring-accent-blue"
              />
              <span className="text-sm text-text-primary">
                Permitir add-on
              </span>
            </label>
            {watch('addonAllowed') && (
              <Input
                id="torneio-max-addons"
                label="Max add-ons (0 = ilimitado)"
                type="number"
                min={0}
                max={99}
                step={1}
                inputMode="numeric"
                {...register('maxAddons')}
                error={errors.maxAddons?.message}
              />
            )}
          </div>
        </div>

        {/* Timebank virtual (SPEC-20261029-1722): herdado da estrutura, pode trocar; em todos os planos. Desligado, só o
            liga/desliga aparece */}
        <TimebankFields
          idPrefix="torneio"
          enabled={watch('timebankEnabled')}
          onEnabledChange={(v) => {
            setValue('timebankEnabled', v, { shouldDirty: true })
            clearErrors(['timebankCount', 'timebankSeconds'])
          }}
          count={watch('timebankCount') ?? ''}
          onCountChange={(v) => {
            setValue('timebankCount', v, { shouldDirty: true })
            clearErrors('timebankCount')
          }}
          seconds={watch('timebankSeconds') ?? ''}
          onSecondsChange={(v) => {
            setValue('timebankSeconds', v, { shouldDirty: true })
            clearErrors('timebankSeconds')
          }}
          countError={errors.timebankCount?.message}
          secondsError={errors.timebankSeconds?.message}
          note={
            !hasEntries
              ? null
              : started
                ? 'Mudar a quantidade soma (ou tira) a diferença de cada inscrito: quem já usou continua com o que usou a menos.'
                : 'Mudar a quantidade vale para todos os inscritos: cada um volta a ter esse número de timebanks.'
          }
        />

        {/* Divulgação (SPEC-20261108-1639): torneio público, descrição para quem é de fora, vagas, WhatsApp do organizador e,
            quando já está público, o link /t/:slug com copiar e compartilhar. Em todos os planos (D9), mas só para quem
            gerencia o home game (dono, administrador ou Admin) — o servidor ignora os campos do membro comum (revisão) */}
        {homeGame?.canManage && (
          <div data-publicity-card>
            <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">Divulgação</h2>
            <PublicityFields
              idPrefix="torneio"
              values={publicity}
              onChange={(next) => {
                setPublicity(next)
                setPublicityErrors({})
              }}
              publicSlug={isEditMode && existingTournament?.isPublic ? existingTournament.publicSlug : null}
              tournamentName={existingTournament?.name}
              errors={publicityErrors}
            />
          </div>
        )}

        {/* Botões (no celular, o X e o ✓ da barra do topo) */}
        <div className="hidden gap-3 justify-end border-t border-border-default pt-4 sm:flex">
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(-1)}
            disabled={isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={isPending} disabled={saveDisabled}>
            {isEditMode ? 'Salvar alterações' : 'Criar torneio'}
          </Button>
        </div>
      </form>
    </div>
  )
}
