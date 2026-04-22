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

type UiLanguage = "zh" | "en";
type OutputLanguage = "zh" | "en";

const copy = {
  zh: {
    eyebrow: "AI 面试准备工作台",
    title: "把简历转成 5 个高质量面试问题",
    description:
      "上传简历 PDF，可选填写岗位描述，选择中文或英文输出，然后生成 5 个带参考答案和解析的面试问题。",
    uiLanguageLabel: "网页语言",
    uiChinese: "中文界面",
    uiEnglish: "English UI",
    statQuestionsLabel: "问题数量",
    statAnswerLanguageLabel: "输出语言",
    statFormatLabel: "结果格式",
    statQuestionsValue: "5 题",
    statAnswerLanguageValue: "中文 / English",
    statFormatValue: "问题 + 答案 + 解析",
    inputTitle: "输入区",
    inputDescription: "先选择输出语言，再上传简历，并可选粘贴目标岗位的职位描述。",
    outputLanguageLabel: "题目输出语言",
    outputEnglish: "English",
    outputChinese: "中文",
    resumeLabel: "简历 PDF",
    resumeHint: "支持上传 1 个 PDF 文件，大小不超过 10MB。",
    jdLabel: "职位描述（可选）",
    jdPlaceholder: "如果你有目标岗位 JD，可以粘贴在这里。",
    generating: "生成中...",
    generate: "生成问题",
    outputTitle: "输出区",
    outputDescription: "每道题都包含问题本身、可展开的参考答案，以及简短解析。",
    emptyHint: "生成完成后，这里会展示你的 5 题面试准备卡片。",
    revealAnswer: "显示参考答案",
    hideAnswer: "隐藏参考答案",
    referenceAnswer: "参考答案",
    analysis: "解析",
    hiddenHint: "点击按钮即可展开参考答案和解析。",
    validationError: "请先选择一份简历 PDF。",
    genericError: "生成问题时发生了意外错误。",
    questionPrefix: "第",
    questionSuffix: "题",
  },
  en: {
    eyebrow: "AI Interview Prep Studio",
    title: "Turn a resume into 5 polished interview questions.",
    description:
      "Upload a resume PDF, optionally add a job description, choose Chinese or English output, and generate five interview questions with sample answers and explanations.",
    uiLanguageLabel: "Website Language",
    uiChinese: "中文界面",
    uiEnglish: "English UI",
    statQuestionsLabel: "Questions",
    statAnswerLanguageLabel: "Output Language",
    statFormatLabel: "Output Format",
    statQuestionsValue: "5",
    statAnswerLanguageValue: "CN / EN",
    statFormatValue: "Q + A + Analysis",
    inputTitle: "Input",
    inputDescription:
      "Pick the output language first, then upload the resume and optionally paste the target job description.",
    outputLanguageLabel: "Question Language",
    outputEnglish: "English",
    outputChinese: "中文",
    resumeLabel: "Resume PDF",
    resumeHint: "Upload one PDF file up to 10MB.",
    jdLabel: "Job Description (optional)",
    jdPlaceholder: "Paste the target role description here if you have one.",
    generating: "Generating...",
    generate: "Generate Questions",
    outputTitle: "Output",
    outputDescription:
      "Each result includes the question itself, a hidden reference answer, and a short explanation for interview framing.",
    emptyHint: "Your five-question interview pack will appear here after generation.",
    revealAnswer: "Reveal Reference Answer",
    hideAnswer: "Hide Reference Answer",
    referenceAnswer: "Reference Answer",
    analysis: "Analysis",
    hiddenHint: "Click the button to unlock the sample answer and explanation.",
    validationError: "Please choose a resume PDF first.",
    genericError: "Unexpected error while generating questions.",
    questionPrefix: "Q",
    questionSuffix: "",
  },
} satisfies Record<UiLanguage, Record<string, string>>;

export default function HomePage() {
  const [uiLanguage, setUiLanguage] = useState<UiLanguage>("zh");
  const [outputLanguage, setOutputLanguage] = useState<OutputLanguage>("zh");
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [revealedAnswers, setRevealedAnswers] = useState<number[]>([]);
  const t = copy[uiLanguage];

  const stats = useMemo(
    () => [
      { label: t.statQuestionsLabel, value: t.statQuestionsValue },
      { label: t.statAnswerLanguageLabel, value: t.statAnswerLanguageValue },
      { label: t.statFormatLabel, value: t.statFormatValue },
    ],
    [t],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const resume = formData.get("resume");
    formData.set("language", outputLanguage);

    if (!(resume instanceof File) || resume.size === 0) {
      setError(t.validationError);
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
          : t.genericError,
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
            <div className="choice-row">
              <label className="choice-pill">
                <input
                  checked={uiLanguage === "zh"}
                  onChange={() => setUiLanguage("zh")}
                  type="radio"
                />
                <span>{t.uiChinese}</span>
              </label>

              <label className="choice-pill">
                <input
                  checked={uiLanguage === "en"}
                  onChange={() => setUiLanguage("en")}
                  type="radio"
                />
                <span>{t.uiEnglish}</span>
              </label>
            </div>
            <span className="eyebrow">{t.eyebrow}</span>
            <h1>{t.title}</h1>
            <p>{t.description}</p>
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
            <h2 className="section-title">{t.inputTitle}</h2>
            <p className="section-copy">{t.inputDescription}</p>

            <form className="form" onSubmit={handleSubmit}>
              <div className="field">
                <label>{t.outputLanguageLabel}</label>
                <div className="choice-row">
                  <label className="choice-pill">
                    <input
                      checked={outputLanguage === "en"}
                      name="language"
                      onChange={() => setOutputLanguage("en")}
                      type="radio"
                      value="en"
                    />
                    <span>{t.outputEnglish}</span>
                  </label>

                  <label className="choice-pill">
                    <input
                      checked={outputLanguage === "zh"}
                      name="language"
                      onChange={() => setOutputLanguage("zh")}
                      type="radio"
                      value="zh"
                    />
                    <span>{t.outputChinese}</span>
                  </label>
                </div>
              </div>

              <div className="field">
                <label htmlFor="resume">{t.resumeLabel}</label>
                <input
                  className="input"
                  id="resume"
                  name="resume"
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                />
                <small>{t.resumeHint}</small>
              </div>

              <div className="field">
                <label htmlFor="jobDescription">{t.jdLabel}</label>
                <textarea
                  className="textarea"
                  id="jobDescription"
                  name="jobDescription"
                  placeholder={t.jdPlaceholder}
                />
              </div>

              <button className="button" type="submit" disabled={isLoading}>
                {isLoading ? t.generating : t.generate}
              </button>
            </form>
          </section>

          <section className="card">
            <h2 className="section-title">{t.outputTitle}</h2>
            <p className="section-copy">{t.outputDescription}</p>

            {error ? <p className="error">{error}</p> : null}

            {!error && questions.length === 0 ? (
              <div className="empty-state">
                <div className="empty-orb" />
                <p className="hint">{t.emptyHint}</p>
              </div>
            ) : null}

            {questions.length > 0 ? (
              <div className="result-stack">
                {questions.map((item, index) => {
                  const isOpen = revealedAnswers.includes(index);

                  return (
                    <article className="question-card" key={`${index}-${item.question}`}>
                      <div className="question-card-head">
                        <span className="question-index">
                          {t.questionPrefix}
                          {index + 1}
                          {t.questionSuffix}
                        </span>
                        <button
                          className="ghost-button"
                          type="button"
                          onClick={() =>
                            setRevealedAnswers((current) =>
                              isOpen ? current.filter((value) => value !== index) : [...current, index],
                            )
                          }
                        >
                          {isOpen ? t.hideAnswer : t.revealAnswer}
                        </button>
                      </div>

                      <h3 className="question-title">{item.question}</h3>

                      {isOpen ? (
                        <div className="answer-panel">
                          <div className="answer-block">
                            <span className="panel-label">{t.referenceAnswer}</span>
                            <p>{item.answer}</p>
                          </div>

                          <div className="answer-block answer-block-secondary">
                            <span className="panel-label">{t.analysis}</span>
                            <p>{item.analysis}</p>
                          </div>
                        </div>
                      ) : (
                        <p className="hidden-answer-hint">{t.hiddenHint}</p>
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
