import { useReducer, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createInstructorCourse } from '../api/instructorApi.js';
import { LessonEditor } from '../components/LessonEditor.jsx';

function createEmptyLesson(order) {
  return {
    localId: `les-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: '',
    type: 'video',
    order,
    videoUrl: '',
    textContent: '',
    quizQuestions: [],
  };
}

function createEmptyChapter(order) {
  return {
    localId: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: '',
    order,
    lessons: [createEmptyLesson(1)],
  };
}

function reindexChapters(chapters) {
  return chapters.map((chapter, index) => ({
    ...chapter,
    order: index + 1,
    lessons: (chapter.lessons || []).map((lesson, lIdx) => ({
      ...lesson,
      order: lIdx + 1,
    })),
  }));
}

const initialState = {
  title: '',
  description: '',
  isPublished: false,
  chapters: [createEmptyChapter(1)],
};

function builderReducer(state, action) {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };

    case 'ADD_CHAPTER':
      return {
        ...state,
        chapters: reindexChapters([
          ...state.chapters,
          createEmptyChapter(state.chapters.length + 1),
        ]),
      };

    case 'REMOVE_CHAPTER':
      return {
        ...state,
        chapters: reindexChapters(state.chapters.filter((_, idx) => idx !== action.index)),
      };

    case 'UPDATE_CHAPTER_TITLE':
      return {
        ...state,
        chapters: state.chapters.map((chapter, idx) =>
          idx === action.index ? { ...chapter, title: action.title } : chapter
        ),
      };

    case 'MOVE_CHAPTER': {
      const targetIndex = action.index + action.delta;
      if (targetIndex < 0 || targetIndex >= state.chapters.length) {
        return state;
      }
      const next = [...state.chapters];
      const [moved] = next.splice(action.index, 1);
      next.splice(targetIndex, 0, moved);
      return {
        ...state,
        chapters: reindexChapters(next),
      };
    }

    case 'ADD_LESSON':
      return {
        ...state,
        chapters: reindexChapters(
          state.chapters.map((chapter, idx) =>
            idx === action.chapterIndex
              ? {
                  ...chapter,
                  lessons: [
                    ...chapter.lessons,
                    createEmptyLesson(chapter.lessons.length + 1),
                  ],
                }
              : chapter
          )
        ),
      };

    case 'UPDATE_LESSON':
      return {
        ...state,
        chapters: state.chapters.map((chapter, cIdx) =>
          cIdx === action.chapterIndex
            ? {
                ...chapter,
                lessons: chapter.lessons.map((lesson, lIdx) =>
                  lIdx === action.lessonIndex ? { ...lesson, ...action.patch } : lesson
                ),
              }
            : chapter
        ),
      };

    case 'REMOVE_LESSON':
      return {
        ...state,
        chapters: reindexChapters(
          state.chapters.map((chapter, cIdx) =>
            cIdx === action.chapterIndex
              ? {
                  ...chapter,
                  lessons: chapter.lessons.filter((_, lIdx) => lIdx !== action.lessonIndex),
                }
              : chapter
          )
        ),
      };

    case 'MOVE_LESSON': {
      const chapter = state.chapters[action.chapterIndex];
      const targetIndex = action.lessonIndex + action.delta;
      if (!chapter || targetIndex < 0 || targetIndex >= chapter.lessons.length) {
        return state;
      }
      const nextLessons = [...chapter.lessons];
      const [moved] = nextLessons.splice(action.lessonIndex, 1);
      nextLessons.splice(targetIndex, 0, moved);
      return {
        ...state,
        chapters: reindexChapters(
          state.chapters.map((ch, cIdx) =>
            cIdx === action.chapterIndex ? { ...ch, lessons: nextLessons } : ch
          )
        ),
      };
    }

    default:
      return state;
  }
}

function validateCurriculum(state) {
  if (state.title.trim().length < 3) {
    return 'Course title must be at least 3 characters.';
  }
  for (const chapter of state.chapters) {
    if (chapter.title.trim().length < 2) {
      return `Chapter ${chapter.order} title must be at least 2 characters.`;
    }
    for (const lesson of chapter.lessons) {
      if (lesson.title.trim().length < 2) {
        return `Chapter ${chapter.order}, Lesson ${lesson.order} needs a title.`;
      }
      if (lesson.type === 'video' && !lesson.videoUrl?.trim()) {
        return `Chapter ${chapter.order}, Lesson ${lesson.order} requires a valid Video URL.`;
      }
      if (lesson.type === 'text' && !lesson.textContent?.trim()) {
        return `Chapter ${chapter.order}, Lesson ${lesson.order} requires text content.`;
      }
      if (lesson.type === 'quiz') {
        if (!lesson.quizQuestions || lesson.quizQuestions.length === 0) {
          return `Chapter ${chapter.order}, Lesson ${lesson.order} requires at least 1 quiz question.`;
        }
        for (const q of lesson.quizQuestions) {
          if (q.prompt.trim().length < 3) {
            return `Quiz question prompt in "${lesson.title}" must be at least 3 characters.`;
          }
          if (q.options.some((opt) => !opt.trim())) {
            return `All quiz options in "${lesson.title}" must be non-empty.`;
          }
        }
      }
    }
  }
  return null;
}

function serializeLesson(lesson) {
  const base = {
    title: lesson.title.trim(),
    type: lesson.type,
    order: lesson.order,
  };
  if (lesson.type === 'video') {
    base.videoUrl = lesson.videoUrl.trim();
  } else if (lesson.type === 'text') {
    base.textContent = lesson.textContent.trim();
  } else if (lesson.type === 'quiz') {
    base.quizQuestions = lesson.quizQuestions.map((q) => ({
      prompt: q.prompt.trim(),
      options: q.options.map((opt) => opt.trim()),
      correctOptionIndex: q.correctOptionIndex,
    }));
  }
  return base;
}

export function CourseBuilderPage() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(builderReducer, initialState);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const validationError = validateCurriculum(state);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: state.title.trim(),
        description: state.description.trim(),
        isPublished: state.isPublished,
        chapters: state.chapters.map((chapter) => ({
          title: chapter.title.trim(),
          order: chapter.order,
          lessons: chapter.lessons.map(serializeLesson),
        })),
      };
      await createInstructorCourse(payload);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const totalLessons = state.chapters.reduce((sum, ch) => sum + ch.lessons.length, 0);

  return (
    <section className="portal-container">
      <div className="dashboard-top">
        <div>
          <h2>Create New Course</h2>
          <p className="course-meta">
            {state.chapters.length} chapters · {totalLessons} lessons
          </p>
        </div>
        <Link to="/dashboard" className="secondary-btn">
          ← Back to Dashboard
        </Link>
      </div>

      {error && <p className="error-banner">{error}</p>}

      <form onSubmit={handleSubmit} className="builder-form">
        <div className="builder-card">
          <h3>Course Details</h3>
          <label>
            Course Title
            <input
              type="text"
              value={state.title}
              onChange={(e) =>
                dispatch({ type: 'SET_FIELD', field: 'title', value: e.target.value })
              }
              minLength={3}
              required
              placeholder="e.g., MERN Clean Architecture"
            />
          </label>

          <label>
            Description
            <textarea
              rows={3}
              value={state.description}
              onChange={(e) =>
                dispatch({ type: 'SET_FIELD', field: 'description', value: e.target.value })
              }
              placeholder="Summarize what students will learn..."
            />
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={state.isPublished}
              onChange={(e) =>
                dispatch({ type: 'SET_FIELD', field: 'isPublished', value: e.target.checked })
              }
            />
            Publish course immediately
          </label>
        </div>

        <div className="builder-section-header">
          <h3>Chapters ({state.chapters.length})</h3>
          <button
            type="button"
            onClick={() => dispatch({ type: 'ADD_CHAPTER' })}
            className="secondary-btn"
          >
            + Add Chapter
          </button>
        </div>

        {state.chapters.map((chapter, chapterIndex) => (
          <div key={chapter.localId} className="chapter-card">
            <div className="chapter-card-header">
              <strong>Chapter {chapter.order}</strong>
              <div className="chapter-actions">
                <button
                  type="button"
                  disabled={chapterIndex === 0}
                  onClick={() =>
                    dispatch({ type: 'MOVE_CHAPTER', index: chapterIndex, delta: -1 })
                  }
                  className="icon-btn"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={chapterIndex === state.chapters.length - 1}
                  onClick={() =>
                    dispatch({ type: 'MOVE_CHAPTER', index: chapterIndex, delta: 1 })
                  }
                  className="icon-btn"
                >
                  ↓
                </button>
                <button
                  type="button"
                  disabled={state.chapters.length === 1}
                  onClick={() =>
                    dispatch({ type: 'REMOVE_CHAPTER', index: chapterIndex })
                  }
                  className="danger-btn"
                >
                  Remove
                </button>
              </div>
            </div>

            <label>
              Chapter Title
              <input
                type="text"
                value={chapter.title}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_CHAPTER_TITLE',
                    index: chapterIndex,
                    title: e.target.value,
                  })
                }
                minLength={2}
                required
                placeholder={`Chapter ${chapter.order} title`}
              />
            </label>

            <div className="lessons-section">
              <div className="builder-section-header">
                <span className="field-caption">
                  Lessons ({chapter.lessons.length})
                </span>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'ADD_LESSON', chapterIndex })}
                  className="icon-btn"
                >
                  + Add Lesson
                </button>
              </div>

              {chapter.lessons.map((lesson, lessonIndex) => (
                <LessonEditor
                  key={lesson.localId}
                  lesson={lesson}
                  index={lessonIndex}
                  total={chapter.lessons.length}
                  onUpdate={(patch) =>
                    dispatch({ type: 'UPDATE_LESSON', chapterIndex, lessonIndex, patch })
                  }
                  onMove={(delta) =>
                    dispatch({ type: 'MOVE_LESSON', chapterIndex, lessonIndex, delta })
                  }
                  onRemove={() =>
                    dispatch({ type: 'REMOVE_LESSON', chapterIndex, lessonIndex })
                  }
                />
              ))}
            </div>
          </div>
        ))}

        <div className="builder-submit-row">
          <button type="submit" disabled={submitting} className="primary-btn">
            {submitting ? 'Saving Course...' : 'Save Course'}
          </button>
        </div>
      </form>
    </section>
  );
}
