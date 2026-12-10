import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StoreProvider, useStore } from './context/StoreContext';
import StoreSelect from './pages/StoreSelect';
import Categories from './pages/Categories';
import { ThemeProvider } from './context/ThemeContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Transactions from './pages/Transactions';
import Approvals from './pages/Approvals';
import Reorder from './pages/Reorder';
import Analytics from './pages/Analytics';
import Scan from './pages/Scan';
import Audit from './pages/Audit';
import Transfers from './pages/Transfers';
import Reports from './pages/Reports';

function PrivateRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  return isAuthenticated ? children : <Navigate to="/" replace />;
}

function StoreRoute({ children }) {
  const { store } = useStore();
  return store ? children : <Navigate to="/" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Categories />} />
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="/register" element={<Navigate to="/" replace />} />
      <Route path="/login/:type" element={<Login />} />
      <Route path="/register/:type" element={<Register />} />
      <Route path="/stores" element={<PrivateRoute><StoreSelect /></PrivateRoute>} />
      <Route
        path="/app"
        element={
          <PrivateRoute>
            <StoreRoute>
              <Layout />
            </StoreRoute>
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="products" element={<Products />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="transfers" element={<Transfers />} />
        <Route path="reports" element={<Reports />} />
        <Route path="approvals" element={<Approvals />} />
        <Route path="reorder" element={<Reorder />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="scan" element={<Scan />} />
        <Route path="audit" element={<Audit />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <StoreProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </StoreProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
