import { Ellipsis } from 'lucide-react'
import { addLocalDays, localDateKey } from '../utils/nutrition'

const fullDate = new Intl.DateTimeFormat('en-IE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const timeOnly = new Intl.DateTimeFormat('en-IE', {
  hour: '2-digit',
  minute: '2-digit',
})

function dayHeading(date, now = new Date()) {
  const label = fullDate.format(date)
  if (localDateKey(date) === localDateKey(now)) return `Today · ${label}`
  if (localDateKey(date) === localDateKey(addLocalDays(now, -1))) {
    return `Yesterday · ${label}`
  }
  return label
}

function DayEntryGroup({
  group,
  demo,
  deletingId,
  onEdit,
  onDelete,
}) {
  const entryLabel = group.totals.meals === 1 ? 'entry' : 'entries'
  const now = new Date()
  const isToday = group.key === localDateKey(now)

  return (
    <section className={`data-day-group${isToday ? " is-today" : ""}`} aria-labelledby={`day-${group.key}`}>
      <header className="data-day-heading">
        <h2 id={`day-${group.key}`}><time dateTime={group.key}>{dayHeading(group.date, now)}</time></h2>
        <p>
          {group.totals.meals} {entryLabel}
          <span aria-hidden="true"> · </span>
          {group.totals.calories.toLocaleString()} kcal
          <span aria-hidden="true"> · </span>
          {group.totals.protein} g protein
        </p>
      </header>
      <ul className="diary-list" role="list" aria-label={`Entries for ${fullDate.format(group.date)}`}>
        {group.entries.map(entry => (
          <li className="diary-row" key={entry.id || `${entry.datetime}-${entry.food}`}>
            <div className="diary-row-copy">
              <strong>{entry.food}</strong>
              <span>{timeOnly.format(new Date(entry.datetime))}</span>
            </div>
            <div className="diary-row-totals">
              <span>{Number(entry.calories).toLocaleString()} kcal</span>
              <small>{entry.protein} g protein</small>
            </div>
            {!demo && <details className="diary-row-actions">
              <summary aria-label={`Actions for ${entry.food}`}><Ellipsis size={19} aria-hidden="true" /></summary>
              <div>
                <button type="button" className="data-edit-button"
                  onClick={event => { event.currentTarget.closest('details').open = false; onEdit(entry) }}
                  disabled={Boolean(deletingId)} aria-label={`Edit ${entry.food}`}>Edit</button>
                <button type="button" className="data-delete-button"
                  onClick={() => onDelete(entry)}
                  disabled={deletingId === entry.id} aria-label={`Delete ${entry.food}`}>{deletingId === entry.id ? 'Deleting…' : 'Delete'}</button>
              </div>
            </details>}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default DayEntryGroup

