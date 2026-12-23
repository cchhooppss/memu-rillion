import React, { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { gift, questions, type Answer, type Tier } from './content';
import { freshGame, loadGame, makeResult, matchAnswer, nextDeadline, restartGame, suggestAnswer, SAVE_KEY } from './game';
import { Ocean } from './Ocean';
import './styles.css';

function Creature({ tier = 'krillion', hat = false, className = '' }: { tier?: Tier; hat?: boolean; className?: string }) {
  return <span className={`creature ${className}`}>
    <img src={`${import.meta.env.BASE_URL}assets/${tier}.png`} alt="" />
    {hat && <span className="santa-hat" />}
  </span>;
}

function Decorations() {
  return <div className="decorations" aria-hidden="true">
    <div className="lights">{Array.from({ length: 23 }, (_, i) =>
      <i key={i} style={{ '--i': i, '--bulb': ['#ff646e', '#ffd166', '#67e8ad', '#8cdfff'][i % 4] } as CSSProperties} />)}</div>
    <div className="snow">{Array.from({ length: 32 }, (_, i) =>
      <i key={i} style={{ left: `${(i * 37.7) % 100}%`, '--duration': `${9 + i % 9}s`, '--delay': `${-i * 1.7}s`, '--size': `${2 + i % 4}px` } as CSSProperties} />)}</div>
    <div className="ornament ornament-left"><span /></div>
    <div className="ornament ornament-right"><span /></div>
    <span className="corner-sprig left">✦</span><span className="corner-sprig right">✦</span>
  </div>;
}

function App() {
  const [game, setGame] = useState(loadGame);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [suggestion, setSuggestion] = useState<Answer | null>(null);
  const [now, setNow] = useState(Date.now());
  const [help, setHelp] = useState(false);
  const [blub, setBlub] = useState(false);
  const [diveProgress, setDiveProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const depth = game.results.length * gift.metresPerQuestion;
  const isDiving = game.phase === 'diving';
  const index = game.phase === 'feedback' || isDiving ? game.results.length - 1 : game.results.length;
  const question = questions[index];
  const result = game.results.at(-1);
  const visibleDepth = isDiving ? Math.round(depth - gift.metresPerQuestion * (1 - diveProgress)) : depth;
  const remaining = Math.max(0, Math.ceil(((game.deadline ?? now) - now) / 1000));
  const isIntro = game.phase === 'intro';

  useEffect(() => {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(game)); } catch { /* Play remains available without storage. */ }
  }, [game]);

  useEffect(() => {
    if (game.phase !== 'answering') return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      setGame(current => current.phase === 'answering' && current.deadline !== null && time >= current.deadline
        ? restartGame(current)
        : current);
    };
    tick();
    const timer = window.setInterval(tick, 100);
    return () => window.clearInterval(timer);
  }, [game.phase, game.deadline]);

  useEffect(() => {
    if (game.phase !== 'diving') return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const land = () => {
      cancelAnimationFrame(frame);
      setGame(current => current.phase === 'diving' ? { ...current, phase: 'feedback' } : current);
    };
    if (motion.matches) { land(); return; }
    const started = performance.now();
    const animate = (time: number) => {
      const progress = Math.min((time - started) / 1900, 1);
      // Accelerate into the dive, then ease to a stop at the earned depth.
      setDiveProgress(progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2);
      if (progress < 1) frame = requestAnimationFrame(animate);
      else land();
    };
    frame = requestAnimationFrame(animate);
    const onMotionChange = () => { if (motion.matches) land(); };
    motion.addEventListener('change', onMotionChange);
    return () => { cancelAnimationFrame(frame); motion.removeEventListener('change', onMotionChange); };
  }, [game.phase]);

  useEffect(() => {
    setInput('');
    setError('');
    setSuggestion(null);
    if (game.phase === 'answering') inputRef.current?.focus();
    else if (game.phase !== 'intro') headingRef.current?.focus();
  }, [game.phase, index, game.attempt]);

  useEffect(() => {
    if (!blub) return;
    const timer = window.setTimeout(() => setBlub(false), 1800);
    return () => window.clearTimeout(timer);
  }, [blub]);

  function begin() {
    setNow(Date.now());
    setGame({ ...freshGame(), phase: 'answering', deadline: nextDeadline() });
  }

  function finish(raw: string) {
    setDiveProgress(0);
    setGame(current => {
      if (current.phase !== 'answering') return current;
      if (Date.now() >= (current.deadline ?? 0)) return restartGame(current);
      const accepted = makeResult(current.results.length, raw);
      if (!accepted) return current;
      return {
        ...current,
        phase: 'diving',
        results: [...current.results, accepted],
        deadline: null,
      };
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setSuggestion(null);
    if (Date.now() >= (game.deadline ?? 0)) { finish(input); return; }
    if (!input.trim()) { setError('Type your answer to keep diving.'); return; }
    if (!matchAnswer(index, input)) {
      const correction = suggestAnswer(index, input);
      setSuggestion(correction);
      setError(correction ? `Did you mean “${correction.text}”?` : 'Not quite—try again before the time runs out.');
      inputRef.current?.focus();
      return;
    }
    finish(input.trim());
  }

  function next() {
    setNow(Date.now());
    setGame(current => current.phase !== 'feedback' ? current : {
      ...current,
      phase: current.results.length === questions.length ? 'complete' : 'answering',
      deadline: current.results.length === questions.length ? null : nextDeadline(),
    });
  }

  const showHelp = () => { setHelp(true); dialogRef.current?.showModal(); };
  const closeHelp = () => { setHelp(false); dialogRef.current?.close(); };

  return <div className={`app phase-${game.phase}`}>
    <Ocean depth={visibleDepth} maxDepth={questions.length * gift.metresPerQuestion} intro={isIntro} />
    <Decorations />
    <div className="scanlines" aria-hidden="true" />
    <header className="topbar">
      <button className="icon-button" onClick={showHelp} aria-label="How to play">?</button>
      <button className="icon-button home-button" onClick={() => setGame(freshGame())} aria-label="Return to surface">⌂</button>
    </header>

    {!isIntro && <div className="hud">
      <div><span className="small-label">DEPTH</span><strong data-testid="depth">{visibleDepth.toLocaleString()}<small>m</small></strong></div>
      <div className="progress"><div className="dots">{questions.map((q, i) =>
        <span key={q.id} className={i < game.results.length ? 'filled' : i === index ? 'active' : ''} />)}</div>
        <span className="small-label">{game.phase === 'complete' ? 'DIVE COMPLETE' : `PROMPT ${index + 1} / ${questions.length}`}</span>
      </div>
      <div className="score"><span className="small-label">SOLVED</span><strong data-testid="solved">{game.results.length}<small>/{questions.length}</small></strong></div>
    </div>}

    <main>
      {isIntro && <section className="intro">
        <div className="surface-copy">
          <h1 className="title" aria-label="Memu-rillion">{'Memu-rillion'.split('').map((letter, i) =>
            <span key={i} aria-hidden="true" style={{ animationDelay: `${i * 0.18}s` }}>{letter}</span>)}</h1>
          <p className="tagline">{gift.title}</p>
          <div className="hero-creature"><Creature hat /><span className="little-star star-one">✧</span><span className="little-star star-two">✦</span></div>
        </div>
        <div className="launch-panel">
          <button className="text-button" onClick={showHelp}>how to play <span>↗</span></button>
          <button className="primary begin-button" onClick={begin}>▼ BEGIN DESCENT ▼</button>
        </div>
      </section>}

      {game.phase === 'answering' && question && <section className="play-area" key={`${question.id}-${game.attempt}`}>
        <div className="answer-depth-scale" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => <span key={i}>{(depth + i * 100).toLocaleString()}m</span>)}
        </div>
        <div className="question-card">
          <p className="eyebrow">PROMPT {index + 1} OF {questions.length}</p>
          <h1>{question.prompt}</h1>
          <p className="card-footer">▼ EVERY ANSWER BRINGS YOU CLOSER ▼</p>
        </div>
        <form className="answer-dock" onSubmit={submit}>
          <p className="input-feedback" id="answer-feedback" role="status">{error || (index === 0 && game.attempt > 1 ? 'Time ran out. Back at the surface—try again!' : '')}</p>
          {suggestion && <button className="spelling-suggestion" type="button" onClick={() => finish(suggestion.text)}>Use correction &amp; dive ↓</button>}
          <div className="input-row">
            <div className={`sonar ${remaining <= 5 ? 'urgent' : ''}`} role="timer" aria-label={`${remaining} seconds remaining`}>
              <span className="sonar-sweep" /><strong>{remaining}</strong>
            </div>
            <label className="answer-field"><span className="sr-only">Your answer</span>
              <input ref={inputRef} value={input} onChange={e => { setInput(e.target.value); setError(''); setSuggestion(null); }} placeholder="type your answer…" maxLength={150} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-describedby="answer-feedback" />
              <span className={`answer-time-bar ${remaining <= 5 ? 'urgent' : ''}`} aria-hidden="true" style={{ transform: `scaleX(${remaining / gift.secondsPerQuestion})` }} />
            </label>
            <button className="submit-button" type="submit" aria-label="Submit answer">DIVE</button>
          </div>
          <div className="dock-meta"><span>ENTER TO DIVE</span></div>
        </form>
      </section>}

      {isDiving && <section className="dive-sequence" aria-label="Diving" role="status">
        <span className="sr-only">Descending to your new depth.</span>
        <div className="dive-current" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => <i key={i} style={{
            left: `${(i * 31.7) % 100}%`,
            '--size': `${4 + i % 5 * 2}px`,
            '--duration': `${0.6 + i % 5 * 0.13}s`,
            '--delay': `${-i * 0.11}s`,
          } as CSSProperties} />)}
        </div>
        <div className="dive-ruler" aria-hidden="true" style={{ transform: `translateY(-${diveProgress * 320}px)` }}>
          {Array.from({ length: 18 }, (_, i) => <span key={i} />)}
        </div>
        <div className="diving-krill" aria-hidden="true"><Creature hat /></div>
        <p className="dive-caption" aria-hidden="true">▼ DESCENDING ▼</p>
      </section>}

      {game.phase === 'feedback' && result && <section className="feedback-area">
        <div className="reveal mystery-reveal" style={{ '--tier': '#ffd166' } as CSSProperties}>
          <p className="eyebrow">CORRECT · CLUE {index + 1} OF {questions.length}</p>
          <Creature hat className="reveal-creature" />
          <h1 ref={headingRef} tabIndex={-1}>{question.clue.title}</h1>
          <p className="answer-reveal">{result.answer.text}</p>
          <p className="mystery-clue">{question.clue.text}</p>
          <div className="points"><i>↓</i>+{gift.metresPerQuestion.toLocaleString()}<span>METRES</span></div>
          <button className="primary" onClick={next}>{game.results.length === questions.length ? 'FIND THE SURPRISE ✦' : '▼ KEEP DESCENDING ▼'}</button>
        </div>
      </section>}

      {game.phase === 'complete' && <section className="results-area surprise-area">
        <div className="oyster-present">
          <img className="christmas-oyster" src={`${import.meta.env.BASE_URL}assets/christmas-oyster.svg`} width="360" height="300" alt="A happy little oyster wearing a Santa hat" />
        </div>
        <div className="oyster-message">
          <h1 ref={headingRef} tabIndex={-1}>{gift.revealTitle}</h1>
          <p>{gift.message}</p>
          <p className="christmas-wish">{gift.signoff}</p>
        </div>
        <div className="result-actions"><button className="primary" onClick={begin}>↻ DIVE AGAIN</button></div>
      </section>}
    </main>

    {!isIntro && !isDiving && <button className="buddy" onClick={() => setBlub(true)} aria-label="Say hello to the Christmas krill"><Creature hat />{blub && <span className="blub">merry blub!</span>}</button>}
    <dialog ref={dialogRef} className="help-dialog" onCancel={() => setHelp(false)} onClick={e => { if (e.target === e.currentTarget) closeHelp(); }} aria-labelledby="help-title">
      <button className="dialog-close icon-button" onClick={closeHelp} aria-label="Close instructions">×</button>
      <p className="eyebrow">A LITTLE FIELD GUIDE</p><h2 id="help-title">How to dive</h2>
      <ul className="instructions">
        <li>{questions.length} trivia questions. {gift.secondsPerQuestion} seconds to answer each one.</li>
        <li>Each correct answer takes you {gift.metresPerQuestion.toLocaleString()} metres deeper and reveals a clue.</li>
        <li>Reach the bottom to find your surprise.</li>
        <li>Capitalisation doesn’t matter. Close spellings get a suggestion you can confirm.</li>
        <li>Wrong answers let you try again while the timer runs. Time out and the whole dive starts again.</li>
        <li>Take your time reading each clue. The next timer starts when you continue.</li>
        <li>Replay the same set as often as you like.</li>
      </ul>
      <button className="primary" onClick={closeHelp}>{help ? 'GOT IT ↓' : 'CLOSE'}</button>
      <p className="credit">Original game and ocean artwork: <a href="https://krillion.io/" target="_blank" rel="noreferrer">Krillion</a>. Unofficial personal gift.</p>
    </dialog>
  </div>;
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
