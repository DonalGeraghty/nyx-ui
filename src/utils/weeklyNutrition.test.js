import { describe, expect, it } from 'vitest'
import { aggregateWeek, defaultTargets, validTargets, targetMet, weeklySummary } from './weeklyNutrition'
import { weekPeriodFor } from './nutrition'

describe('weekly nutrition', () => {
  const now = new Date(2026, 11, 12, 12)
  const period = weekPeriodFor(now)
  const meal = (day, calories, protein) => ({ datetime: new Date(2026,11,day,12).toISOString(), calories, protein })
  it('creates Monday through Sunday and excludes other weeks', () => {
    const days = aggregateWeek([meal(6,999,99),meal(7,1500,140),meal(7,100,10),meal(12,500,40)],period,now)
    expect(days.map(d=>d.label)).toEqual(['Mon','Tue','Wed','Thu','Fri','Sat','Sun'])
    expect(days[0].calories).toBe(1600)
    expect(days[0].protein).toBe(150)
    expect(days[1].calories).toBeNull()
    expect(days[1].status).toBe('unlogged')
    expect(days[5].status).toBe('in progress')
    expect(days[6].status).toBe('upcoming')
    expect(weeklySummary(days,defaultTargets)).toEqual({count:1,calories:1600,protein:150,caloriesMet:1,proteinMet:1})
  })
  it('does not treat higher protein as failure or missing data as zero', () => {
    expect(targetMet({protein:180},'protein',defaultTargets)).toBe(true)
    expect(targetMet({calories:1700},'calories',defaultTargets)).toBe(true)
    expect(targetMet({calories:1701},'calories',defaultTargets)).toBe(false)
    expect(targetMet({calories:null},'calories',defaultTargets)).toBeNull()
    expect(weeklySummary(aggregateWeek([],period,now),defaultTargets).calories).toBeNull()
  })
  it('validates target ranges', () => {
    expect(validTargets(defaultTargets)).toBe(true)
    expect(validTargets({...defaultTargets,calorieMin:1800})).toBe(false)
    expect(validTargets({...defaultTargets,proteinMin:0})).toBe(false)
  })
})
