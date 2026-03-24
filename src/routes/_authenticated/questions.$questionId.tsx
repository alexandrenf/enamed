import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Eye,
  Flag,
  Image as ImageIcon,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { useEffect, useState, useTransition } from 'react'
import {
  loadQuestionDetail,
  markViewed,
  revealAnswer,
  submitAnswer,
  toggleBookmark,
  toggleClear,
  toggleFlag,
} from '#/lib/server/actions'
import { formatDateTime, resultLabel, statusLabel } from '#/lib/qbank'

export const Route = createFileRoute('/_authenticated/questions/$questionId')({
  loader: async ({ params }) =>
    loadQuestionDetail({
      data: {
        questionId: params.questionId,
      },
    }),
  component: QuestionDetailPage,
})

function QuestionDetailPage() {
  const data = Route.useLoaderData()
  const params = Route.useParams()
  const router = useRouter()
  const [wasUnsure, setWasUnsure] = useState(data.state?.wasUnsure ?? false)
  const [pendingAction, setPendingAction] = useState<string | null>(null)
  const [isRefreshing, startRefresh] = useTransition()

  useEffect(() => {
    setWasUnsure(data.state?.wasUnsure ?? false)
  }, [data.question.questionId, data.state?.wasUnsure])

  useEffect(() => {
    void markViewed({
      data: {
        questionId: params.questionId,
      },
    })
  }, [params.questionId])

  const validAnswers = data.question.likelyAnswers.length
    ? data.question.likelyAnswers
    : data.question.officialAnswer
      ? [data.question.officialAnswer]
      : []
  const hasAnswerKey = validAnswers.length > 0
  const hasResolution = Boolean(data.state?.lastResult || data.attempts.length)
  const lastSelectedChoice = data.state?.lastSelectedChoice ?? null

  function refreshRoute() {
    return new Promise<void>((resolve) => {
      startRefresh(() => {
        void router.invalidate().then(() => resolve())
      })
    })
  }

  async function runAction(
    actionKey: string,
    action: () => Promise<unknown>,
  ) {
    setPendingAction(actionKey)
    try {
      await action()
      await refreshRoute()
    } finally {
      setPendingAction(null)
    }
  }

  return (
    <section className="detail-stack">
      <article className="panel detail-header p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">
              {data.question.year} · {data.question.examSlug} · Q
              {data.question.number}
            </p>
            <h1 className="section-title">{data.question.area}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="status-pill">{statusLabel(data.question.status)}</span>
            {data.state?.queueBucket ? (
              <span className="status-pill status-pill-accent">
                {data.state.queueBucket}
              </span>
            ) : null}
            {data.question.visualCue ? (
              <span className="status-pill">
                <ImageIcon className="h-4 w-4" />
                Questão visual
              </span>
            ) : null}
          </div>
        </div>

        {data.question.tags.length ? (
          <div className="mt-5 flex flex-wrap gap-2">
            {data.question.tags.map((tag) => (
              <span key={tag} className="tag-pill">
                #{tag}
              </span>
            ))}
          </div>
        ) : null}
      </article>

      <div className="detail-grid">
        <article className="panel p-6 sm:p-8">
          <div className="prose prose-neutral max-w-none prose-p:text-[var(--ink)] prose-li:text-[var(--ink)]">
            <p>{data.question.stem}</p>
          </div>

          {data.question.assets.length ? (
            <div className="asset-grid">
              {data.question.assets.map((asset) => (
                <figure key={asset.relativePath} className="asset-card">
                  {asset.url && asset.contentType.startsWith('image/') ? (
                    <img src={asset.url} alt="" className="asset-image" />
                  ) : (
                    <div className="asset-fallback">
                      <ImageIcon className="h-5 w-5" />
                      <span>{asset.relativePath}</span>
                    </div>
                  )}
                </figure>
              ))}
            </div>
          ) : null}

          <div className="choice-list">
            {data.question.choices.map((choice) => {
              const isCorrect = hasResolution && validAnswers.includes(choice.label)
              const isIncorrect =
                hasResolution &&
                lastSelectedChoice === choice.label &&
                !validAnswers.includes(choice.label)

              return (
                <button
                  key={choice.label}
                  type="button"
                  className={[
                    'choice-card',
                    isCorrect ? 'choice-card-correct' : '',
                    isIncorrect ? 'choice-card-incorrect' : '',
                  ].join(' ')}
                  onClick={() =>
                    runAction(`answer:${choice.label}`, () =>
                      submitAnswer({
                        data: {
                          questionId: data.question.questionId,
                          selectedChoice: choice.label,
                          wasUnsure,
                        },
                      }),
                    )
                  }
                  disabled={!hasAnswerKey || Boolean(pendingAction) || isRefreshing}
                >
                  <span className="choice-bullet">{choice.label}</span>
                  <span className="choice-text">{choice.text}</span>
                  {isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-[var(--olive)]" />
                  ) : isIncorrect ? (
                    <XCircle className="h-5 w-5 text-[var(--rose)]" />
                  ) : null}
                </button>
              )
            })}
          </div>

          <div className="detail-actions mt-6">
            <label className="toggle-shell">
              <input
                type="checkbox"
                checked={wasUnsure}
                onChange={(event) => setWasUnsure(event.target.checked)}
              />
              <span>Eu estava em dúvida</span>
            </label>

            <button
              type="button"
              className="button-secondary"
              onClick={() =>
                runAction('reveal', () =>
                  revealAnswer({
                    data: {
                      questionId: data.question.questionId,
                    },
                  }),
                )
              }
              disabled={Boolean(pendingAction) || isRefreshing}
            >
              <Eye className="h-4 w-4" />
              Revelar resposta
            </button>
          </div>

          {!hasAnswerKey ? (
            <p className="mt-4 rounded-2xl border border-[var(--line)] bg-[rgba(43,111,119,0.08)] px-4 py-3 text-sm text-[var(--muted)]">
              Esta questão não tem gabarito consolidado suficiente para marcar
              alternativa automaticamente. Você ainda pode revelar as notas.
            </p>
          ) : null}

          {hasResolution ? (
            <div className="notes-grid mt-8">
              {data.question.officialNote ? (
                <article className="note-card">
                  <p className="eyebrow">Nota oficial</p>
                  <p>{data.question.officialNote}</p>
                </article>
              ) : null}
              {data.question.inferredNote ? (
                <article className="note-card">
                  <p className="eyebrow">Nota inferida</p>
                  <p>{data.question.inferredNote}</p>
                </article>
              ) : null}
            </div>
          ) : null}
        </article>

        <aside className="detail-sidebar">
          <article className="panel p-5">
            <p className="eyebrow">Estado atual</p>
            <div className="mt-4 space-y-3 text-sm text-[var(--muted)]">
              <p>Fila: {data.state?.queueBucket ?? 'ainda não entrou'}</p>
              <p>Último resultado: {resultLabel(data.state?.lastResult ?? null)}</p>
              <p>Tentativas: {data.state?.attemptsCount ?? 0}</p>
              <p>Última atividade: {formatDateTime(data.state?.lastAnsweredAt ?? 0)}</p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                className="button-ghost"
                onClick={() =>
                  runAction('bookmark', () =>
                    toggleBookmark({
                      data: {
                        questionId: data.question.questionId,
                        bookmarked: !Boolean(data.state?.isBookmarked),
                      },
                    }),
                  )
                }
                disabled={Boolean(pendingAction) || isRefreshing}
              >
                <Bookmark className="h-4 w-4" />
                {data.state?.isBookmarked ? 'Desfavoritar' : 'Favoritar'}
              </button>
              <button
                type="button"
                className="button-ghost"
                onClick={() =>
                  runAction('flag', () =>
                    toggleFlag({
                      data: {
                        questionId: data.question.questionId,
                        flagged: !Boolean(data.state?.isFlagged),
                      },
                    }),
                  )
                }
                disabled={Boolean(pendingAction) || isRefreshing}
              >
                <Flag className="h-4 w-4" />
                {data.state?.isFlagged ? 'Remover dúvida' : 'Marcar dúvida'}
              </button>
              <button
                type="button"
                className="button-ghost"
                onClick={() =>
                  runAction('clear', () =>
                    toggleClear({
                      data: {
                        questionId: data.question.questionId,
                        cleared: !Boolean(data.state?.isCleared),
                      },
                    }),
                  )
                }
                disabled={Boolean(pendingAction) || isRefreshing}
              >
                {data.state?.isCleared ? (
                  <RotateCcw className="h-4 w-4" />
                ) : (
                  <Archive className="h-4 w-4" />
                )}
                {data.state?.isCleared ? 'Reabrir' : 'Limpar'}
              </button>
            </div>
          </article>

          <article className="panel p-5">
            <p className="eyebrow">Tentativas anteriores</p>
            <div className="mt-4 space-y-3">
              {data.attempts.length ? (
                data.attempts.map((attempt) => (
                  <div key={attempt.attemptId} className="attempt-row">
                    <div>
                      <p className="m-0 font-semibold text-[var(--ink)]">
                        {resultLabel(attempt.result)}
                      </p>
                      <p className="m-0 text-sm text-[var(--muted)]">
                        {attempt.selectedChoice
                          ? `Marcada: ${attempt.selectedChoice}`
                          : 'Sem alternativa marcada'}
                        {attempt.wasUnsure ? ' · com dúvida' : ''}
                      </p>
                    </div>
                    <span className="text-xs text-[var(--muted)]">
                      {formatDateTime(attempt.answeredAt)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-[var(--muted)]">
                  Nenhuma tentativa registrada ainda.
                </p>
              )}
            </div>
          </article>
        </aside>
      </div>

      <div className="detail-nav">
        {data.previousQuestionId ? (
          <Link
            to="/questions/$questionId"
            params={{ questionId: data.previousQuestionId }}
            className="button-secondary"
          >
            <ArrowLeft className="h-4 w-4" />
            Questão anterior
          </Link>
        ) : (
          <span />
        )}
        {data.nextQuestionId ? (
          <Link
            to="/questions/$questionId"
            params={{ questionId: data.nextQuestionId }}
            className="button-secondary"
          >
            Próxima questão
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : null}
      </div>
    </section>
  )
}
