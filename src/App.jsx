import Home from "./pages/Home";
import Catalog from "./pages/Catalog";
import StoreLayout from "./components/layout/StoreLayout";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import ProductDetail from "./pages/ProductDetail";
import About from "./pages/About";

function App() {
  return (
    <Router>
      <Routes>
        <Route element={<StoreLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Catalog />} />
          <Route path="/producto/:slug" element={<ProductDetail />} />
          <Route path="/nosotros" element={<About />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
