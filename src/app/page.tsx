"use client";

import { FormEvent, useMemo, useState } from "react";

type InterviewQuestion = {
  question: string;
  answer: string;
  analysis: string;
};

type ApiResponse = {
  questions?: InterviewQuestion[];
  error?: string;
};

export default function HomePage() {
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [revealedAnswers, setRevealedAnswers] = useState<number[]>([]);

  const stats = useMemo(
    () => [
      { label: "Questions", value: "5" },
      { label: "Answer Language", value: "CN / EN" },
      { label: "Output Format", value: "Q + A + Analysis" },
    ],
    [],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const resume = formData.get("resume");

    if (!(resume instanceof File) || resume.size === 0) {
      setError("Please choose a resume PDF first.");
      setQuestions([]);
      return;
    }

    setIsLoading(true);
    setError("");
    setQuestions([]);
    setRevealedAnswers([]);

    try {
      const response = await fetch("/api/generate-questions", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as ApiResponse;

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate interview questions.");
      }

      setQuestions(data.questions || []);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unexpected error while generating questions.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="page">
      <div className="page-decoration page-decoration-left" />
      <div className="page-decoration page-decoration-right" />
      <div className="container">
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">AI Interview Prep Studio</span>
            <h1>Turn a Resume into 5 polished interview questions.</h1>
            <p>
              Upload a resume PDF, optionally add a job description, choose Chinese or English,
              and generate five interview questions with hidden sample answers and explanations.
            </p>
          </div>

          <div className="hero-stats">
            {stats.map((stat) => (
              <div className="stat-chip" key={stat.label}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="grid">
          <section className="card card-accent">
            <h2 className="section-title">Input</h2>
            <p className="section-copy">
              Pick the output language first, then upload the resume and optionally paste the
              target job description.
            </p>

            <form className="form" onSubmit={handleSubmit}>
              <div className="field">
                <label>Question Language</label>
                <div className="choice-row">
                  <label className="choice-pill">
                    <input defaultChecked name="language" type="radio" value="en" />
                    <span>English</span>
                  </label>

                  <label className="choice-pill">
                    <input name="language" type="radio" value="zh" />
                    <span>中文</span>
                  </label>
                </div>
              </div>

              <div className="field">
                <label htmlFor="resume">Resume PDF</label>
                <input
                  className="input"
                  id="resume"
                  name="resume"
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                />
                <small>Upload one PDF file up to 10MB.</small>
              </div>

              <div className="field">
                <label htmlFor="jobDescription">Job Description (optional)</label>
                <textarea
                  className="textarea"
                  id="jobDescription"
                  name="jobDescription"
                  placeholder="Paste the target role description here if you have one."
                />
              </div>

              <button className="button" type="submit" disabled={isLoading}>
                {isLoading ? "Generating..." : "Generate Questions"}
              </button>
            </form>
          </section>

          <section className="card">
            <h2 className="section-title">Output</h2>
            <p className="section-copy">
              Each result includes the question itself, a hidden reference answer, and a short
              explanation for interview framing.
            </p>

            {error ? <p className="error">{error}</p> : null}

            {!error && questions.length === 0 ? (
              <div className="empty-state">
                <div className="empty-orb" />
                <p className="hint">
                  Your five-question interview pack will appear here after generation.
                </p>
              </div>
            ) : null}

            {questions.length > 0 ? (
              <div className="result-stack">
                {questions.map((item, index) => {
                  const isOpen = revealedAnswers.includes(index);

                  return (
                    <article className="question-card" key={`${index}-${item.question}`}>
                      <div className="question-card-head">
                        <span className="question-index">Q{index + 1}</span>
                        <button
                          className="ghost-button"
                          type="button"
                          onClick={() =>
                            setRevealedAnswers((current) =>
                              isOpen ? current.filter((value) => value !== index) : [...current, index],
                            )
                          }
                        >
                          {isOpen ? "Hide Reference Answer" : "Reveal Reference Answer"}
                        </button>
                      </div>

                      <h3 className="question-title">{item.question}</h3>

                      {isOpen ? (
                        <div className="answer-panel">
                          <div className="answer-block">
                            <span className="panel-label">Reference Answer</span>
                            <p>{item.answer}</p>
                          </div>

                          <div className="answer-block answer-block-secondary">
                            <span className="panel-label">Analysis</span>
                            <p>{item.analysis}</p>
                          </div>
                        </div>
                      ) : (
                        <p className="hidden-answer-hint">
                          Click the button to unlock the sample answer and explanation.
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </main>
  );
}
