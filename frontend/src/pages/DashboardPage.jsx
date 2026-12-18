import { useAuth } from '../context/AuthContext.jsx';

export function DashboardPage() {
  const { user, logout } = useAuth();

  return (
    <section className="dashboard-card">
      <div className="dashboard-top">
        <div>
          <h2>Welcome, {user?.name}</h2>
          <p className="role-badge">Role: {user?.role}</p>
        </div>
        <button type="button" onClick={logout} className="secondary-btn">
          Log Out
        </button>
      </div>
      <p>
        {user?.role === 'instructor'
          ? 'Instructor Portal — Curriculum Builder and Enrollment Analytics will appear here.'
          : 'Student Learning Portal — Course Catalog and Linear Course Player will appear here.'}
      </p>
    </section>
  );
}
