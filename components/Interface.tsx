'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import LiveImage from './LiveImage'
import SpaceStill from './SpaceStill'
import { CATS, FILM_SRC, IMG, SANDS_URL, SPACES } from '@/lib/data'

type View = 'plan' | 'space' | 'film'
const catById = Object.fromEntries(CATS.map((c) => [c.id, c]))

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export default function Interface() {
  const [view, setView] = useState<View>('plan')
  const [cat, setCat] = useState('all')
  const [idx, setIdx] = useState(0)
  const [shot, setShot] = useState(0)
  const [panelOn, setPanelOn] = useState(true)
  const [pick, setPick] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [filmMissing, setFilmMissing] = useState(false)
  const vid = useRef<HTMLVideoElement>(null)

  const total = SPACES.length
  const space = SPACES[idx]

  const closeFilm = useCallback(() => {
    vid.current?.pause()
    setPlaying(false)
  }, [])

  const go = useCallback(
    (v: View) => {
      if (v !== 'film') closeFilm()
      setView(v)
    },
    [closeFilm],
  )

  const openSpace = useCallback(
    (i: number) => {
      setIdx((i + total) % total)
      setShot(0)
      go('space')
    },
    [total, go],
  )

  const pickCat = (id: string) => {
    setCat(id)
    setPick(null)
    setHover(null)
    setPanelOn(true)
    go('plan')
  }

  const onFilmError = () => {
    closeFilm()
    setFilmMissing(true)
  }
  const play = () => {
    const v = vid.current
    if (!v) return
    setFilmMissing(false)
    if (v.getAttribute('src') !== FILM_SRC) v.setAttribute('src', FILM_SRC)
    setPlaying(true)
    v.play()?.catch(() => {
      if (v.error) onFilmError()
    })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && view !== 'plan') go('plan')
      if (view === 'space' && e.key === 'ArrowRight') openSpace(idx + 1)
      if (view === 'space' && e.key === 'ArrowLeft') openSpace(idx - 1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [view, idx, go, openSpace])

  // warm the cache for this space's other views and its neighbours so switching is instant
  useEffect(() => {
    if (view !== 'space') return
    const near = [space, SPACES[(idx + 1) % total], SPACES[(idx - 1 + total) % total]]
    near.forEach((s) => s.shots.forEach((k) => { new Image().src = IMG[k] }))
  }, [view, idx, space, total])

  const shownCount = SPACES.filter((s) => cat === 'all' || s.cat === cat).length
  const current = view === 'film' ? null : view === 'space' ? space.cat : cat
  const on = (v: View) => (view === v ? ' on' : '')

  return (
    <div id="app">
      <section id="plan" className={`view${on('plan')}`} aria-label="Master plan">
        <div className="stage" id="stage">
          <LiveImage id="hero" src={IMG.cam1} live={false} alt="Aerial view of the convention centre, its dome, roof terraces and forecourt" />
          {SPACES.map((s, i) => {
            const vis = (cat === 'all' || s.cat === cat) && (pick === null || pick === i)
            if (!vis) return null
            return (
              <div
                key={s.id}
                className={`spot${s.x > 62 ? ' flip' : ''}${hover === i ? ' on' : ''}`}
                style={{ left: `${s.x}%`, top: `${s.y}%`, ['--i' as string]: i }}
              >
                <button type="button" aria-label={`Open ${s.name}, ${s.floor}`} onClick={() => openSpace(i)}>
                  <Icon d={catById[s.cat].icon} />
                </button>
                <div className="tip">
                  <b>{s.name}</b>
                  <span>{s.floor}</span>
                </div>
              </div>
            )
          })}
        </div>
        <div className="scrim-b" />

        <div className={`panel glass${panelOn ? '' : ' away'}`} id="panel">
          {cat === 'all' ? (
            <div key="all" className="swap">
              <div className="eyebrow">Interactive master plan</div>
              <h1 className="display">Explore the centre</h1>
              <p>
                A convention and leisure destination in Alibaug, set beneath a copper dome. Three floors bring together a convention hall, conference rooms, restaurants, sports courts, a pool and a wellness floor.
              </p>
              <p className="hint">Select a marker on the plan to step inside, or filter the spaces from the menu.</p>
            </div>
          ) : (
            <div key={cat} className="swap">
              <div className="eyebrow">{shownCount} spaces</div>
              <h2 className="display">{catById[cat].label}</h2>
              <div className="rows">
                {SPACES.map((s, i) =>
                  s.cat !== cat ? null : (
                    <button
                      key={s.id}
                      style={{ ['--i' as string]: i }}
                      type="button"
                      aria-pressed={pick === i}
                      onClick={() => (pick === i ? openSpace(i) : setPick(i))}
                      onMouseEnter={() => setHover(i)}
                      onFocus={() => setHover(i)}
                      onMouseLeave={() => setHover(null)}
                      onBlur={() => setHover(null)}
                    >
                      <b>{s.name}</b>
                      <span>{pick === i ? 'Open →' : s.floor}</span>
                    </button>
                  ),
                )}
              </div>
            </div>
          )}
          <button type="button" className="panel-close" aria-label="Hide this panel" onClick={() => setPanelOn(false)}>
            <Icon d="M6 6l12 12M18 6L6 18" />
          </button>
        </div>
        <button type="button" className={`glass pill${panelOn ? ' away' : ''}`} id="panelShow" tabIndex={panelOn ? -1 : 0} onClick={() => setPanelOn(true)}>
          Show details
        </button>
      </section>

      <section id="space" className={`view${on('space')}`} aria-label="Space detail">
        <SpaceStill id="spaceImg" src={IMG[space.shots[shot]]} alt={`Render of the ${space.name}`} />
        <div className="scrim-b" />
        <button type="button" className="glass pill" id="back" onClick={() => go('plan')}>
          <Icon d="M15 6l-6 6 6 6" />
          <span>Back to the master plan</span>
        </button>
        <div className="sheet">
          <div className="info glass" key={idx}>
            <div className="eyebrow">{catById[space.cat].label} · {space.floor}</div>
            <h2 className="display">{space.name}</h2>
            <p>{space.desc}</p>
          </div>
          <div className="steps" key={`s${idx}`}>
            <button type="button" className="glass step" onClick={() => openSpace(idx - 1)}>
              <Icon d="M15 6l-6 6 6 6" />
              <span><small>Previous</small><b>{SPACES[(idx - 1 + total) % total].name}</b></span>
            </button>
            <div className="thumbs glass" role="group" aria-label="Views of this space">
              {space.shots.length > 1 &&
                space.shots.map((key, n) => (
                  <button key={key} type="button" aria-label={`${space.name}, view ${n + 1} of ${space.shots.length}`} aria-pressed={n === shot} onClick={() => setShot(n)}>
                    <img src={IMG[key]} alt="" />
                  </button>
                ))}
            </div>
            <button type="button" className="glass step next" onClick={() => openSpace(idx + 1)}>
              <span><small>Next</small><b>{SPACES[(idx + 1) % total].name}</b></span>
              <Icon d="M9 6l6 6-6 6" />
            </button>
          </div>
        </div>
      </section>

      <section id="film" className={`view${on('film')}${playing ? ' playing' : ''}`} aria-label="Walkthrough film">
        <LiveImage id="poster" src={IMG.cam8} live={view === 'film'} alt="The convention centre lit up at night, seen from the air" />
        <div className="shade" />
        <div className="film-c">
          <div className="eyebrow">Walkthrough film</div>
          <h2 className="display">Take the guided walkthrough</h2>
          <button type="button" className="play" aria-label="Play the walkthrough film" onClick={play}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          </button>
          <p id="filmNote" role="status">
            {filmMissing && (
              <>
                The film was not found. Save the walkthrough video in the <code>public</code> folder as <code>walkthrough.mp4</code> and press play again.
              </>
            )}
          </p>
          <button type="button" className="ghost" style={{ alignSelf: 'center' }} onClick={() => go('plan')}>Back to the master plan</button>
        </div>
        <video id="vid" ref={vid} controls playsInline preload="none" onError={onFilmError} onEnded={closeFilm} />
        <button type="button" className="glass pill" id="filmClose" onClick={closeFilm}>
          <Icon d="M15 6l-6 6 6 6" />
          <span>Close the film</span>
        </button>
      </section>

      <header className="top">
        <p className="brand-name">
          Hiranandhini Convention Centre
          <small>Alibaug</small>
        </p>
        {!playing && (
          <a className="home-link" href={SANDS_URL} aria-label="Back to Home">
            <Icon d="M9 14L4 9l5-5M4 9h10a5 5 0 010 10h-3" />
            <span>Back to Home</span>
          </a>
        )}
      </header>

      {!playing && (
        <nav className="rail" aria-label="Main menu">
          {CATS.map((c) => (
            <button key={c.id} type="button" aria-current={current === c.id ? 'page' : undefined} onClick={() => pickCat(c.id)}>
              <Icon d={c.icon} />
              <span>{c.label}</span>
            </button>
          ))}
          <button type="button" aria-current={view === 'film' ? 'page' : undefined} onClick={() => go('film')}>
            <Icon d="M8 5l11 7-11 7V5z" />
            <span>Walkthrough</span>
          </button>
        </nav>
      )}
    </div>
  )
}
