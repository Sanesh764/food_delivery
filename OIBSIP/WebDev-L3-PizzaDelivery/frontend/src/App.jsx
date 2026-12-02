import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import DesignPreview from './components/DesignPreview.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx';
import AdminOrderManagementPage from './pages/admin/AdminOrderManagementPage.jsx';
import InventoryManagementPage from './pages/admin/InventoryManagementPage.jsx';
import CartPage from './pages/customer/CartPage.jsx';
import CheckoutPage from './pages/customer/CheckoutPage.jsx';
import CustomPizzaBuilderPage from './pages/customer/CustomPizzaBuilderPage.jsx';
import ForgotPasswordPage from './pages/customer/ForgotPasswordPage.jsx';
import LoginPage from './pages/customer/LoginPage.jsx';
import MyOrdersPage from './pages/customer/MyOrdersPage.jsx';
import OrderTrackingPage from './pages/customer/OrderTrackingPage.jsx';
import PaymentPage from './pages/customer/PaymentPage.jsx';
import RegisterPage from './pages/customer/RegisterPage.jsx';
import ResetPasswordPage from './pages/customer/ResetPasswordPage.jsx';
import VerifyEmailPage from './pages/customer/VerifyEmailPage.jsx';
import HomePage from './pages/HomePage.jsx';
import AdminRoute from './routes/AdminRoute.jsx';
import CustomerRoute from './routes/CustomerRoute.jsx';
import GuestRoute from './routes/GuestRoute.jsx';

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <LoginPage />
                </GuestRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestRoute>
                  <RegisterPage />
                </GuestRoute>
              }
            />
            <Route
              path="/admin/login"
              element={
                <GuestRoute>
                  <AdminLoginPage />
                </GuestRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/inventory"
              element={
                <AdminRoute>
                  <InventoryManagementPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/orders"
              element={
                <AdminRoute>
                  <AdminOrderManagementPage />
                </AdminRoute>
              }
            />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/custom-pizza" element={<CustomPizzaBuilderPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route
              path="/checkout"
              element={
                <CustomerRoute>
                  <CheckoutPage />
                </CustomerRoute>
              }
            />
            <Route
              path="/payment/:orderId"
              element={
                <CustomerRoute>
                  <PaymentPage />
                </CustomerRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <CustomerRoute>
                  <MyOrdersPage />
                </CustomerRoute>
              }
            />
            <Route
              path="/orders/:id"
              element={
                <CustomerRoute>
                  <OrderTrackingPage />
                </CustomerRoute>
              }
            />
            <Route path="/design-preview" element={<DesignPreview />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
