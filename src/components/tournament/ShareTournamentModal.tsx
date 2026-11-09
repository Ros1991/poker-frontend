import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import * as tournamentsApi from '../../api/tournaments.api'
import { apiErrorMessage } from '../dealer/terminalFormat'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { PublicityFields } from './PublicityFields'
import { publicityFieldErrors, publicityPayload, type PublicityErrors, type PublicityValues } from './publicity'
import type { Tournament } from '../../types/tournament.types'

interface ShareTournamentModalProps {
  isOpen: boolean
  onClose: () => void
  tournament: Tournament
}

function valuesOf(t: Tournament): PublicityValues {
  return {
    isPublic: t.isPublic,
    publicDescription: t.publicDescription ?? '',
    maxPlayers: t.maxPlayers != null ? String(t.maxPlayers) : '',
    showOrganizerWhatsapp: t.showOrganizerWhatsapp,
  }
}

/**
 * Atalho "Divulgar" do painel (SPEC-20261108-1639): os mesmos campos do cartão Divulgação do formulário, salvos por
 * `PUT tournaments/{id}/publicity`, e o link público com copiar/compartilhar assim que o torneio fica público.
 */
export function ShareTournamentModal({ isOpen, onClose, tournament }: ShareTournamentModalProps) {
  if (!isOpen) return null
  return <ShareTournamentDialog onClose={onClose} tournament={tournament} />
}

function ShareTournamentDialog({ onClose, tournament }: Omit<ShareTournamentModalProps, 'isOpen'>) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<PublicityValues>(() => valuesOf(tournament))
  const [errors, setErrors] = useState<PublicityErrors>({})

  const save = useMutation({
    mutationFn: () => tournamentsApi.updatePublicity(tournament.id, publicityPayload(values)),
    onSuccess: (updated) => {
      queryClient.setQueryData(['tournament', tournament.id], updated)
      void queryClient.invalidateQueries({ queryKey: ['tournaments'] })
      toast.success(updated.isPublic ? 'Torneio público! Compartilhe o link.' : 'Divulgação salva.')
      setValues(valuesOf(updated))
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Não foi possível salvar a divulgação.')),
  })

  function submit() {
    const found = publicityFieldErrors(values)
    setErrors(found)
    if (found.publicDescription || found.maxPlayers) return
    save.mutate()
  }

  const dirty = JSON.stringify(values) !== JSON.stringify(valuesOf(tournament))

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Divulgar torneio"
      size="lg"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={save.isPending}>
            Fechar
          </Button>
          <Button onClick={submit} loading={save.isPending} disabled={!dirty && !save.isPending} data-share-save>
            Salvar
          </Button>
        </div>
      }
      submitAction={{ label: 'Salvar', onClick: submit, loading: save.isPending }}
    >
      <div data-share-modal>
        <PublicityFields
          idPrefix="divulgar"
          values={values}
          onChange={(next) => {
            setValues(next)
            setErrors({})
          }}
          publicSlug={tournament.isPublic ? tournament.publicSlug : null}
          tournamentName={tournament.name}
          disabled={save.isPending}
          errors={errors}
        />
        {!tournament.isPublic && values.isPublic && (
          <p className="mt-3 text-xs text-text-secondary">Salve para gerar o link público.</p>
        )}
      </div>
    </Modal>
  )
}
