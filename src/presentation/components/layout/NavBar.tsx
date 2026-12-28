import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { cartCount } from "../../../domain/cart";
import { useServices } from "../../services";

export default function Navbar({ onCartOpen }: { onCartOpen: () => void }) {
  const { cart } = useServices();
  const [count, setCount] = useState(() => cartCount(cart.items()));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    return cart.subscribe(() => setCount(cartCount(cart.items())));
  }, [cart]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? 'bg-background/80 backdrop-blur-xl shadow-sm border-b border-border/50'
          : 'bg-transparent'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          <Link to="/" className="flex items-center gap-2 group">
            <span className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-primary transition-colors">
              Irregular Mirror
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-sm font-body font-medium text-foreground/70 hover:text-primary transition-colors">
              Inicio
            </Link>
            <Link to="/catalogo" className="text-sm font-body font-medium text-foreground/70 hover:text-primary transition-colors">
              Catálogo
            </Link>
            <Link to="/nosotros" className="text-sm font-body font-medium text-foreground/70 hover:text-primary transition-colors">
              Nosotros
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onCartOpen}
              aria-label={count > 0 ? `Abrir carrito (${count})` : 'Abrir carrito'}
              className="relative p-2 rounded-full hover:bg-secondary transition-colors"
            >
              <ShoppingBag className="w-5 h-5 text-foreground/70" />
              {count > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-accent text-accent-foreground text-[10px] font-bold rounded-full flex items-center justify-center"
                >
                  {count}
                </motion.span>
              )}
            </button>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileOpen}
              className="md:hidden p-2 rounded-full hover:bg-secondary transition-colors"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-background/95 backdrop-blur-xl border-b border-border/50 overflow-hidden"
          >
            <div className="px-6 py-4 space-y-3">
              <Link to="/" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-foreground/70 hover:text-primary transition-colors">
                Inicio
              </Link>
              <Link to="/catalogo" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-foreground/70 hover:text-primary transition-colors">
                Catálogo
              </Link>
              <Link to="/nosotros" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-foreground/70 hover:text-primary transition-colors">
                Nosotros
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}