import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import PageBoundary from '../PageBoundary';
import Navbar from './NavBar';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import WhatsAppButton from './WhatsAppButton';
import type { StoreOutletContext } from '../../storeContext';

export default function StoreLayout() {
  const [cartOpen, setCartOpen] = useState(false);
  const [viewedProduct, setViewedProduct] = useState<string | null>(null);
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar onCartOpen={() => setCartOpen(true)} />
      <main className="flex-1">
        <PageBoundary>
          <Outlet
            context={
              {
                openCart: () => setCartOpen(true),
                setViewedProduct,
              } satisfies StoreOutletContext
            }
          />
        </PageBoundary>
      </main>
      <Footer />
      {/* En el checkout taparía el botón de pago; el pie conserva el enlace. */}
      {pathname !== '/checkout' && (
        <WhatsAppButton productName={viewedProduct} />
      )}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}