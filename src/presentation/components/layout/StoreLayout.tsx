import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './NavBar';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import type { StoreOutletContext } from '../../storeContext';

export default function StoreLayout() {
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar onCartOpen={() => setCartOpen(true)} />
      <main className="flex-1">
        <Outlet
          context={
            { openCart: () => setCartOpen(true) } satisfies StoreOutletContext
          }
        />
      </main>
      <Footer />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}