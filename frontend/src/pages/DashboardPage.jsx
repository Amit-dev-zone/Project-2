import { useAuth } from '../context/AuthContext.jsx';
import { InstructorDashboardPage } from './InstructorDashboardPage.jsx';

export function DashboardPage() {
  const { user, logout } = useAuth();

  if (user?.role === 'instructor') {
    return <InstructorDashboardPage />;
  }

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
      <p>Student Learning Portal — Course Catalog and Linear Course Player will appear here.</p>
    </section>
  );
}
