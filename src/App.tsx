import * as React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from '@/components/layout'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { useAuthStore } from '@/store/authStore'

const LoginPage = React.lazy(() => import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const DashboardPage = React.lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const LeadsPage = React.lazy(() => import('@/pages/LeadsPage').then((m) => ({ default: m.LeadsPage })))
const LeadPage = React.lazy(() => import('@/pages/LeadPage').then((m) => ({ default: m.LeadPage })))
const TasksPage = React.lazy(() => import('@/pages/TasksPage').then((m) => ({ default: m.TasksPage })))
const AnalyticsPage = React.lazy(() => import('@/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })))
const MarketPage = React.lazy(() => import('@/pages/market/MarketPage').then((m) => ({ default: m.MarketPage })))
const SmsPage = React.lazy(() => import('@/pages/market/SmsPage').then((m) => ({ default: m.SmsPage })))
const ProfilePage = React.lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })))
const SettingsPage = React.lazy(() =>
  import('@/pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
)
const UsersSettings = React.lazy(() =>
  import('@/pages/settings/UsersSettings').then((m) => ({ default: m.UsersSettings }))
)
const ProjectsSettings = React.lazy(() =>
  import('@/pages/settings/ProjectsSettings').then((m) => ({ default: m.ProjectsSettings }))
)
const PipelineSettings = React.lazy(() =>
  import('@/pages/settings/PipelineSettings').then((m) => ({ default: m.PipelineSettings }))
)
const LeadSourcesSettings = React.lazy(() =>
  import('@/pages/settings/LeadSourcesSettings').then((m) => ({ default: m.LeadSourcesSettings }))
)
const AppearanceSettings = React.lazy(() =>
  import('@/pages/settings/AppearanceSettings').then((m) => ({ default: m.AppearanceSettings }))
)

function RequireAuth({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <React.Suspense fallback={null}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <MainLayout />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="leads" element={<LeadsPage />} />
            <Route path="leads/:id" element={<LeadPage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="market" element={<MarketPage />} />
            <Route path="market/sms" element={<SmsPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="projects" element={<Navigate to="/settings/projects" replace />} />
            <Route path="settings" element={<SettingsPage />}>
              <Route path="users" element={<UsersSettings />} />
              <Route path="projects" element={<ProjectsSettings />} />
              <Route path="pipeline" element={<PipelineSettings />} />
              <Route path="lead-sources" element={<LeadSourcesSettings />} />
              <Route path="appearance" element={<AppearanceSettings />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </React.Suspense>
    </BrowserRouter>
  )
}
