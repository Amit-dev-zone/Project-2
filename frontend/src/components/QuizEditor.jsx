export function QuizEditor({ questions = [], onChange }) {
  function addQuestion() {
    onChange([
      ...questions,
      {
        localId: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        prompt: '',
        options: ['', ''],
        correctOptionIndex: 0,
      },
    ]);
  }

  function removeQuestion(qIndex) {
    onChange(questions.filter((_, idx) => idx !== qIndex));
  }

  function updateQuestion(qIndex, patch) {
    onChange(questions.map((q, idx) => (idx === qIndex ? { ...q, ...patch } : q)));
  }

  function updateOption(qIndex, optIndex, value) {
    const target = questions[qIndex];
    const nextOptions = target.options.map((opt, idx) => (idx === optIndex ? value : opt));
    updateQuestion(qIndex, { options: nextOptions });
  }

  function addOption(qIndex) {
    const target = questions[qIndex];
    updateQuestion(qIndex, { options: [...target.options, ''] });
  }

  function removeOption(qIndex, optIndex) {
    const target = questions[qIndex];
    if (target.options.length <= 2) return;
    const nextOptions = target.options.filter((_, idx) => idx !== optIndex);
    const nextCorrect =
      target.correctOptionIndex >= nextOptions.length ? 0 : target.correctOptionIndex;
    updateQuestion(qIndex, { options: nextOptions, correctOptionIndex: nextCorrect });
  }

  return (
    <div className="quiz-editor">
      <div className="quiz-editor-header">
        <strong>Quiz Questions ({questions.length})</strong>
        <button type="button" onClick={addQuestion} className="icon-btn">
          + Add Question
        </button>
      </div>

      {questions.map((question, qIndex) => (
        <div key={question.localId || qIndex} className="quiz-question-card">
          <div className="chapter-card-header">
            <span>Question {qIndex + 1}</span>
            <button
              type="button"
              onClick={() => removeQuestion(qIndex)}
              className="danger-btn"
            >
              Remove Question
            </button>
          </div>

          <label>
            Prompt
            <input
              type="text"
              value={question.prompt}
              onChange={(e) => updateQuestion(qIndex, { prompt: e.target.value })}
              placeholder="Enter question prompt..."
              required
            />
          </label>

          <div className="quiz-options-list">
            <span className="field-caption">Options (select the correct answer)</span>
            {question.options.map((opt, optIndex) => (
              <div key={optIndex} className="quiz-option-row">
                <input
                  type="radio"
                  name={`correct-${question.localId || qIndex}`}
                  checked={question.correctOptionIndex === optIndex}
                  onChange={() => updateQuestion(qIndex, { correctOptionIndex: optIndex })}
                  title="Mark as correct option"
                />
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => updateOption(qIndex, optIndex, e.target.value)}
                  placeholder={`Option ${optIndex + 1}`}
                  required
                />
                <button
                  type="button"
                  disabled={question.options.length <= 2}
                  onClick={() => removeOption(qIndex, optIndex)}
                  className="icon-btn"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addOption(qIndex)}
              className="icon-btn align-start"
            >
              + Add Option
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
