import { MessageCircle } from "lucide-react";
import { store, whatsAppUrl } from "../../content/store";

type WhatsAppButtonProps = {
  number?: string | null;
  productName?: string | null;
};

/** Sin número configurado no se muestra. Queda por debajo del carrito (z-50). */
export default function WhatsAppButton({
  number = store.whatsapp,
  productName,
}: WhatsAppButtonProps) {
  if (!number) return null;

  return (
    <a
      href={whatsAppUrl(number, productName)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp (abre otra ventana)"
      className="fixed bottom-4 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <MessageCircle className="w-6 h-6" aria-hidden="true" />
    </a>
  );
}
