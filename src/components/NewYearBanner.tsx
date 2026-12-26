import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n'
import { season, timeLeft } from '../lib/newYear'

// Gold confetti pieces: [left %, delay s, duration s, size px, round?]
const CONFETTI: [number, number, number, number, boolean][] = Array.from({ length: 26 }, (_, i) => [
  (i * 37) % 100,
  (i * 0.53) % 6,
  5 + ((i * 7) % 5),
  5 + ((i * 3) % 5),
  i % 3 === 0,
])

// Firework bursts: [left %, top %, delay s, colour class]
const FIREWORKS: [number, number, number, string][] = [
  [5, 22, 0, ''],
  [92, 28, 1.1, 'hi'],
  [62, 22, 2.2, 'white'],
  [48, 88, 3.1, 'hi'],
]
const SPARKS = Array.from({ length: 12 }, (_, i) => i * 30)

const pad = (n: number) => String(n).padStart(2, '0')

export default function NewYearBanner() {
  const { t } = useI18n()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const kind = season(now)
  if (!kind) return null
  const left = timeLeft(now)

  return (
    <aside className="ny-banner" aria-label={t('nyLabel')}>
      <div className="ny-confetti" aria-hidden="true">
        {CONFETTI.map(([x, delay, dur, size, round], i) => (
          <i
            key={i}
            className={round ? 'round' : undefined}
            style={{ left: `${x}%`, animationDelay: `${delay}s`, animationDuration: `${dur}s`, width: size, height: round ? size : size * 1.8 }}
          />
        ))}
      </div>
      <div className="ny-fireworks" aria-hidden="true">
        {FIREWORKS.map(([x, y, delay, tone], i) => (
          <span key={i} className={`fw ${tone}`} style={{ left: `${x}%`, top: `${y}%`, ['--d' as string]: `${delay}s` }}>
            {SPARKS.map((a) => (
              <i key={a} style={{ ['--a' as string]: `${a}deg` }} />
            ))}
          </span>
        ))}
      </div>
      <div className="wrap ny-inner">
        <div className="ny-text">
          <strong className="ny-title">{kind === 'genna' ? t('nyGenna') : t('nyTitle')}</strong>
          <span className="ny-gift">{t('nyGift')}</span>
        </div>
        <div className="ny-side">
          <div className="ny-count" role="timer" aria-label={t('nyEnds')}>
            <span className="ny-ends">{t('nyEnds')}</span>
            <span className="ny-cells">
              <b>{left.days}</b>
              <small>{t('nyD')}</small>
              <b>{pad(left.hours)}</b>
              <small>{t('nyH')}</small>
              <b>{pad(left.minutes)}</b>
              <small>{t('nyM')}</small>
              <b key={left.seconds} className="tick">
                {pad(left.seconds)}
              </b>
              <small>{t('nyS')}</small>
            </span>
          </div>
          <Link className="btn gold small" to="/courses">
            {t('ctaCourses')}
          </Link>
        </div>
      </div>
    </aside>
  )
}
