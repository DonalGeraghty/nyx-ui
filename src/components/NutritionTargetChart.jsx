import { useId } from 'react'
import { scaleBand, scaleLinear } from 'd3'
import { targetMet } from '../utils/weeklyNutrition'

export default function NutritionTargetChart({ days, metric, targets, selected, onSelect }) {
  const id = useId()
  const protein = metric === 'protein'
  const low = protein ? targets.proteinMin : targets.calorieMin
  const high = protein ? targets.proteinPreferred : targets.calorieMax
  const unit = protein ? 'g' : 'kcal'
  const title = protein ? 'Protein intake' : 'Energy intake'
  const accent = protein ? '#a6b9f4' : '#e5c290'
  const x = scaleBand(days.map(d => d.key), [55, 390]).padding(.42)
  const y = scaleLinear([0, Math.max(protein ? 200 : 2400, high * 1.15, ...days.map(d => (d[metric] ?? 0) * 1.12))], [205, 24]).nice()
  const active = days.find(d => d.key === selected)
  const color = d => targetMet(d, metric, targets) ? '#92d7b6' : !protein && d[metric] > high ? '#d89389' : accent
  return <section className="nutrition-panel">
    <div className="nutrition-chart-heading"><div><h2>{title}</h2><p>{protein ? 'Minimum ' + low + ' g · preferred ' + low + '–' + high + ' g' : 'Target ' + low.toLocaleString() + '–' + high.toLocaleString() + ' kcal'}</p></div>
      <strong style={{ color: accent }}>{active?.[metric]?.toLocaleString() ?? '—'} <small>{unit}</small></strong></div>
    <svg viewBox="0 0 405 245" role="group" aria-label={title}>
      <defs>{[['good','#92d7b6','#346d59'],['other',accent,protein?'#4e5e91':'#836140'],['above','#d89389','#8b514b']].map(([key,from,to]) => <linearGradient key={key} id={id+key} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={from}/><stop offset="100%" stopColor={to}/></linearGradient>)}</defs>
      <rect x="55" y={y(high)} width="335" height={y(low)-y(high)} rx="3" fill="#92d7b6" opacity=".12"/>
      {y.ticks(4).map(t => <g key={t}><line x1="55" x2="390" y1={y(t)} y2={y(t)} stroke="#2b3038"/><text x="46" y={y(t)+4} textAnchor="end" className="nutrition-axis">{t.toLocaleString()}</text></g>)}
      {[low,high].map((v,i) => <line key={i} x1="55" x2="390" y1={y(v)} y2={y(v)} stroke="#92d7b6" strokeDasharray="4 4" opacity=".65"/>)}
      {days.map(d => {
        const value = d[metric]
        const mid = x(d.key)+x.bandwidth()/2
        const gradient = targetMet(d,metric,targets) ? 'good' : !protein && value > high ? 'above' : 'other'
        return <g key={d.key} role="button" tabIndex={0} aria-pressed={selected===d.key} aria-label={d.label + ', ' + (value === null ? d.status : value+' '+unit+', '+d.status)} onClick={() => onSelect(d.key)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(d.key) } }}>
          <title>{d.label}: {value === null ? d.status : value+' '+unit}</title>
          <rect x={mid-22} y="10" width="44" height="228" rx="7" fill={selected===d.key?'#ffffff0d':'transparent'}/>
          {value === null ? <rect x={mid-10} y="192" width="20" height="13" rx="3" stroke="#525865" strokeDasharray="3 3" fill="none"/> : <><rect className="nutrition-bar" x={x(d.key)} y={y(value)} width={x.bandwidth()} height={Math.max(1,y(0)-y(value))} rx="4" fill={'url(#'+id+gradient+')'} opacity={d.status==='in progress'?.5:1}/><text x={mid} y={y(value)-7} textAnchor="middle" fill={color(d)} fontSize="11">{Math.round(value).toLocaleString()}</text></>}
          <text x={mid} y="223" textAnchor="middle" className="nutrition-axis">{d.label}</text>
          {selected===d.key && <circle cx={mid} cy="234" r="2" fill={accent}/>}
        </g>
      })}
    </svg>
    <p className="nutrition-legend"><span style={{color:'#92d7b6'}}>● {protein?'Goal met':'Within range'}</span><span style={{color:accent}}>● Below {protein?'goal':'range'}</span>{!protein && <span style={{color:'#d89389'}}>● Above range</span>}<span>Faded: today · dashed: no data</span></p>
  </section>
}
