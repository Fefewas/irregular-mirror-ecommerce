import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "../ui/sheet";
import { Button } from "../ui/button";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { formatCOP } from "../../lib/formatCurrency";
import { motion, AnimatePresence } from "framer-motion";

type CartDrawerProps = {
  open: boolean;
  onClose: () => void;
};

import { cartTotal } from "../../../domain/cart";
import { useServices } from "../../services";

export default function CartDrawer({ open, onClose }: CartDrawerProps) {
  const { cart } = useServices();
  const [items, setItems] = useState(() => cart.items());

  useEffect(() => {
    return cart.subscribe(() => setItems(cart.items()));
  }, [cart]);

  const total = cartTotal(items);

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-md flex flex-col">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">Tu Carrito</SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center">
              <ShoppingBag className="w-7 h-7 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground font-body">
              Tu carrito está vacío
            </p>
            <Button variant="outline" onClick={onClose} asChild>
              <Link to="/catalogo">Explorar catálogo</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              <AnimatePresence>
                {items.map((item) => (
                  <motion.div
                    key={item.product_id}
                    layout
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex gap-4 p-3 rounded-xl bg-secondary/50"
                  >
                    {item.image_url && (
                      <img
                        src={item.image_url}
                        alt={item.product_name}
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-body text-sm font-medium truncate">
                        {item.product_name}
                      </h4>
                      <p className="text-sm font-semibold text-primary mt-1">
                        {formatCOP(item.price)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          aria-label={`Disminuir cantidad de ${item.product_name}`}
                          onClick={() =>
                            cart.setQuantity(
                              item.product_id,
                              item.quantity - 1,
                            )
                          }
                          className="w-7 h-7 rounded-full bg-background border border-border flex items-center justify-center hover:bg-secondary transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-sm font-medium w-6 text-center">
                          {item.quantity}
                        </span>
                        <button
                          aria-label={`Aumentar cantidad de ${item.product_name}`}
                          onClick={() =>
                            cart.setQuantity(
                              item.product_id,
                              item.quantity + 1,
                            )
                          }
                          className="w-7 h-7 rounded-full bg-background border border-border flex items-center justify-center hover:bg-secondary transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          aria-label={`Quitar ${item.product_name} del carrito`}
                          onClick={() => cart.remove(item.product_id)}
                          className="ml-auto p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <div className="border-t border-border pt-4 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground font-body">
                  Subtotal
                </span>
                <span className="text-lg font-semibold font-body">
                  {formatCOP(total)}
                </span>
              </div>
              <p className="text-sm text-muted-foreground font-body">
                El envío se calcula al finalizar la compra.
              </p>
              <Button
                className="w-full h-12 bg-accent text-accent-foreground hover:bg-accent/90 font-body font-semibold"
                onClick={onClose}
                asChild
              >
                <Link to="/checkout">Finalizar Compra</Link>
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
