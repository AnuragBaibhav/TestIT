export default function Mascot({ mood = "happy", size = 64, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      role="img"
      aria-label={`TestIT AI Mascot (${mood})`}
    >
      <circle cx="43" cy="45" r="26" fill="#111111" />
      <path
        d="M14 40C14 23.4315 25.6406 10 40 10C54.3594 10 66 23.4315 66 40"
        stroke="#3D7BFF"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle
        cx="40"
        cy="42"
        r="26"
        fill="#FFD23F"
        stroke="#111111"
        strokeWidth="3"
      />
      <rect
        x="7"
        y="32"
        width="9"
        height="18"
        rx="4"
        fill="#3D7BFF"
        stroke="#111111"
        strokeWidth="2.5"
      />
      <rect
        x="64"
        y="32"
        width="9"
        height="18"
        rx="4"
        fill="#3D7BFF"
        stroke="#111111"
        strokeWidth="2.5"
      />
      <circle cx="31" cy="39" r="3.2" fill="#111111" />
      <circle cx="49" cy="39" r="3.2" fill="#111111" />
      {mood === "happy" && (
        <path
          d="M31 49C33.5 53.5 46.5 53.5 49 49"
          stroke="#111111"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {mood === "calm" && (
        <line
          x1="33"
          y1="50"
          x2="47"
          y2="50"
          stroke="#111111"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {mood === "oops" && (
        <circle
          cx="40"
          cy="51"
          r="4.5"
          fill="#FF5A4F"
          stroke="#111111"
          strokeWidth="2.5"
        />
      )}
      <path
        d="M68 48C68 56 58 58 49 56"
        stroke="#111111"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle
        cx="48"
        cy="56"
        r="3.5"
        fill="#3D7BFF"
        stroke="#111111"
        strokeWidth="2"
      />
    </svg>
  );
}
