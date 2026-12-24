import { QuizEditor } from './QuizEditor.jsx';

export function LessonEditor({
  lesson,
  index,
  total,
  onUpdate,
  onMove,
  onRemove,
}) {
  function handleTypeChange(nextType) {
    const patch = { type: nextType };
    if (nextType === 'quiz' && (!lesson.quizQuestions || lesson.quizQuestions.length === 0)) {
      patch.quizQuestions = [
        {
          localId: `q-${Date.now()}`,
          prompt: '',
          options: ['', ''],
          correctOptionIndex: 0,
        },
      ];
    }
    onUpdate(patch);
  }

  return (
    <div className="lesson-card">
      <div className="chapter-card-header">
        <span>
          Lesson {lesson.order} ({lesson.type})
        </span>
        <div className="chapter-actions">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(-1)}
            className="icon-btn"
          >
            ↑
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(1)}
            className="icon-btn"
          >
            ↓
          </button>
          <button type="button" onClick={onRemove} className="danger-btn">
            Remove
          </button>
        </div>
      </div>

      <div className="lesson-grid">
        <label>
          Lesson Title
          <input
            type="text"
            value={lesson.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            minLength={2}
            required
            placeholder={`Lesson ${lesson.order} title`}
          />
        </label>

        <label>
          Lesson Type
          <select value={lesson.type} onChange={(e) => handleTypeChange(e.target.value)}>
            <option value="video">Video</option>
            <option value="text">Text / Article</option>
            <option value="quiz">Module Quiz</option>
          </select>
        </label>
      </div>

      {lesson.type === 'video' && (
        <label>
          Video URL (or Embed URL)
          <input
            type="url"
            value={lesson.videoUrl || ''}
            onChange={(e) => onUpdate({ videoUrl: e.target.value })}
            placeholder="https://www.youtube.com/embed/..."
            required
          />
        </label>
      )}

      {lesson.type === 'text' && (
        <label>
          Lesson Text Content
          <textarea
            rows={4}
            value={lesson.textContent || ''}
            onChange={(e) => onUpdate({ textContent: e.target.value })}
            placeholder="Write lesson reading material..."
            required
          />
        </label>
      )}

      {lesson.type === 'quiz' && (
        <QuizEditor
          questions={lesson.quizQuestions || []}
          onChange={(quizQuestions) => onUpdate({ quizQuestions })}
        />
      )}
    </div>
  );
}
