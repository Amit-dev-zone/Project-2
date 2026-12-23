import { useReducer, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createInstructorCourse } from '../api/instructorApi.js';

function createEmptyChapter(order) {
  return {
    localId: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: '',
    order,
    lessons: [],
  };
}

function reindexChapters(chapters) {
  return chapters.map((chapter, index) => ({
    ...chapter,
    order: index + 1,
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

    default:
      return state;
  }
}

export function CourseBuilderPage() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(builderReducer, initialState);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        title: state.title,
        description: state.description,
        isPublished: state.isPublished,
        chapters: state.chapters.map((chapter) => ({
          title: chapter.title,
          order: chapter.order,
          lessons: chapter.lessons,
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

  return (
    <section className="portal-container">
      <div className="dashboard-top">
        <div>
          <h2>Create New Course</h2>
          <p className="course-meta">Structure your curriculum chapters before adding lessons.</p>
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

        {state.chapters.map((chapter, index) => (
          <div key={chapter.localId} className="chapter-card">
            <div className="chapter-card-header">
              <strong>Chapter {chapter.order}</strong>
              <div className="chapter-actions">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => dispatch({ type: 'MOVE_CHAPTER', index, delta: -1 })}
                  className="icon-btn"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={index === state.chapters.length - 1}
                  onClick={() => dispatch({ type: 'MOVE_CHAPTER', index, delta: 1 })}
                  className="icon-btn"
                >
                  ↓
                </button>
                <button
                  type="button"
                  disabled={state.chapters.length === 1}
                  onClick={() => dispatch({ type: 'REMOVE_CHAPTER', index })}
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
                    index,
                    title: e.target.value,
                  })
                }
                minLength={2}
                required
                placeholder={`Chapter ${chapter.order} title`}
              />
            </label>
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
