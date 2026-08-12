/** Material Symbols icon. Shared by every screen so we don't pull in an icon lib. */
export function Icon({
  name,
  className = '',
  fill = false,
}: {
  name: string;
  className?: string;
  fill?: boolean;
}) {
  return (
    <span className={`material-symbols-outlined ${fill ? 'fill' : ''} ${className}`} aria-hidden>
      {name}
    </span>
  );
}
