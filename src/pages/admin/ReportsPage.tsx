import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, ArrowRight, Check, Flag } from 'lucide-react'
import { toast } from 'sonner'
import * as chatApi from '../../api/chat.api'
import { ADMIN_REPORTS_QUERY_KEY } from '../../api/chat.api'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Pagination } from '../../components/ui/Pagination'
import { Select } from '../../components/ui/Select'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { conversationPath, userDetailPath } from '../../constants/routes'
import { cn } from '../../utils/cn'
import { errorMessage } from '../../utils/httpErrors'
import type { AdminReport, AdminReportStatusFilter, AdminReportUser } from '../../types/chat.types'
import { reportReasonLabel } from '../messages/chatFormat'
import { formatDayTime } from '../users/adminUserFormat'

const PAGE_SIZE = 20
const STATUS_OPTIONS: { value: AdminReportStatusFilter; label: string }[] = [
  { value: 'open', label: 'Abertas' },
  { value: 'reviewed', label: 'Revisadas' },
  { value: 'all', label: 'Todas' },
]

function readStatus(value: string | null): AdminReportStatusFilter {
  return value === 'reviewed' || value === 'all' ? value : 'open'
}

/**
 * Administração → Denúncias (SPEC-20261108-1638, D11), só Admin: cada denúncia com o motivo, quem denunciou, o denunciado
 * (com o link para a ficha da conta), a cópia do texto denunciado, os detalhes e a data; filtro por situação na URL
 * (?status=open|reviewed|all) e "Marcar como revisada". Ninguém é avisado; o que fazer com a conta (desativar) é na ficha.
 */
export function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const queryClient = useQueryClient()
  const status = readStatus(params.get('status'))
  const page = Math.max(1, Number(params.get('page')) || 1)

  const reports = useQuery({
    queryKey: [...ADMIN_REPORTS_QUERY_KEY, { status, page }],
    queryFn: () => chatApi.getAdminReports({ status, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })
  const review = useMutation({
    mutationFn: (id: string) => chatApi.reviewReport(id),
    onSuccess: () => {
      toast.success('Denúncia marcada como revisada.')
      void queryClient.invalidateQueries({ queryKey: ADMIN_REPORTS_QUERY_KEY })
    },
    onError: (error) => toast.error(errorMessage(error) ?? 'Não foi possível marcar a denúncia.'),
  })

  function setFilter(key: string, value: string | null) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: key !== 'page' })
  }

  const items = reports.data?.data ?? []
  const total = reports.data?.totalCount ?? 0

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6" data-admin-reports>
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Denúncias</h1>
        <p className="text-sm text-text-secondary">
          Mensagens e conversas denunciadas pelos jogadores, com a cópia do texto no momento da denúncia. Quem denunciou e o
          denunciado não são avisados; para desativar uma conta, abra a ficha dela.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border-default bg-bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:w-64">
          <Select
            id="filtro-denuncias"
            aria-label="Situação"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(e) => setFilter('status', e.target.value === 'open' ? null : e.target.value)}
            data-reports-status
          />
        </div>
        <p className="text-sm text-text-secondary" aria-live="polite" data-reports-total>
          {reports.data ? (total === 1 ? '1 denúncia' : `${total} denúncias`) : ''}
          {reports.isFetching && reports.data ? ' · atualizando…' : ''}
        </p>
      </div>

      {reports.isLoading && (
        <div className="flex justify-center py-16">
          <LoadingSpinner size="lg" text="Carregando denúncias..." />
        </div>
      )}
      {reports.isError && !reports.isLoading && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <AlertCircle className="h-12 w-12 text-accent-red" aria-hidden="true" />
          <p className="text-text-secondary">Não foi possível carregar as denúncias.</p>
          <Button variant="secondary" onClick={() => void reports.refetch()}>
            Tentar de novo
          </Button>
        </div>
      )}
      {!reports.isLoading && !reports.isError && items.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-center" data-reports-empty>
          <Flag className="h-12 w-12 text-text-muted" aria-hidden="true" />
          <p className="text-lg font-medium text-text-secondary">
            {status === 'open' ? 'Nenhuma denúncia aberta' : 'Nenhuma denúncia por aqui'}
          </p>
        </div>
      )}

      {items.length > 0 && (
        <>
          <ul className="flex flex-col gap-3" data-reports-list>
            {items.map((r) => (
              <ReportCard key={r.id} report={r} onReview={() => review.mutate(r.id)} reviewing={review.isPending && review.variables === r.id} />
            ))}
          </ul>
          <Pagination
            page={reports.data?.page ?? page}
            totalPages={reports.data?.totalPages ?? 1}
            onPageChange={(p) => setFilter('page', p > 1 ? String(p) : null)}
          />
        </>
      )}
    </div>
  )
}

function ReportCard({ report: r, onReview, reviewing }: { report: AdminReport; onReview: () => void; reviewing: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const open = r.status === 'Open'
  const long = (r.reportedText?.length ?? 0) > 400 || (r.reportedText?.split('\n').length ?? 0) > 6
  return (
    <li className="rounded-xl border border-border-default bg-bg-card p-4 shadow-sm sm:p-5" data-report={r.id} data-report-status={r.status}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge color={open ? 'red' : 'gray'}>{open ? 'Aberta' : 'Revisada'}</Badge>
          <Badge color="orange">{reportReasonLabel(r.reason)}</Badge>
          <Badge color="blue">{r.messageId ? 'Mensagem' : 'Conversa'}</Badge>
        </div>
        <time dateTime={r.createdAt} className="text-xs text-text-secondary">
          {formatDayTime(r.createdAt)}
        </time>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <UserChip label="Denunciou" user={r.reporter} kind="reporter" />
        <ArrowRight className="hidden h-5 w-5 text-text-muted sm:block" aria-hidden />
        <UserChip label="Denunciado" user={r.reported} kind="reported" />
      </div>

      <div className="mt-3 rounded-lg border border-border-default bg-bg-secondary p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Texto denunciado</p>
        {r.reportedText ? (
          <>
            <p className={cn('mt-1 whitespace-pre-wrap break-words text-sm text-text-primary', !expanded && long && 'line-clamp-6')} data-report-text>
              {r.reportedText}
            </p>
            {long && (
              <button type="button" onClick={() => setExpanded((v) => !v)} className="mt-1 text-sm font-medium text-accent-blue hover:underline">
                {expanded ? 'Mostrar menos' : 'Mostrar tudo'}
              </button>
            )}
          </>
        ) : (
          <p className="mt-1 text-sm italic text-text-secondary">Sem texto (a conversa não tinha mensagem do denunciado).</p>
        )}
      </div>

      {r.details && (
        <p className="mt-3 text-sm text-text-primary" data-report-details>
          <span className="font-semibold text-text-secondary">Detalhes: </span>
          {r.details}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
          {r.conversationId && (
            <Link to={conversationPath(r.conversationId)} className="font-medium text-accent-blue hover:underline" title="Só abre para quem participa da conversa">
              Conversa {r.conversationId.slice(0, 8)}
            </Link>
          )}
          {!open && r.reviewedAt && (
            <span>
              Revisada em {formatDayTime(r.reviewedAt)}
              {r.reviewedByName ? ` por ${r.reviewedByName}` : ''}
            </span>
          )}
        </div>
        {open && (
          <Button variant="secondary" size="sm" onClick={onReview} loading={reviewing} data-report-review>
            <Check className="h-4 w-4" aria-hidden />
            Marcar como revisada
          </Button>
        )}
      </div>
    </li>
  )
}

function UserChip({ label, user, kind }: { label: string; user: AdminReportUser; kind: string }) {
  return (
    <Link
      to={userDetailPath(user.id)}
      className="flex min-w-0 items-center gap-3 rounded-lg border border-border-default bg-bg-secondary px-3 py-2 transition-colors hover:bg-bg-tertiary"
      data-report-user={kind}
    >
      <Avatar src={user.photoUrl} name={user.fullName} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-text-secondary">{label}</span>
        <span className="block truncate text-sm font-medium text-text-primary">
          {user.fullName} <span className="font-normal text-text-secondary">@{user.handle}</span>
        </span>
      </span>
      {!user.isActive && <Badge color="gray">Inativa</Badge>}
    </Link>
  )
}
