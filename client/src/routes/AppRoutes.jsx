import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout.jsx'
import { ProtectedRoute, PublicOnlyRoute } from '../components/routes/ProtectedRoute.jsx'

const Admin = lazy(() => import('../pages/Admin.jsx'))
const Dashboard = lazy(() => import('../pages/Dashboard.jsx'))
const Home = lazy(() => import('../pages/Home.jsx'))
const Leaderboard = lazy(() => import('../pages/Leaderboard.jsx'))
const Login = lazy(() => import('../pages/Login.jsx'))
const NotFound = lazy(() => import('../pages/NotFound.jsx'))
const ForgotPassword = lazy(() => import('../pages/ForgotPassword.jsx'))
const ResetPassword = lazy(() => import('../pages/ResetPassword.jsx'))
const VerifyEmail = lazy(() => import('../pages/VerifyEmail.jsx'))
const Profile = lazy(() => import('../pages/Profile.jsx'))
const Register = lazy(() => import('../pages/Register.jsx'))
const Tournaments = lazy(() => import('../pages/Tournaments.jsx'))
const About = lazy(() => import('../pages/About.jsx'))
const Rules = lazy(() => import('../pages/Rules.jsx'))
const FAQ = lazy(() => import('../pages/FAQ.jsx'))
const Contact = lazy(() => import('../pages/Contact.jsx'))
const Unauthorized = lazy(() => import('../pages/Unauthorized.jsx'))
const TournamentDetail = lazy(() => import('../pages/TournamentDetail.jsx'))
const MyTournaments = lazy(() => import('../pages/MyTournaments.jsx'))
const PublicPlayerProfile = lazy(() => import('../pages/PublicPlayerProfile.jsx'))

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex min-h-[65vh] max-w-7xl items-center justify-center px-5 text-sm text-[#A1A1AA]"
    >
      Loading ReVoid…
    </div>
  )
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<Home />} />
            <Route path="tournaments" element={<Tournaments />} />
            <Route path="tournaments/:slug" element={<TournamentDetail />} />
            <Route path="players/:username" element={<PublicPlayerProfile />} />
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="about" element={<About />} />
            <Route path="rules" element={<Rules />} />
            <Route path="faq" element={<FAQ />} />
            <Route path="contact" element={<Contact />} />
            <Route path="unauthorized" element={<Unauthorized />} />
            <Route element={<PublicOnlyRoute />}>
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
            </Route>
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password" element={<ResetPassword />} />
            <Route path="verify-email" element={<VerifyEmail />} />
            <Route element={<ProtectedRoute />}>
              <Route path="profile" element={<Profile />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="my-tournaments" element={<MyTournaments />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} />}>
              <Route path="admin" element={<Admin />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
