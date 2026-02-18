"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { fr, en, Translations } from "@/i18n";

type Answers = Record<string, string | string[]>;
type Lang = "fr" | "en";

export default function Survey() {
  const [lang, setLang] = useState<Lang>("fr");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [inputVal, setInputVal] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [animClass, setAnimClass] = useState("slide-up");
  const [visible, setVisible] = useState(true);

  const t: Translations = lang === "fr" ? fr : en;
  const questions = t.questions;
  const q = questions[current];
  const progress = (current / questions.length) * 100;

  const switchLang = () => {
    setLang((l) => (l === "fr" ? "en" : "fr"));
    setAnswers({});
    setCurrent(0);
    setInputVal("");
    setSubmitted(false);
    setError("");
  };

  const transition = (direction: "up" | "down", cb: () => void) => {
    setVisible(false);
    setAnimClass(direction === "up" ? "slide-up" : "slide-down");
    setTimeout(() => {
      cb();
      setVisible(true);
    }, 260);
  };

  const goNext = useCallback(() => {
    if (submitting) return;
    if (current < questions.length - 1) {
      transition("up", () => setCurrent((c) => c + 1));
      setInputVal("");
    } else {
      handleSubmit();
    }
  }, [current, questions.length, submitting, answers, inputVal, lang]);

  const goPrev = () => {
    if (current === 0) return;
    transition("down", () => setCurrent((c) => c - 1));
  };

  const selectOption = (opt: string) => {
    if (q.type === "multi") {
      const prev = (answers[q.id] as string[]) || [];
      const updated = prev.includes(opt)
        ? prev.filter((o) => o !== opt)
        : [...prev, opt];
      setAnswers({ ...answers, [q.id]: updated });
    } else {
      const newAnswers = { ...answers, [q.id]: opt };
      setAnswers(newAnswers);
      setTimeout(() => {
        if (current < questions.length - 1) {
          transition("up", () => setCurrent((c) => c + 1));
        } else {
          handleSubmitWithAnswers(newAnswers);
        }
      }, 340);
    }
  };

  const canProceed =
    q?.type === "input"
      ? inputVal.trim().length > 2 && inputVal.includes("@")
      : q?.type === "multi"
      ? ((answers[q.id] as string[]) || []).length > 0
      : !!answers[q.id];

  const handleSubmit = async () => {
    const finalAnswers = { ...answers, email: inputVal };
    await handleSubmitWithAnswers(finalAnswers);
  };

  const handleSubmitWithAnswers = async (finalAnswers: Answers) => {
    setSubmitting(true);
    setError("");
    try {
      const payload = {
        lang,
        role: (finalAnswers.role as string) || "",
        sectors: (finalAnswers.sectors as string[]) || [],
        ticket: (finalAnswers.ticket as string) || "",
        pain: (finalAnswers.pain as string) || "",
        web3: (finalAnswers.web3 as string) || "",
        call: (finalAnswers.call as string) || "",
        email: (finalAnswers.email as string) || inputVal,
      };

      const { error: sbError } = await supabase
        .from("survey_responses")
        .insert([payload]);

      if (sbError) throw sbError;
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      setError(t.thanks.error);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && canProceed) goNext();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [canProceed, goNext]);

  /* ─── THANK YOU SCREEN ─── */
  if (submitted) {
    return (
      <div className="survey-root">
        <LangButton label={t.langSwitch} onClick={switchLang} />
        <div className="thanks-container slide-up">
          <div className="check-circle">✓</div>
          <h1 className="thanks-title">{t.thanks.title}</h1>
          <p className="thanks-text">{t.thanks.text}</p>
          <div className="thanks-box">
            <span className="thanks-label">{t.thanks.label}</span>
          </div>
        </div>
        <style jsx>{surveyStyles}</style>
      </div>
    );
  }

  /* ─── MAIN FORM ─── */
  return (
    <div className="survey-root">
      {/* Progress bar */}
      <div className="progress-bg">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      {/* Lang switch */}
      <LangButton label={t.langSwitch} onClick={switchLang} />

      {/* Card */}
      <div
        className={`survey-card ${visible ? animClass : "hidden-card"}`}
        key={current}
      >
        <span className="q-label">{q.label} →</span>
        <h2 className="q-text">{q.question}</h2>
        {"hint" in q && q.hint && <p className="q-hint">{q.hint}</p>}

        {/* Single / Multi options */}
        {(q.type === "single" || q.type === "multi") && (
          <div className="options-grid">
            {q.options!.map((opt, i) => {
              const isSelected =
                q.type === "multi"
                  ? ((answers[q.id] as string[]) || []).includes(opt)
                  : answers[q.id] === opt;
              return (
                <button
                  key={opt}
                  onClick={() => selectOption(opt)}
                  className={`opt-btn${isSelected ? " opt-selected" : ""}`}
                >
                  <span className="opt-key">{String.fromCharCode(65 + i)}</span>
                  <span className="opt-text">{opt}</span>
                  {isSelected && <span className="opt-check">✓</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* Email input */}
        {q.type === "input" && (
          <div className="input-wrapper">
            <input
              autoFocus
              type="email"
              value={inputVal}
              onChange={(e) => {
                setInputVal(e.target.value);
                setAnswers({ ...answers, [q.id]: e.target.value });
              }}
              placeholder={"placeholder" in q ? q.placeholder : ""}
              className="text-input"
            />
            <div className="input-line" />
          </div>
        )}

        {/* Error */}
        {error && <p className="error-msg">{error}</p>}

        {/* Nav */}
        <div className="nav-row">
          {current > 0 && (
            <button onClick={goPrev} className="back-btn">
              ↑ {t.nav_prev}
            </button>
          )}
          {(q.type === "multi" || q.type === "input") && (
            <button
              onClick={goNext}
              disabled={!canProceed || submitting}
              className={`next-btn${canProceed && !submitting ? " next-active" : ""}`}
            >
              {submitting
                ? t.submitting
                : current === questions.length - 1
                ? `${t.nav_submit} →`
                : `${t.nav_next} →`}
            </button>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="survey-footer">
        <span className="footer-count">{t.counter(current + 1, questions.length)}</span>
        <span className="footer-hint">{t.enter_hint}</span>
      </div>

      <style jsx>{surveyStyles}</style>
    </div>
  );
}

function LangButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="lang-btn">
      {label}
      <style jsx>{`
        .lang-btn {
          position: fixed;
          top: 20px;
          right: 24px;
          background: transparent;
          border: 1px solid #333;
          color: #888;
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.12em;
          padding: 7px 14px;
          border-radius: 4px;
          cursor: pointer;
          transition: border-color 0.2s, color 0.2s;
          z-index: 200;
        }
        .lang-btn:hover {
          border-color: #C8F135;
          color: #C8F135;
        }
      `}</style>
    </button>
  );
}

const surveyStyles = `
  .survey-root {
    min-height: 100vh;
    background: #0A0A0A;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 20px;
    position: relative;
  }

  .progress-bg {
    position: fixed;
    top: 0; left: 0; right: 0;
    height: 2px;
    background: #1a1a1a;
    z-index: 100;
  }
  .progress-fill {
    height: 100%;
    background: #C8F135;
    transition: width 0.5s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .survey-card {
    width: 100%;
    max-width: 640px;
    padding: 0 0 40px 0;
    transition: opacity 0.26s ease, transform 0.26s ease;
  }
  .hidden-card { opacity: 0; pointer-events: none; }

  .q-label {
    font-family: 'DM Mono', monospace;
    font-size: 12px;
    color: #C8F135;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    display: block;
    margin-bottom: 18px;
    font-weight: 500;
  }
  .q-text {
    font-size: clamp(22px, 4vw, 32px);
    color: #F0EDE6;
    font-family: 'DM Serif Display', Georgia, serif;
    font-weight: 400;
    line-height: 1.3;
    margin: 0 0 8px 0;
    letter-spacing: -0.01em;
  }
  .q-hint {
    font-size: 12px;
    color: #555;
    margin: 0 0 28px 0;
    font-family: 'DM Mono', monospace;
    letter-spacing: 0.05em;
  }

  .options-grid {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 28px;
  }

  .opt-btn {
    display: flex;
    align-items: center;
    gap: 14px;
    background: transparent;
    border: 1px solid #222;
    border-radius: 6px;
    padding: 14px 18px;
    color: #999;
    cursor: pointer;
    text-align: left;
    transition: all 0.18s ease;
    font-family: 'DM Mono', monospace;
    font-size: 13px;
    letter-spacing: 0.02em;
    width: 100%;
  }
  .opt-btn:hover {
    border-color: #444;
    color: #ccc;
  }
  .opt-selected {
    border: 1px solid #C8F135 !important;
    background: rgba(200, 241, 53, 0.06) !important;
    color: #F0EDE6 !important;
  }
  .opt-key {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border: 1px solid #333;
    border-radius: 4px;
    font-size: 11px;
    color: #C8F135;
    flex-shrink: 0;
    font-weight: 600;
  }
  .opt-text { flex: 1; line-height: 1.4; }
  .opt-check { color: #C8F135; font-size: 12px; font-weight: 700; }

  .input-wrapper { margin-top: 32px; position: relative; }
  .text-input {
    width: 100%;
    background: transparent;
    border: none;
    border-bottom: 1px solid #333;
    color: #F0EDE6;
    font-size: 20px;
    font-family: 'DM Mono', monospace;
    padding: 12px 0;
    outline: none;
    letter-spacing: 0.02em;
  }
  .text-input::placeholder { color: #444; }
  .input-line {
    height: 1px;
    background: #C8F135;
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.3s ease;
  }

  .nav-row {
    display: flex;
    gap: 12px;
    margin-top: 32px;
    align-items: center;
  }
  .back-btn {
    background: transparent;
    border: 1px solid #222;
    color: #555;
    padding: 10px 18px;
    border-radius: 6px;
    cursor: pointer;
    font-family: 'DM Mono', monospace;
    font-size: 12px;
    letter-spacing: 0.08em;
    transition: border-color 0.2s;
  }
  .back-btn:hover { border-color: #444; color: #888; }
  .next-btn {
    background: #1a1a1a;
    border: 1px solid #333;
    color: #555;
    padding: 12px 24px;
    border-radius: 6px;
    cursor: not-allowed;
    font-family: 'DM Mono', monospace;
    font-size: 13px;
    letter-spacing: 0.08em;
    transition: all 0.2s ease;
  }
  .next-active {
    background: #C8F135;
    border: 1px solid #C8F135;
    color: #0A0A0A;
    cursor: pointer;
    font-weight: 700;
  }
  .next-active:hover { background: #d4f54a; }

  .error-msg {
    margin-top: 16px;
    font-size: 12px;
    color: #ff6b6b;
    font-family: 'DM Mono', monospace;
    letter-spacing: 0.05em;
  }

  .survey-footer {
    position: fixed;
    bottom: 24px;
    display: flex;
    gap: 20px;
    align-items: center;
  }
  .footer-count {
    font-family: 'DM Mono', monospace;
    font-size: 11px;
    color: #555;
    letter-spacing: 0.1em;
  }
  .footer-hint {
    font-family: 'DM Mono', monospace;
    font-size: 11px;
    color: #333;
    letter-spacing: 0.08em;
  }

  /* Thanks */
  .thanks-container {
    text-align: center;
    max-width: 520px;
    padding: 40px 20px;
  }
  .check-circle {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: rgba(200, 241, 53, 0.1);
    border: 1px solid #C8F135;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    color: #C8F135;
    margin: 0 auto 32px;
  }
  .thanks-title {
    font-size: 32px;
    color: #F0EDE6;
    font-family: 'DM Serif Display', Georgia, serif;
    font-weight: 400;
    margin: 0 0 16px;
    letter-spacing: -0.01em;
  }
  .thanks-text {
    font-size: 14px;
    color: #888;
    font-family: 'DM Mono', monospace;
    line-height: 1.7;
    margin: 0 0 32px;
    letter-spacing: 0.02em;
  }
  .thanks-box {
    border: 1px solid #222;
    border-radius: 8px;
    padding: 16px 24px;
  }
  .thanks-label {
    font-size: 12px;
    color: #C8F135;
    font-family: 'DM Mono', monospace;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  @media (max-width: 480px) {
    .survey-footer { flex-direction: column; gap: 6px; bottom: 16px; }
    .footer-hint { display: none; }
  }
`;
