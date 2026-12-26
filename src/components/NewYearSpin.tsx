import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Catalogue } from '../lib/data'
import { useI18n } from '../lib/i18n'
import { season } from '../lib/newYear'

const SPARKS = Array.from({ length: 12 }, (_, i) => i * 30)

// New Year game on the homepage: the visitor taps Spin, the courses roll past
// like a slot machine and stop on one, which is offered as "your 2027 course".
export default function NewYearSpin({ catalogue }: { catalogue: Catalogue }) {
  const { t, pick } = useI18n()
  const courses = catalogue.courses
  const [index, setIndex] = useState(0)
  const [state, setState] = useState<'idle' | 'spinning' | 'done'>('idle')
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), [])

  if (!season() || courses.length === 0) return null

  function spin() {
    if (state === 'spinning') return
    setState('spinning')
    const steps = 14 + Math.floor(Math.random() * courses.length * 2)
    let at = 0
    for (let s = 1; s <= steps; s++) {
      at += 60 + s * s * 1.6 // slows down near the end
      timers.current.push(
        window.setTimeout(() => {
          setIndex((i) => (i + 1) % courses.length)
          if (s === steps) setState('done')
        }, at),
      )
    }
  }

  const course = courses[index]

  return (
    <section className="ny-spin-section">
      <div className="wrap">
        <div className={`ny-spin ${state}`}>
          <div className="ny-spin-copy">
            <div className="eyebrow">{t('spinEyebrow')}</div>
            <h2>{t('spinTitle')}</h2>
            <p className="muted">{t('spinSub')}</p>
          </div>
          <div className="ny-spin-play">
            <div className="ny-reel" aria-live="polite">
              {state === 'done' && (
                <span className="fw hi ny-reel-burst" aria-hidden="true">
                  {SPARKS.map((a) => (
                    <i key={a} style={{ ['--a' as string]: `${a}deg` }} />
                  ))}
                </span>
              )}
              <div className="ny-reel-item" key={`${index}-${state}`}>
                <div className="app" aria-hidden="true">
                  {state === 'idle' ? '?' : course.badge}
                </div>
                <div>
                  {state === 'done' && <div className="ny-reel-label">{t('spinResult')}</div>}
                  <strong>{state === 'idle' ? t('spinWho') : pick(course, 'title')}</strong>
                  {state === 'done' && <div className="ny-reel-gift">{t('nyPlus7')}</div>}
                </div>
              </div>
            </div>
            <div className="cta">
              <button className="btn gold ny-spin-btn" type="button" onClick={spin} disabled={state === 'spinning'}>
                {state === 'done' ? t('spinAgain') : t('spinBtn')}
              </button>
              {state === 'done' && (
                <Link className="btn ghost" to={`/courses/${course.id}`}>
                  {t('spinBuy')}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
