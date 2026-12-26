export function KssLogo({
  className = "size-8",
  onDark = false,
}: {
  className?: string;
  onDark?: boolean;
}) {
  const ring = onDark ? "#B4F105" : "#072F1F";
  const figure = onDark ? "#FFFFFF" : "#072F1F";
  const child = "#C9A227";
  const leaf = "#22C55E";
  const spark = "#B4F105";

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Lingkaran luar */}
      <path
        d="M50 8C26.8 8 8 26.8 8 50C8 73.2 26.8 92 50 92C73.2 92 92 73.2 92 50"
        stroke={ring}
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      {/* Tangkai padi kanan */}
      <path
        d="M84 62C88 49 87 34 79 22"
        stroke={child}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <ellipse cx="83" cy="27" rx="3.2" ry="6" transform="rotate(-25 83 27)" fill={child} />
      <ellipse cx="87" cy="39" rx="3.2" ry="6" transform="rotate(-10 87 39)" fill={child} />
      <ellipse cx="87" cy="51" rx="3.2" ry="6" transform="rotate(10 87 51)" fill={child} />
      {/* Bintang lime (harapan / sejahtera) */}
      <path
        d="M71 10L73.5 16.5L80 19L73.5 21.5L71 28L68.5 21.5L62 19L68.5 16.5L71 10Z"
        fill={spark}
      />
      {/* Daun bawah (sehat & bertumbuh) */}
      <path
        d="M50 84C36 78 24 67 24 51C36 53 46 63 50 84Z"
        fill={leaf}
      />
      <path
        d="M50 84C64 78 76 67 76 51C64 53 54 63 50 84Z"
        fill={leaf}
      />
      {/* Siluet keluarga */}
      <circle cx="35" cy="34" r="7" fill={figure} />
      <circle cx="65" cy="34" r="7" fill={figure} />
      <path
        d="M23 58C23 47 29 43 35 43C41 43 46 47 48 55"
        stroke={figure}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M77 58C77 47 71 43 65 43C59 43 54 47 52 55"
        stroke={figure}
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* Anak di tengah (emas) */}
      <circle cx="50" cy="49" r="5.5" fill={child} />
      <path
        d="M42 66C44 59 56 59 58 66"
        stroke={child}
        strokeWidth="5.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
