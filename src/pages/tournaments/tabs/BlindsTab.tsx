import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Clock,
  Coffee,
  Pencil,
  Plus,
  Save,
  X,
  Edit as EditIcon,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { tournamentEditPath } from '../../../constants/routes'
import * as timerApi from '../../../api/timer.api'
import * as tournamentBlindsApi from '../../../api/tournamentBlinds.api'
import { Button } from '../../../components/ui/Button'
import { LoadingSpinner } from '../../../components/common/LoadingSpinner'
import { BlindLevelsEditor } from '../../../components/blinds/BlindLevelsEditor'
import { useBlindLevelsDraft } from '../../../components/blinds/useBlindLevelsDraft'
import type { Tournament } from '../../../types/tournament.types'
import type { TimerState } from '../../../types/blind.types'
import {
  isLastLevel,
  isStructureFinished,
  levelStartText,
  levelStartTimes,
} from '../../../utils/timerDisplay'
import { useCurrentLevelEnd } from '../../../hooks/useCurrentLevelEnd'
import { TIMER_PLACEHOLDER } from '../../../hooks/useTimerQuery'
import { apiErrorMessage } from '../../../components/dealer/terminalFormat'

interface BlindsTabProps {
  tournament: Tournament
  timerState: TimerState
  syncFromServer: (state: TimerState) => void
  /**
   * Relógio já sincronizado pelo painel depois de abrir (SPEC-20261030-1018). Até lá o estado é o padrão: o relógio mostra
   * --:-- e os botões esperam (senão o "Iniciar" apareceria com o relógio andando)
   */
  timerSynced?: boolean
}

function formatNumber(n: number): string {
  return new Intl.NumberFormat('pt-BR').format(n)
}

export function BlindsTab({
  tournament,
  timerState,
  syncFromServer,
  timerSynced = true,
}: BlindsTabProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  // RT-04: derivar o progresso do timerState recebido por props (antes era uma
  // 2ª instância morta de useBlindTimer que nunca sincronizava → barra travada em 0%)
  const progressPercentage =
    timerState.totalSeconds > 0
      ? ((timerState.totalSeconds - timerState.remainingSeconds) /
          timerState.totalSeconds) *
        100
      : 0

  // Fim da estrutura (SPEC-20261029-1720, D2): sem nível depois do atual o "Próximo" desliga; com o tempo zerado, o
  // relógio fica em 00:00 até o organizador acrescentar níveis aqui embaixo
  const lastLevel = isLastLevel(timerState)
  const structureFinished = isStructureFinished(timerState)

  // Coluna Início (SPEC-20261105-1708): a que horas cada nível começa, a partir de agora e do nível atual. Relógio parado
  // (pausado ou ainda não ligado): como se ele voltasse agora, com o aviso. Encerrado ou cancelado: sem a coluna
  const currentLevelEnd = useCurrentLevelEnd(timerState)
  const showStarts = tournament.status !== 'Finished' && tournament.status !== 'Cancelled'
  const clockStopped = timerSynced && (!timerState.isRunning || timerState.isPaused)
  const notStarted = tournament.status === 'Draft' || tournament.status === 'OpenForRegistration'

  // Rascunho dos níveis compartilhado com a tela Blinds do terminal (SPEC-20261202-1956): aqui todos os níveis se editam
  // (administrativo); o rascunho nasce de uma cópia dos níveis salvos ao entrar no modo de edição
  const editor = useBlindLevelsDraft()
  const editMode = editor.editing

  const { data: blindLevels, isLoading: loadingLevels } = useQuery({
    queryKey: ['tournamentBlindLevels', tournament.id],
    queryFn: () =>
      tournamentBlindsApi.getAll(tournament.homeGameId, tournament.id),
  })

  const saveMutation = useMutation({
    mutationFn: () =>
      tournamentBlindsApi.update(tournament.homeGameId, tournament.id, editor.draft),
    onSuccess: () => {
      toast.success('Blinds atualizados.')
      editor.cancel()
      queryClient.invalidateQueries({
        queryKey: ['tournamentBlindLevels', tournament.id],
      })
      // Níveis novos depois do último: o relógio relê e o "Próximo" volta (SPEC-20261029-1720)
      void queryClient.invalidateQueries({ queryKey: ['timer', tournament.id] })
    },
    // O servidor valida o payload (SPEC-20261202-1956): a mensagem dele aponta o nível com problema
    onError: (err) => toast.error(apiErrorMessage(err, 'Erro ao salvar blinds.')),
  })

  // Ligar o relógio de um rascunho começa o torneio (SPEC-20261103-1927): o cabeçalho relê o status
  const startMutation = useMutation({
    mutationFn: () => timerApi.start(tournament.id),
    onSuccess: (data) => {
      syncFromServer(data)
      void queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] })
      toast.success(tournament.status === 'Draft' || tournament.status === 'OpenForRegistration' ? 'Torneio iniciado!' : 'Timer iniciado!')
    },
    onError: () => toast.error('Erro ao iniciar timer.'),
  })

  const pauseMutation = useMutation({
    mutationFn: () => timerApi.pause(tournament.id),
    onSuccess: (data) => {
      syncFromServer(data)
      toast.success('Timer pausado.')
    },
    onError: () => toast.error('Erro ao pausar timer.'),
  })

  const resumeMutation = useMutation({
    mutationFn: () => timerApi.resume(tournament.id),
    onSuccess: (data) => {
      syncFromServer(data)
      void queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] })
      toast.success('Timer retomado!')
    },
    onError: () => toast.error('Erro ao retomar timer.'),
  })

  const nextMutation = useMutation({
    mutationFn: () => timerApi.nextLevel(tournament.id),
    onSuccess: (data) => {
      syncFromServer(data)
      toast.success('Próximo nível!')
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Erro ao avançar nível.')),
  })

  const prevMutation = useMutation({
    mutationFn: () => timerApi.previousLevel(tournament.id),
    onSuccess: (data) => {
      syncFromServer(data)
      toast.success('Nível anterior.')
    },
    onError: () => toast.error('Erro ao voltar nível.'),
  })

  const isAnyLoading =
    startMutation.isPending ||
    pauseMutation.isPending ||
    resumeMutation.isPending ||
    nextMutation.isPending ||
    prevMutation.isPending
  // Sem a 1ª sincronização do painel, os botões do relógio esperam (o estado ainda é o padrão)
  const timerBlocked = isAnyLoading || !timerSynced

  const minutes = Math.floor(timerState.remainingSeconds / 60)
  const seconds = timerState.remainingSeconds % 60
  const localFormattedTime = timerSynced
    ? `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : TIMER_PLACEHOLDER

  return (
    <div className="flex flex-col gap-6">
      {/* Big Timer Display */}
      <div className="rounded-xl border border-border-default bg-bg-primary p-6 text-center">
        {timerState.isBreak ? (
          <div className="flex items-center justify-center gap-2 mb-2">
            <Coffee className="h-5 w-5 text-accent-gold-deep" />
            <span className="text-sm font-semibold text-accent-gold-deep uppercase">
              Intervalo
            </span>
          </div>
        ) : (
          <p className="text-sm text-text-secondary mb-1" data-blinds-level>
            Nível {timerState.currentLevel}
            {lastLevel && (
              <span className="ml-1.5 rounded-full bg-accent-red-soft px-2 py-0.5 text-xs font-semibold text-accent-red-deep">
                Último nível
              </span>
            )}
          </p>
        )}

        <div className="text-6xl font-mono font-bold text-text-primary tabular-nums mb-2">
          {localFormattedTime}
        </div>

        <div className="w-full bg-bg-tertiary rounded-full h-2 mb-4">
          <div
            className="bg-accent-blue h-2 rounded-full transition-all duration-1000"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        {!timerState.isBreak && (
          <div className="flex justify-center gap-8 mb-4">
            <div>
              <p className="text-xs text-text-secondary">Small Blind</p>
              <p className="text-2xl font-bold text-text-primary tabular-nums">
                {formatNumber(timerState.smallBlind)}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-secondary">Big Blind</p>
              <p className="text-2xl font-bold text-text-primary tabular-nums">
                {formatNumber(timerState.bigBlind)}
              </p>
            </div>
            {timerState.ante > 0 && (
              <div>
                <p className="text-xs text-text-secondary">Ante</p>
                <p className="text-2xl font-bold text-text-primary tabular-nums">
                  {formatNumber(timerState.ante)}
                </p>
              </div>
            )}
          </div>
        )}

        {structureFinished && (
          <p className="text-sm text-text-secondary mb-4" data-blinds-structure-finished>
            A estrutura acabou: o relógio fica em 00:00 no último nível. Para continuar, acrescente níveis na estrutura
            abaixo.
          </p>
        )}

        {timerState.nextSmallBlind != null && timerState.nextBigBlind != null && (
          <p className="text-xs text-text-secondary tabular-nums mb-4">
            Próximo: {formatNumber(timerState.nextSmallBlind)}/
            {formatNumber(timerState.nextBigBlind)}
            {timerState.nextAnte ? ` (ante ${formatNumber(timerState.nextAnte)})` : ''}
          </p>
        )}

        <div className="flex items-center justify-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => prevMutation.mutate()}
            disabled={timerBlocked}
            title="Nível anterior"
          >
            <SkipBack className="h-4 w-4" />
          </Button>

          {!timerState.isRunning ? (
            <Button
              variant="success"
              onClick={() => startMutation.mutate()}
              disabled={timerBlocked}
            >
              <Play className="h-5 w-5" />
              Iniciar
            </Button>
          ) : timerState.isPaused ? (
            <Button
              variant="success"
              onClick={() => resumeMutation.mutate()}
              disabled={timerBlocked}
            >
              <Play className="h-5 w-5" />
              Retomar
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() => pauseMutation.mutate()}
              disabled={timerBlocked}
            >
              <Pause className="h-5 w-5" />
              Pausar
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={() => nextMutation.mutate()}
            disabled={timerBlocked || lastLevel}
            title={lastLevel ? 'Último nível' : 'Próximo nível'}
            aria-label={lastLevel ? 'Último nível' : 'Próximo nível'}
            data-blinds-next
          >
            <SkipForward className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Blind Levels Table */}
      {loadingLevels && <LoadingSpinner text="Carregando blinds..." />}

      {!loadingLevels && blindLevels && (
        <div className="rounded-xl border border-border-default bg-bg-secondary p-3 sm:p-6">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">
                Estrutura de Blinds
              </h3>
              <p className="text-xs text-text-secondary mt-0.5">
                Edite livremente — não afeta a estrutura padrão
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              {/* Editar Valores até o intervalo de acerto (SPEC-20261103-1927); finalizado e cancelado não se editam */}
              {!editMode && tournament.status !== 'Finished' && tournament.status !== 'Cancelled' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(tournamentEditPath(tournament.id))}
                  title="Editar valores (buy-in, rebuy, addon, stack...)"
                >
                  <EditIcon className="h-4 w-4" />
                  Editar Valores
                </Button>
              )}
              {!editMode ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => editor.start(blindLevels ?? [])}
                >
                  <Pencil className="h-4 w-4" />
                  Editar Blinds
                </Button>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={editor.cancel}
                    disabled={saveMutation.isPending}
                  >
                    <X className="h-4 w-4" />
                    Cancelar
                  </Button>
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() => saveMutation.mutate()}
                    loading={saveMutation.isPending}
                  >
                    <Save className="h-4 w-4" />
                    Salvar
                  </Button>
                </>
              )}
            </div>
          </div>

          {blindLevels.length === 0 && !editMode && (
            <p className="text-sm text-text-secondary py-4 text-center">
              Nenhum nível configurado. Clique em "Editar Blinds" para adicionar.
            </p>
          )}

          {editMode ? (
            <>
              {/* Edição: o editor compartilhado com a tela Blinds do terminal, na tabela de sempre */}
              <BlindLevelsEditor
                variant="table"
                draft={editor.draft}
                onUpdate={editor.update}
                onRemove={editor.remove}
              />

              <div className="mt-3 flex flex-col gap-2 sm:flex-row" data-blinds-add-buttons>
                <Button type="button" variant="secondary" className="w-full whitespace-nowrap sm:w-auto" onClick={editor.addLevel}>
                  <Plus className="h-4 w-4" />
                  Adicionar Nível
                </Button>
                <Button type="button" variant="secondary" className="w-full whitespace-nowrap sm:w-auto" onClick={editor.addBreak}>
                  <Coffee className="h-4 w-4" />
                  Adicionar Intervalo
                </Button>
              </div>
            </>
          ) : (
            blindLevels.length > 0 && (
              <>
                {/* Relógio parado: os horários da coluna Início valem se ele voltar (ou começar) agora */}
                {showStarts && clockStopped && (
                  <p className="mb-2 text-xs text-accent-gold-deep" data-level-starts-paused>
                    {notStarted
                      ? 'Relógio parado: horários se ele começar agora.'
                      : 'Relógio pausado: horários se ele voltar agora.'}
                  </p>
                )}
                <div className="overflow-x-auto rounded-lg border border-border-default">
                  {/* No celular (abaixo do sm) a tabela fica em 3 colunas para caber sem rolar de lado com o Início:
                      Nível (com a duração embaixo), Início e Blinds ("SB / BB", o ante embaixo). Do sm para cima, as
                      colunas de sempre: SB, BB, Ante e Duração */}
                  <table className="w-full text-sm" data-blinds-table>
                    <thead>
                      <tr className="bg-bg-tertiary">
                        <th className="px-2 py-2 text-left text-xs font-medium text-text-secondary sm:px-3">
                          Nível
                        </th>
                        {showStarts && (
                          <th className="px-2 py-2 text-right text-xs font-medium text-text-secondary sm:px-3">
                            Início
                          </th>
                        )}
                        <th className="px-2 py-2 text-right text-xs font-medium text-text-secondary sm:hidden">
                          Blinds
                        </th>
                        <th className="hidden px-3 py-2 text-right text-xs font-medium text-text-secondary sm:table-cell">
                          SB
                        </th>
                        <th className="hidden px-3 py-2 text-right text-xs font-medium text-text-secondary sm:table-cell">
                          BB
                        </th>
                        <th className="hidden px-3 py-2 text-right text-xs font-medium text-text-secondary sm:table-cell">
                          Ante
                        </th>
                        <th className="hidden px-3 py-2 text-right text-xs font-medium text-text-secondary sm:table-cell">
                          Duração
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const starts = levelStartTimes(timerState.currentLevel, currentLevelEnd, blindLevels)
                        return blindLevels.map((level) => {
                          const isCurrent =
                            level.levelNumber === timerState.currentLevel
                          const start = starts.get(level.levelNumber)
                          return (
                            <tr
                              key={level.id ?? level.levelNumber}
                              className={
                                isCurrent
                                  ? 'bg-accent-blue-soft border-l-2 border-l-accent-blue'
                                  : level.isBreak
                                    ? 'bg-bg-zebra'
                                    : ''
                              }
                            >
                              <td className="px-2 py-2 font-medium text-text-primary sm:px-3">
                                {level.isBreak ? (
                                  <span className="flex items-center gap-1 text-accent-gold-deep">
                                    <Coffee className="h-3 w-3" />
                                    Intervalo
                                  </span>
                                ) : (
                                  <span className="whitespace-nowrap">Nível {level.levelNumber}</span>
                                )}
                                {isCurrent && (
                                  <span className="ml-2 whitespace-nowrap text-xs text-accent-blue">
                                    (atual)
                                  </span>
                                )}
                                <span className="block text-xs font-normal text-text-secondary tabular-nums sm:hidden">
                                  {level.durationMinutes} min
                                </span>
                              </td>
                              {showStarts && (
                                <td
                                  className={`whitespace-nowrap px-2 py-2 text-right tabular-nums sm:px-3 ${
                                    start?.kind === 'at' ? 'text-text-primary' : 'text-text-secondary'
                                  }`}
                                  data-level-start={level.levelNumber}
                                  data-level-start-kind={timerSynced ? (start?.kind ?? 'none') : 'none'}
                                >
                                  {levelStartText(start, timerSynced)}
                                </td>
                              )}
                              {/* Celular: "SB / BB" (quebra na barra se não couber) e o ante embaixo */}
                              <td className="px-2 py-2 text-right text-text-primary tabular-nums sm:hidden" data-level-blinds-mobile>
                                {level.isBreak ? (
                                  '-'
                                ) : (
                                  <>
                                    <span className="whitespace-nowrap">{formatNumber(level.smallBlind)} /</span>{' '}
                                    <span className="whitespace-nowrap">{formatNumber(level.bigBlind)}</span>
                                    {level.ante > 0 && (
                                      <span className="block text-xs text-text-secondary">
                                        ante {formatNumber(level.ante)}
                                      </span>
                                    )}
                                  </>
                                )}
                              </td>
                              <td className="hidden px-3 py-2 text-right text-text-primary tabular-nums sm:table-cell">
                                {level.isBreak ? '-' : formatNumber(level.smallBlind)}
                              </td>
                              <td className="hidden px-3 py-2 text-right text-text-primary tabular-nums sm:table-cell">
                                {level.isBreak ? '-' : formatNumber(level.bigBlind)}
                              </td>
                              <td className="hidden px-3 py-2 text-right text-text-primary tabular-nums sm:table-cell">
                                {level.isBreak
                                  ? '-'
                                  : level.ante > 0
                                    ? formatNumber(level.ante)
                                    : '-'}
                              </td>
                              <td className="hidden whitespace-nowrap px-3 py-2 text-right text-text-secondary tabular-nums sm:table-cell">
                                {level.durationMinutes} min
                              </td>
                            </tr>
                          )
                        })
                      })()}
                    </tbody>
                  </table>
                </div>
              </>
            )
          )}
        </div>
      )}

      {!loadingLevels && !blindLevels && !tournament.blindStructureId && (
        <div className="text-center py-8">
          <Clock className="mx-auto h-10 w-10 text-text-muted mb-3" />
          <p className="text-text-secondary">
            Nenhuma estrutura de blinds configurada.
          </p>
        </div>
      )}
    </div>
  )
}
