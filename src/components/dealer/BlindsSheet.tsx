import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Coffee, Pencil, Plus, Save, X } from 'lucide-react'
import { toast } from 'sonner'
import * as tournamentBlindsApi from '../../api/tournamentBlinds.api'
import type { TournamentBlindLevel } from '../../api/tournamentBlinds.api'
import { BlindLevelsEditor } from '../blinds/BlindLevelsEditor'
import { useBlindLevelsDraft } from '../blinds/useBlindLevelsDraft'
import { LoadingSpinner } from '../common/LoadingSpinner'
import { Button } from '../ui/Button'
import { useCurrentLevelEnd } from '../../hooks/useCurrentLevelEnd'
import type { TimerState } from '../../types/blind.types'
import type { TournamentStatus } from '../../types/tournament.types'
import { cn } from '../../utils/cn'
import { formatChips, levelStartText, levelStartTimes } from '../../utils/timerDisplay'
import { Sheet } from './Sheet'
import { apiErrorMessage } from './terminalFormat'

interface BlindsSheetProps {
  isOpen: boolean
  onClose: () => void
  tournamentId: string
  timerState: TimerState
  /** Relógio já sincronizado pelo terminal: até lá os horários mostram --:-- e a edição espera */
  timerSynced: boolean
  /** Encerrado ou cancelado: só leitura (o servidor também recusa) */
  tournamentStatus?: TournamentStatus
  /** Gravou: o estado novo do relógio, para o terminal sincronizar na hora */
  onSaved: (state: TimerState) => void
}

const CENTERED = 'mx-auto w-full max-w-2xl'

/**
 * Tela "Blinds" do terminal do dealer (Mais › Blinds — SPEC-20261202-1956), para a conta logada e para o dealer por QR:
 * os níveis do torneio com o atual destacado e o horário de início de cada um (a mesma conta da coluna Início da aba
 * Blinds do painel); em edição, os níveis já jogados (número menor que o atual) ficam só de leitura e, do atual em diante,
 * dá para mudar small/big/ante/duração, inserir intervalo, acrescentar e remover níveis. Grava pela rota direta do
 * torneio (`PUT tournaments/{id}/blind-levels`), que registra a atividade no histórico e avisa as outras telas.
 */
export function BlindsSheet(props: BlindsSheetProps) {
  if (!props.isOpen) return null
  return <OpenBlindsSheet {...props} />
}

function OpenBlindsSheet({ onClose, tournamentId, timerState, timerSynced, tournamentStatus, onSaved }: BlindsSheetProps) {
  const queryClient = useQueryClient()
  const readOnly = tournamentStatus === 'Finished' || tournamentStatus === 'Cancelled'
  // Níveis com número menor que o atual já foram jogados: só de leitura. Sem relógio sincronizado, espera
  const currentLevel = Math.max(1, timerState.currentLevel || 1)
  const editor = useBlindLevelsDraft({ editableFrom: currentLevel })

  // A mesma chave do telão no celular e da aba Blinds: o BlindLevelsUpdated do hub recarrega as três
  const { data: levels, isLoading } = useQuery({
    queryKey: ['tournamentBlindLevels', tournamentId],
    queryFn: () => tournamentBlindsApi.getAllDirect(tournamentId),
  })

  const saveMutation = useMutation({
    mutationFn: () => tournamentBlindsApi.updateDirect(tournamentId, editor.draft),
    onSuccess: (state) => {
      toast.success('Blinds atualizados.')
      editor.cancel()
      void queryClient.invalidateQueries({ queryKey: ['tournamentBlindLevels', tournamentId] })
      void queryClient.invalidateQueries({ queryKey: ['timer', tournamentId] })
      onSaved(state)
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Erro ao salvar os blinds.')),
  })

  // Início de cada nível a partir do fim do atual; em edição, a duração nova do nível atual já entra na conta
  const currentLevelEnd = useCurrentLevelEnd(timerState)
  const shown: TournamentBlindLevel[] = editor.editing ? editor.draft : (levels ?? [])
  const savedCurrent = levels?.find((l) => l.levelNumber === currentLevel)
  const draftCurrent = editor.editing ? editor.draft.find((l) => l.levelNumber === currentLevel) : undefined
  const currentDelta =
    savedCurrent && draftCurrent ? (draftCurrent.durationMinutes - savedCurrent.durationMinutes) * 60_000 : 0
  const starts = levelStartTimes(currentLevel, currentLevelEnd + currentDelta, shown)
  const clockStopped = timerSynced && (!timerState.isRunning || timerState.isPaused)

  function save() {
    // O que o servidor recusaria, avisado antes de ir
    const missing = editor.draft.find((l) => l.isBreak && !(l.breakDescription ?? '').trim())
    if (missing) {
      toast.error(`Nível ${missing.levelNumber}: o intervalo precisa de uma descrição.`)
      return
    }
    const tooShort = editor.draft.find((l) => l.durationMinutes < 1)
    if (tooShort) {
      toast.error(`Nível ${tooShort.levelNumber}: a duração precisa ser de pelo menos 1 minuto.`)
      return
    }
    saveMutation.mutate()
  }

  const toolbar = (
    <div className={cn(CENTERED, 'flex items-center gap-2')} data-blinds-sheet-toolbar>
      <p className="min-w-0 flex-1 text-xs text-text-secondary">
        {readOnly
          ? 'Torneio encerrado: os blinds ficam como estão.'
          : 'As mudanças valem só para este torneio — a estrutura padrão não muda.'}
      </p>
      {!readOnly &&
        (editor.editing ? (
          <>
            <Button variant="ghost" size="sm" onClick={editor.cancel} disabled={saveMutation.isPending} data-blinds-cancel>
              <X className="h-4 w-4" />
              Cancelar
            </Button>
            <Button variant="success" size="sm" onClick={save} loading={saveMutation.isPending} data-blinds-save>
              <Save className="h-4 w-4" />
              Salvar
            </Button>
          </>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => editor.start(levels ?? [])}
            disabled={isLoading || !timerSynced}
            data-blinds-edit
          >
            <Pencil className="h-4 w-4" />
            Editar
          </Button>
        ))}
    </div>
  )

  return (
    <Sheet isOpen onClose={onClose} title="Blinds" toolbar={toolbar}>
      <div className={cn(CENTERED, 'flex flex-col gap-3')} data-blinds-sheet data-blinds-mode={editor.editing ? 'edit' : 'view'}>
        {isLoading && <LoadingSpinner size="md" text="Carregando blinds..." className="py-8" />}

        {!isLoading && !editor.editing && shown.length === 0 && (
          <p className="py-8 text-center text-sm text-text-secondary">
            {readOnly ? 'Este torneio não tem níveis de blinds.' : 'Nenhum nível ainda. Toque em Editar para acrescentar.'}
          </p>
        )}

        {!isLoading && shown.length > 0 && clockStopped && !readOnly && (
          <p className="text-xs text-accent-gold-deep" data-level-starts-paused>
            {timerState.isRunning ? 'Relógio pausado: horários se ele voltar agora.' : 'Relógio parado: horários se ele começar agora.'}
          </p>
        )}

        {!isLoading && editor.editing && editor.editableFrom > 1 && (
          <p className="text-xs text-text-secondary" data-blinds-played-note>
            Os níveis já jogados (antes do {editor.editableFrom}) ficam como estão.
          </p>
        )}

        {!isLoading && editor.editing ? (
          <>
            <BlindLevelsEditor
              variant="compact"
              draft={editor.draft}
              onUpdate={editor.update}
              onRemove={editor.remove}
              onInsertBreakAfter={editor.insertBreakAfter}
              editableFrom={editor.editableFrom}
              currentLevel={currentLevel}
              starts={starts}
              timerSynced={timerSynced}
            />
            <div className="flex flex-col gap-2 sm:flex-row" data-blinds-add-buttons>
              <Button type="button" variant="secondary" className="w-full whitespace-nowrap sm:w-auto" onClick={editor.addLevel} data-blinds-add-level>
                <Plus className="h-4 w-4" />
                Adicionar nível
              </Button>
              <Button type="button" variant="secondary" className="w-full whitespace-nowrap sm:w-auto" onClick={editor.addBreak} data-blinds-add-break>
                <Coffee className="h-4 w-4" />
                Adicionar intervalo
              </Button>
            </div>
          </>
        ) : (
          !isLoading &&
          shown.length > 0 && (
            <ul className="flex flex-col gap-1.5" data-blinds-sheet-list>
              {shown.map((level) => {
                const n = level.levelNumber
                const isCurrent = n === currentLevel
                const played = timerSynced && n < currentLevel
                return (
                  <li
                    key={level.id ?? n}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border px-3 py-2',
                      isCurrent
                        ? 'border-accent-blue bg-accent-blue-soft'
                        : level.isBreak
                          ? 'border-border-default bg-bg-zebra'
                          : 'border-border-default bg-bg-secondary',
                    )}
                    data-blinds-row={n}
                    data-blinds-current={isCurrent || undefined}
                    data-blinds-played={played || undefined}
                  >
                    <div className="min-w-0 flex-1">
                      <p className={cn('flex items-center gap-1.5 font-semibold', played ? 'text-text-secondary' : 'text-text-primary')}>
                        {level.isBreak ? (
                          <>
                            <Coffee className="h-4 w-4 shrink-0 text-accent-gold-deep" aria-hidden="true" />
                            <span className="truncate">
                              Intervalo{level.breakDescription && level.breakDescription !== 'Intervalo' ? ` · ${level.breakDescription}` : ''}
                            </span>
                          </>
                        ) : (
                          <span>Nível {n}</span>
                        )}
                        {isCurrent && <span className="shrink-0 text-xs font-normal text-accent-blue">(atual)</span>}
                      </p>
                      <p className="text-xs tabular-nums text-text-secondary">
                        {level.durationMinutes} min
                        {tournamentStatus !== 'Finished' && tournamentStatus !== 'Cancelled' && (
                          <>
                            {' · início '}
                            <span data-level-start={n}>{levelStartText(starts.get(n), timerSynced)}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums" data-blinds-row-values>
                      {level.isBreak ? (
                        <span className="text-text-secondary">—</span>
                      ) : (
                        <>
                          <p className={cn('whitespace-nowrap font-semibold', played ? 'text-text-secondary' : 'text-text-primary')}>
                            {formatChips(level.smallBlind)} / {formatChips(level.bigBlind)}
                          </p>
                          {level.ante > 0 && <p className="text-xs text-text-secondary">ante {formatChips(level.ante)}</p>}
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )
        )}
      </div>
    </Sheet>
  )
}
