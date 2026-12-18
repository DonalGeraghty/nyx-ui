import { useEffect, useRef, useState } from 'react'
import { useContentMotion } from '../assistant/motion/useContentMotion'
import { useAuth } from '../context/AuthContext'
import { useTabScroll } from '../features/finance/context/TabSessionContext'
import { demoFoodEntries } from '../data/foodEntries'
import { listMealsForPeriod, toDisplayEntries } from '../services/nutrition'
import { addLocalDays, localDateFromKey, localDateKey, weekPeriodFor } from '../utils/nutrition'
import { aggregateWeek, defaultTargets, validTargets, targetMet, weeklySummary } from '../utils/weeklyNutrition'
import WeekNavigator from '../components/WeekNavigator'
import NutritionTargetChart from '../components/NutritionTargetChart'
import './WeeklyNutrition.css'

function readTargets(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return validTargets(saved) ? saved : defaultTargets
  } catch { return defaultTargets }
}

function TargetSettings({ targets, onSave }) {
  const [draft, setDraft] = useState(targets)
  const [error, setError] = useState('')
  const fields = [['calorieMin','Calorie minimum'],['calorieMax','Calorie maximum'],['proteinMin','Protein minimum (g)'],['proteinPreferred','Preferred upper (g)']]
  return <details className="nutrition-panel"><summary>Nutrition targets</summary><p>Personal targets apply to all displayed weeks on this browser.</p>
    <form className="nutrition-target-form" onSubmit={e => {
      e.preventDefault()
      if (!validTargets(draft)) { setError('Enter positive targets with minimums no greater than maximums.'); return }
      setError(onSave(draft) ? '' : 'Targets updated for this session; browser storage is unavailable.')
    }}>
      {fields.map(([key,label]) => <label key={key}>{label}<input type="number" min="1" step="1" required value={draft[key]} onChange={e => setDraft(previous => ({...previous,[key]:Number(e.target.value)}))}/></label>)}
      <button className="nutrition-action" type="submit">Save targets</button>
    </form>{error && <p role="alert">{error}</p>}
  </details>
}

function Consistency({ days, targets, summary }) {
  return <section data-nyx-content className="nutrition-panel"><h2>Weekly consistency</h2><p>Based on past days with recorded meals; logging may be incomplete.</p>
    <div className="nutrition-consistency"><span/>{days.map(d => <span key={d.key}>{d.label}</span>)}
      {['calories','protein'].map(metric => <div key={metric} style={{display:'contents'}}><span>{metric === 'calories'?'Calories':'Protein'}</span>{days.map(d => {
        const met = targetMet(d,metric,targets)
        const status = d.status === 'logged' ? (met?'met':'outside') : d.status
        return <span key={d.key} className={'nutrition-cell '+status} title={d.label+': '+status} aria-label={d.label+': '+status}>{status==='met'?'✓':status==='outside'?'·':status==='in progress'?'…':'–'}</span>
      })}</div>)}
    </div><p>Calories: {summary.caloriesMet}/{summary.count} days · Protein: {summary.proteinMet}/{summary.count} days</p>
  </section>
}

function DayDetail({ day, targets }) {
  return <section data-nyx-detail className="nutrition-panel"><h2>{day.label} overview</h2><p>{day.key} · {day.status}</p>
    {day.calories === null ? <p>No meals recorded.</p> : <>
      <p><strong>{day.calories.toLocaleString()} kcal · {day.protein} g protein</strong></p>
      <p>{day.calories < targets.calorieMin ? (targets.calorieMin-day.calories).toLocaleString()+' kcal below lower target' : day.calories > targets.calorieMax ? (day.calories-targets.calorieMax).toLocaleString()+' kcal above upper target' : 'Calories within range'} · {targetMet(day,'protein',targets)?'Protein goal reached':Math.round((targets.proteinMin-day.protein)*10)/10+' g to protein goal'}{day.status==='in progress'?' (so far today)':''}</p>
      {day.entries.map((meal,i) => <div key={meal.id || i} className="nutrition-meal"><span>{meal.food}</span><span>{meal.calories} kcal · {meal.protein} g</span></div>)}
    </>}
  </section>
}

function WeeklyDashboard({ user, logout }) {
  const now = new Date()
  const currentPeriod = weekPeriodFor(now)
  const [week, setWeek] = useState(currentPeriod.key)
  const period = weekPeriodFor(localDateFromKey(week))
  const [selected, setSelected] = useState(localDateKey(now))
  const [result, setResult] = useState(null)
  const [retry, setRetry] = useState(0)
  const storageKey = 'nyx.nutrition.targets.' + (user?.accountId || 'demo')
  const [targets, setTargets] = useState(() => readTargets(storageKey))
  const saveTargets = value => {
    setTargets(value)
    try { localStorage.setItem(storageKey,JSON.stringify(value)); return true } catch { return false }
  }
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const requested = weekPeriodFor(localDateFromKey(week))
    const publish = value => { if (active) setResult({week,retry,...value}) }
    if (user?.isDemo) publish({entries:demoFoodEntries})
    else listMealsForPeriod({...requested,signal:controller.signal}).then(({entries,pagination}) => publish({entries:toDisplayEntries(entries),truncated:pagination?.truncated})).catch(error => {
      if (!active || error.name === 'AbortError') return
      if (error.status === 401) logout()
      else publish({error:error.message || 'Could not load nutrition data.'})
    })
    return () => { active=false; controller.abort() }
  },[week,retry,user?.isDemo,logout])
  const loaded = result?.week === week && result?.retry === retry
  useTabScroll('nutrition-week:' + week, loaded)
  const days = aggregateWeek(loaded ? result.entries || [] : [],period,now)
  const summary = weeklySummary(days,targets)
  const day = days.find(d => d.key === selected) || days[0]
  const pageRef = useRef(null)
  useContentMotion(pageRef, result, loaded && !result?.error)
  useContentMotion(pageRef, day.key, loaded && !result?.error, '[data-nyx-detail]')
  const showPeriod = date => {
    const next = weekPeriodFor(date)
    if (next.key > currentPeriod.key) return
    setWeek(next.key)
    setSelected(next.key === currentPeriod.key ? localDateKey(now) : next.key)
  }
  return <main ref={pageRef} className="content-page"><div className="content-inner weekly-nutrition">
    <header><h1>Weekly nutrition</h1></header>
    <WeekNavigator period={period} current={week===currentPeriod.key} loading={!loaded} onPrevious={()=>showPeriod(addLocalDays(period.start,-7))} onNext={()=>showPeriod(addLocalDays(period.start,7))} onCurrent={()=>showPeriod(currentPeriod.start)}/>
    {!loaded ? <div className="midnight-skeleton" role="status"><span>Loading this week…</span><i aria-hidden="true"/><i aria-hidden="true"/></div> : result.error ? <div role="alert"><p>{result.error}</p><button className="nutrition-action" onClick={()=>setRetry(n=>n+1)}>Try again</button></div> : <>
      {result.truncated && <p role="alert">This week contains more than 500 entries. Totals may be incomplete.</p>}
      <div data-nyx-content className="nutrition-summary">
        {[['Average calories',summary.calories,'kcal','#b48af4'],['Average protein',summary.protein,'g','#87cbb6'],['Calories in range',summary.count?summary.caloriesMet+'/'+summary.count:null,'days','#92d7b6'],['Protein goal met',summary.count?summary.proteinMet+'/'+summary.count:null,'days','#92d7b6']].map(([label,value,unit,color])=><div className="nutrition-panel" key={label}><small>{label}</small><strong style={{color}}>{value?.toLocaleString() ?? '—'}</strong><small>{unit} · past logged days</small></div>)}
      </div>
      <div data-nyx-content className="nutrition-layout">{['calories','protein'].map(metric=><NutritionTargetChart key={metric} days={days} metric={metric} targets={targets} selected={day.key} onSelect={setSelected}/>)}</div>
      <div className="nutrition-layout"><Consistency days={days} targets={targets} summary={summary}/><DayDetail day={day} targets={targets}/></div>
    </>}
    <TargetSettings targets={targets} onSave={saveTargets}/>
  </div></main>
}

export default function ChartsPage() {
  const { user, logout } = useAuth()
  return <WeeklyDashboard key={user?.accountId || 'anonymous'} user={user} logout={logout}/>
}
