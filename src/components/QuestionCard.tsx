import { Link } from '@tanstack/react-router'
import { Bookmark, Flag, Image as ImageIcon, MoveRight } from 'lucide-react'
import type { QuestionCardData } from '#/lib/qbank'
import {
  formatDateTime,
  formatExamLabel,
  resultLabel,
  statusLabel,
} from '#/lib/qbank'

const queueLabels: Record<NonNullable<QuestionCardData['queueBucket']>, string> = {
  review: 'Revisão',
  inbox: 'Inbox',
  cleared: 'Limpa',
}

export default function QuestionCard({ item }: { item: QuestionCardData }) {
  return (
    <Link
      to="/questions/$questionId"
      params={{ questionId: item.questionId }}
      className="question-card"
    >
      <div className="question-card-head">
        <div>
          <p className="question-card-kicker">
            {formatExamLabel(item.examSlug, item.year)} · Q{item.number}
          </p>
          <h3 className="question-card-title">{item.area}</h3>
        </div>
        <MoveRight className="h-4 w-4 text-[var(--muted)]" />
      </div>

      <div className="question-card-chips">
        <span className="status-pill">{statusLabel(item.status)}</span>
        {item.queueBucket ? (
          <span className="status-pill status-pill-accent">
            {queueLabels[item.queueBucket]}
          </span>
        ) : null}
        {item.visualCue || item.hasAssets ? (
          <span className="status-pill">
            <ImageIcon className="h-3.5 w-3.5" />
            Imagem
          </span>
        ) : null}
        {item.isBookmarked ? (
          <span className="status-pill">
            <Bookmark className="h-3.5 w-3.5" />
            Favorita
          </span>
        ) : null}
        {item.isFlagged ? (
          <span className="status-pill">
            <Flag className="h-3.5 w-3.5" />
            Dúvida
          </span>
        ) : null}
      </div>

      <p className="question-card-stem">{item.stemPreview}</p>

      {item.tags.length ? (
        <div className="question-card-tags">
          {item.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="tag-pill">
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      <div className="question-card-meta">
        <span>{item.attemptsCount} tentativa(s)</span>
        <span>{resultLabel(item.lastResult)}</span>
        <span>{formatDateTime(item.lastAnsweredAt)}</span>
      </div>
    </Link>
  )
}
