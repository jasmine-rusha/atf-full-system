/* Reusable UI primitives for the ATF system */
import styles from './UI.module.css'

// ── PAGE WRAPPER ─────────────────────────────────────
export function Page({ children }) {
  return <div className={styles.page}>{children}</div>
}

export function PageHeader({ title, desc, action }) {
  return (
    <div className={styles.pageHeader}>
      <div>
        <h1 className={styles.pageTitle}>{title}</h1>
        {desc && <p className={styles.pageDesc}>{desc}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}

// ── STAT CARD ────────────────────────────────────────
export function StatCard({ label, value, sub, accent = 'red' }) {
  return (
    <div className={`${styles.statCard} ${styles[`accent-${accent}`]}`}>
      <div className={styles.statLabel}>{label}</div>
      <div className={styles.statValue}>{value ?? '—'}</div>
      {sub && <div className={styles.statSub}>{sub}</div>}
    </div>
  )
}

// ── CARD ─────────────────────────────────────────────
export function Card({ children, style }) {
  return <div className={styles.card} style={style}>{children}</div>
}

export function CardHeader({ title, icon, action }) {
  return (
    <div className={styles.cardHeader}>
      <span className={styles.cardTitle}>{icon && <span>{icon}</span>}{title}</span>
      {action}
    </div>
  )
}

// ── TABLE ────────────────────────────────────────────
export function Table({ headers, children, empty = 'No data' }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>{headers.map(h => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
      {!children || (Array.isArray(children) && children.length === 0) && (
        <div className={styles.empty}>{empty}</div>
      )}
    </div>
  )
}

// ── SEVERITY PILL ────────────────────────────────────
export function SeverityPill({ level }) {
  return <span className={`${styles.pill} ${styles[`sev${level}`]}`}>{level}</span>
}

// ── STATUS BADGE ─────────────────────────────────────
export function StatusBadge({ status }) {
  return <span className={`${styles.statusBadge} ${styles[`status-${status}`]}`}>{status}</span>
}

// ── BUTTON ───────────────────────────────────────────
export function Btn({ children, onClick, variant = 'primary', disabled, style, type }) {
  return (
    <button
      type={type || 'button'}
      onClick={onClick}
      disabled={disabled}
      className={`${styles.btn} ${styles[`btn-${variant}`]}`}
      style={style}
    >
      {children}
    </button>
  )
}

// ── FIELD ────────────────────────────────────────────
export function Field({ label, children }) {
  return (
    <div className={styles.field}>
      <label>{label}</label>
      {children}
    </div>
  )
}

// ── LOADING ──────────────────────────────────────────
export function Loading({ text = 'Loading...' }) {
  return <div className={styles.loading}>{text}</div>
}

// ── EMPTY STATE ──────────────────────────────────────
export function EmptyState({ icon = '◎', text }) {
  return (
    <div className={styles.emptyState}>
      <span>{icon}</span>
      <span>{text}</span>
    </div>
  )
}

// ── MODAL ────────────────────────────────────────────
export function Modal({ title, onClose, children }) {
  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <span className={styles.modalTitle}>{title}</span>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ── SECTION DIVIDER ──────────────────────────────────
export function Divider({ label, style }) {
  return (
    <div className="divider" style={style}>
      <span>{label}</span>
    </div>
  )
}
