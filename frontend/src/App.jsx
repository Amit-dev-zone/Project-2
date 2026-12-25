import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CourseAnalyticsPage } from './pages/CourseAnalyticsPage.jsx';
import { CourseBuilderPage } from './pages/CourseBuilderPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <main className="app-shell">
          <header className="app-header">
            <h1>Axlero Interactive LMS</h1>
            <p>Structured curriculum delivery &amp; linear progression tracking</p>
          </header>

          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/instructor/courses/new"
              element={
                <ProtectedRoute allowedRoles={['instructor']}>
                  <CourseBuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/instructor/courses/:courseId/analytics"
              element={
                <ProtectedRoute allowedRoles={['instructor']}>
                  <CourseAnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}
