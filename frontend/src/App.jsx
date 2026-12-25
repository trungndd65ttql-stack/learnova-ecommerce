import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import SupportChatWidget from './components/SupportChatWidget';
import HomePage from './pages/HomePage';
import CoursesPage from './pages/CoursesPage';
import CourseDetailPage from './pages/CourseDetailPage';
import { ForgotPasswordPage, LoginPage, ProfilePage, RegisterPage } from './pages/AuthPages';
import { CartPage, OrdersPage } from './pages/CartCheckoutPage';
import { VnPayReturnPage, VnPaySimulatorPage } from './pages/VnPayPages';
import { ForumPage, QaPage } from './pages/ForumQaPages';
import { CoursePlayerPage, MyCoursesPage } from './pages/LearningPages';
import InstructorDashboardPage from './pages/InstructorDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="flex min-h-screen flex-col bg-slate-50">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/courses" element={<CoursesPage />} />
              <Route path="/courses/:slug" element={<CourseDetailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/vnpay-simulator" element={<VnPaySimulatorPage />} />
              <Route path="/payment/vnpay-return" element={<VnPayReturnPage />} />
              <Route path="/forum" element={<ForumPage />} />
              <Route path="/qa" element={<QaPage />} />
              <Route path="/my-courses" element={<MyCoursesPage />} />
              <Route path="/learn/:courseId" element={<CoursePlayerPage />} />
              <Route path="/instructor" element={<InstructorDashboardPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
            </Routes>
          </main>
          <Footer />
          <SupportChatWidget />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
