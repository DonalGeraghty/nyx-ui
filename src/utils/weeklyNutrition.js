import { addLocalDays, localDateKey, entryIsInPeriod, totalNutrition } from './nutrition'

export const defaultTargets = { calorieMin: 1500, calorieMax: 1700, proteinMin: 140, proteinPreferred: 160 }
export function validTargets(t) {
  return t && Object.keys(defaultTargets).every(k => Number.isFinite(t[k]) && t[k] > 0) &&
    t.calorieMin <= t.calorieMax && t.proteinMin <= t.proteinPreferred
}
export function aggregateWeek(entries, period, now = new Date()) {
  const today = localDateKey(now)
  return Array.from({ length: 7 }, (_, i) => {
    const date = addLocalDays(period.start, i)
    const key = localDateKey(date)
    const meals = entries.filter(e => entryIsInPeriod(e, period) && localDateKey(e.datetime) === key)
    const totals = totalNutrition(meals)
    return { key, label: date.toLocaleDateString('en-IE', { weekday: 'short' }), entries: meals,
      calories: meals.length ? totals.calories : null, protein: meals.length ? totals.protein : null,
      status: key > today ? 'upcoming' : key === today ? 'in progress' : meals.length ? 'logged' : 'unlogged' }
  })
}
export function targetMet(day, metric, targets) {
  const value = day[metric]
  if (value === null) return null
  return metric === 'protein' ? value >= targets.proteinMin : value >= targets.calorieMin && value <= targets.calorieMax
}
export function weeklySummary(days, targets) {
  const assessed = days.filter(d => d.status === 'logged')
  const average = metric => assessed.length ? Math.round(assessed.reduce((sum, d) => sum + d[metric], 0) / assessed.length) : null
  return { count: assessed.length, calories: average('calories'), protein: average('protein'),
    caloriesMet: assessed.filter(d => targetMet(d, 'calories', targets)).length,
    proteinMet: assessed.filter(d => targetMet(d, 'protein', targets)).length }
}
