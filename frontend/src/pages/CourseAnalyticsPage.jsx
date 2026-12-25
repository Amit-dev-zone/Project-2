import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getInstructorCourseAnalytics } from '../api/instructorApi.js';

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString();
}

export function CourseAnalyticsPage() {
  const { courseId } = useParams();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getInstructorCourseAnalytics(courseId)
      .then((data) => setAnalytics(data.analytics))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [courseId]);

  return (
    <section className="portal-container">
      <div className="dashboard-top">
        <div>
          <h2>{analytics ? `Analytics: ${analytics.courseTitle}` : 'Course Analytics'}</h2>
          <p className="course-meta">Student enrollment and completion breakdown</p>
        </div>
        <Link to="/dashboard" className="secondary-btn">
          ← Back to Dashboard
        </Link>
      </div>

      {loading && <p className="status-message">Loading course analytics...</p>}
      {error && <p className="error-banner">{error}</p>}

      {!loading && analytics && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Total Enrolled</span>
              <strong className="stat-value">{analytics.totalEnrolled}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Completed (100%)</span>
              <strong className="stat-value">{analytics.completedCount}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Average Completion</span>
              <strong className="stat-value">{analytics.averageCompletion}%</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Total Lessons</span>
              <strong className="stat-value">{analytics.totalLessons}</strong>
            </div>
          </div>

          {analytics.students.length === 0 ? (
            <div className="empty-state">
              <p>No students have enrolled in this course yet.</p>
            </div>
          ) : (
            <div className="table-card">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Email</th>
                    <th>Progress</th>
                    <th>Lessons</th>
                    <th>Enrolled</th>
                    <th>Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.students.map((student) => (
                    <tr key={student.studentId}>
                      <td>{student.name}</td>
                      <td>{student.email || '—'}</td>
                      <td>
                        <div className="progress-cell">
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${student.progressPercentage}%` }}
                            />
                          </div>
                          <span>{student.progressPercentage}%</span>
                        </div>
                      </td>
                      <td>
                        {student.completedLessonsCount} / {student.totalLessons}
                      </td>
                      <td>{formatDate(student.enrolledAt)}</td>
                      <td>{formatDate(student.completedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
