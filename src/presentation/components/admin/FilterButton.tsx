type FilterButtonProps = {
  label: string;
  count?: number;
  pressed: boolean;
  onClick: () => void;
};

/** Filtro de una lista del panel, con cuántos elementos deja. */
export default function FilterButton({
  label,
  count,
  pressed,
  onClick,
}: FilterButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm font-body first-letter:uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
        pressed
          ? "bg-primary text-primary-foreground"
          : "bg-secondary text-foreground/80 hover:bg-secondary/70"
      }`}
    >
      {label}
      {count !== undefined && ` (${count})`}
    </button>
  );
}
