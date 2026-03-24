export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="site-footer px-4 pb-14 pt-10">
      <div className="page-wrap flex flex-col gap-3 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <p className="m-0 text-sm text-[var(--muted)]">
          &copy; {year} Provas Resi. QBank reconstruído com TanStack Start,
          Convex e Better Auth.
        </p>
        <p className="eyebrow m-0">Residência médica sem viewer genérico</p>
      </div>
      <div className="page-wrap mt-4 flex flex-wrap items-center gap-3 text-sm text-[var(--muted)]">
        <span className="status-pill">Histórico</span>
        <span className="status-pill">Inbox</span>
        <span className="status-pill">Revisão</span>
        <span className="status-pill">Limpas</span>
      </div>
    </footer>
  )
}
