import Home from "./pages/Home";
import Catalog from "./pages/Catalog";
import StoreLayout from "./components/layout/StoreLayout";

import { BrowserRouter as Router, Route, Routes } from "react-router-dom";

import ProductDetail from "./pages/ProductDetail";
import About from "./pages/About";
import Checkout from "./pages/Checkout";
import PageNotFound from "./lib/PageNotFound";

// Admin
import Login from "./pages/Login";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminLayout from "./components/admin/AdminLayout";
import AdminRoute from "./components/auth/AdminRoute";

function App() {
  return (
    <Router>
      <Routes>
        {/* PUBLIC ROUTES */}

        <Route element={<StoreLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Catalog />} />
          <Route path="/checkout" element={<Checkout />} />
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
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="productos" element={<AdminProducts />} />
          <Route path="categorias" element={<AdminCategories />} />
          <Route path="pedidos" element={<AdminOrders />} />
        </Route>

        {/* 404 */}

        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </Router>
  );
}

export default App;
