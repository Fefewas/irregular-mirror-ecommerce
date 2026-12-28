import Home from "../presentation/pages/Home";
import Catalog from "../presentation/pages/Catalog";
import StoreLayout from "../presentation/components/layout/StoreLayout";

import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import { Toaster } from "sonner";
import ScrollToTop from "../presentation/components/ScrollToTop";

import ProductDetail from "../presentation/pages/ProductDetail";
import About from "../presentation/pages/About";
import Checkout from "../presentation/pages/Checkout";
import PaymentResult from "../presentation/pages/PaymentResult";
import PageNotFound from "../presentation/pages/PageNotFound";

// Admin
import Login from "../presentation/pages/Login";
import AdminDashboard from "../presentation/pages/admin/AdminDashboard";
import AdminProducts from "../presentation/pages/admin/AdminProducts";
import AdminCategories from "../presentation/pages/admin/AdminCategories";
import AdminOrders from "../presentation/pages/admin/AdminOrders";
import AdminLayout from "../presentation/components/admin/AdminLayout";
import AdminRoute from "../presentation/components/auth/AdminRoute";
import { ServicesContext } from "../presentation/services";
import { services } from "./container";

function App() {
  return (
    <ServicesContext value={services}>
    <Router>
      <ScrollToTop />
      <Toaster richColors position="top-right" />
      <Routes>
        {/* PUBLIC ROUTES */}

        <Route element={<StoreLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Catalog />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/pago/resultado" element={<PaymentResult />} />
          <Route path="/producto/:slug" element={<ProductDetail />} />
          <Route path="/nosotros" element={<About />} />
        </Route>

        {/* ADMIN LOGIN */}

        <Route path="/admin/login" element={<Login />} />

        {/* PROTECTED ADMIN */}

        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="productos" element={<AdminProducts />} />
          <Route path="categorias" element={<AdminCategories />} />
          <Route path="pedidos" element={<AdminOrders />} />
        </Route>

        {/* 404 */}

        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </Router>
    </ServicesContext>
  );
}

export default App;
