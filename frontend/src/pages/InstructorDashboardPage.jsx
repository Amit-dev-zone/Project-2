import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listInstructorCourses } from '../api/instructorApi.js';
import { useAuth } from '../context/AuthContext.jsx';

export function InstructorDashboardPage() {
  const { user, logout } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    listInstructorCourses()
      .then((data) => setCourses(data.courses || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const publishedCount = courses.filter((c) => c.isPublished).length;
  const draftCount = courses.length - publishedCount;

  return (
    <section className="portal-container">
      <div className="dashboard-top">
        <div>
          <h2>Instructor Portal — {user?.name}</h2>
          <p className="role-badge">Instructor</p>
        </div>
        <div className="header-actions">
          <Link to="/instructor/courses/new" className="primary-btn">
            + Create Course
          </Link>
          <button type="button" onClick={logout} className="secondary-btn">
            Log Out
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Courses</span>
          <strong className="stat-value">{courses.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Published</span>
          <strong className="stat-value">{publishedCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Drafts</span>
          <strong className="stat-value">{draftCount}</strong>
        </div>
      </div>

      {loading && <p className="status-message">Loading your courses...</p>}
      {error && <p className="error-banner">{error}</p>}

      {!loading && !error && courses.length === 0 && (
        <div className="empty-state">
          <p>You have not created any courses yet.</p>
          <Link to="/instructor/courses/new" className="primary-btn">
            Build Your First Course
          </Link>
        </div>
      )}

      {!loading && courses.length > 0 && (
        <div className="course-list">
          {courses.map((course) => (
            <article key={course.id} className="course-row-card">
              <div>
                <div className="course-row-title">
                  <h3>{course.title}</h3>
                  <span className={`status-pill ${course.isPublished ? 'published' : 'draft'}`}>
                    {course.isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>
                <p className="course-desc">{course.description || 'No description provided.'}</p>
                <p className="course-meta">
                  {course.chapters?.length || 0} chapters · {course.totalLessons || 0} lessons
                </p>
              </div>
              <div className="course-row-actions">
                <Link
                  to={`/instructor/courses/${course.id}/analytics`}
                  className="secondary-btn"
                >
                  View Analytics
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
