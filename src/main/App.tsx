import Home from "../presentation/pages/Home";
import StoreLayout from "../presentation/components/layout/StoreLayout";

import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import { Toaster } from "sonner";
import PageBoundary from "../presentation/components/PageBoundary";
import ScrollToTop from "../presentation/components/ScrollToTop";

import AdminRoute from "../presentation/components/auth/AdminRoute";
import { lazyPage } from "../presentation/lib/lazyPage";
import { ServicesContext } from "../presentation/services";
import { services } from "./container";

// La portada va en la carga inicial; lo demás se descarga al visitarlo, para que
// los clientes no bajen el panel de administración.
const Catalog = lazyPage(() => import("../presentation/pages/Catalog"));
const ProductDetail = lazyPage(() => import("../presentation/pages/ProductDetail"));
const About = lazyPage(() => import("../presentation/pages/About"));
const Checkout = lazyPage(() => import("../presentation/pages/Checkout"));
const PaymentResult = lazyPage(() => import("../presentation/pages/PaymentResult"));
const Policy = lazyPage(() => import("../presentation/pages/Policy"));
const PageNotFound = lazyPage(() => import("../presentation/pages/PageNotFound"));
const Login = lazyPage(() => import("../presentation/pages/Login"));
const AdminDashboard = lazyPage(() => import("../presentation/pages/admin/AdminDashboard"));
const AdminProducts = lazyPage(() => import("../presentation/pages/admin/AdminProducts"));
const AdminOrders = lazyPage(() => import("../presentation/pages/admin/AdminOrders"));
const AdminShipping = lazyPage(() => import("../presentation/pages/admin/AdminShipping"));
const AdminLayout = lazyPage(() => import("../presentation/components/admin/AdminLayout"));

function App() {
  return (
    <ServicesContext value={services}>
    {/* Con transiciones, un enlace a una página sin descargar no daría señal
        alguna hasta terminar; sin ellas aparece «Cargando página…». */}
    <Router useTransitions={false}>
      <ScrollToTop />
      <Toaster richColors position="top-right" />
      <PageBoundary>
        <Routes>
          {/* PUBLIC ROUTES */}

          <Route element={<StoreLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/catalogo" element={<Catalog />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/pago/resultado" element={<PaymentResult />} />
            <Route path="/producto/:slug" element={<ProductDetail />} />
            <Route path="/nosotros" element={<About />} />
            <Route path="/politicas/:slug" element={<Policy />} />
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
            {/* Las categorías se gestionan en Productos; conserva enlaces guardados. */}
            <Route path="categorias" element={<Navigate to="/admin/productos" replace />} />
            <Route path="pedidos" element={<AdminOrders />} />
            <Route path="envios" element={<AdminShipping />} />
          </Route>

          {/* 404 */}

          <Route path="*" element={<PageNotFound />} />
        </Routes>
      </PageBoundary>
    </Router>
    </ServicesContext>
  );
}

export default App;
