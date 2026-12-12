import { type TileStatus } from "../App";

interface TileProps {
  letter: string;
  status: TileStatus;
  position: number;
  onClick: () => void;
  isActive: boolean;
  isPop: boolean;
}

const COLOR_NAMES: Partial<Record<TileStatus, string>> = {
  absent: "gray",
  present: "yellow",
  correct: "green",
};

export function Tile({
  letter,
  status,
  position,
  onClick,
  isActive,
  isPop,
}: TileProps) {
  const statusClass = letter ? `tile--${status}` : "tile--empty";
  const activeClass = isActive ? "tile--active" : "";
  const popClass = isPop ? "tile--pop" : "";
  const isClickable = isActive && letter !== "";
  const className = `tile ${statusClass} ${activeClass} ${popClass} ${isClickable ? "tile--clickable" : ""}`;
  const description = `${letter}, letter ${position + 1}, ${COLOR_NAMES[status] ?? "no color"}`;

  if (isClickable) {
    return (
      <button
        type="button"
        className={className}
        onClick={onClick}
        aria-label={`${description}. Activate to change color.`}
      >
        {letter}
      </button>
    );
  }

  if (!letter) {
    return <div className={className} aria-hidden="true" />;
  }

  return (
    <div className={className} role="img" aria-label={description}>
      {letter}
    </div>
  );
}
