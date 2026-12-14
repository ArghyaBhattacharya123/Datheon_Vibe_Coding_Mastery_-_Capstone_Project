export function CoffeeCupIllustration() {
  return (
    <div
      className="relative mx-auto flex w-full max-w-[280px] items-center justify-center py-2"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 260 230"
        className="h-auto w-full drop-shadow-sm"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Gentle rising steam wisps (transform + opacity only) */}
        <path
          d="M95 66 C87 50, 102 38, 94 22"
          stroke="var(--cup-steam)"
          strokeWidth="3.5"
          strokeLinecap="round"
          className="cup-steam"
        />
        <path
          d="M126 60 C118 42, 134 30, 125 14"
          stroke="var(--cup-steam)"
          strokeWidth="4"
          strokeLinecap="round"
          className="cup-steam cup-steam-delay-1"
        />
        <path
          d="M156 66 C148 50, 163 38, 155 22"
          stroke="var(--cup-steam)"
          strokeWidth="3.5"
          strokeLinecap="round"
          className="cup-steam cup-steam-delay-2"
        />

        {/* Saucer */}
        <ellipse cx="126" cy="188" rx="88" ry="18" fill="var(--cup-saucer)" />
        <ellipse
          cx="126"
          cy="185"
          rx="62"
          ry="11"
          fill="var(--cup-ceramic-shade)"
        />

        {/* Cup handle */}
        <path
          d="M188 106 C214 106, 218 148, 184 152"
          stroke="var(--cup-ceramic-shade)"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M188 106 C210 106, 214 146, 184 150"
          stroke="var(--cup-ceramic)"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Cup body */}
        <path
          d="M58 96 C58 156, 84 184, 126 184 C168 184, 194 156, 194 96 Z"
          fill="var(--cup-ceramic)"
        />
        {/* Soft lower ceramic shading */}
        <path
          d="M72 150 C88 172, 106 184, 126 184 C162 184, 188 158, 193 108 C184 146, 152 168, 114 166 C94 165, 80 158, 72 150 Z"
          fill="var(--cup-ceramic-shade)"
          opacity="0.55"
        />

        {/* Cup rim */}
        <ellipse
          cx="126"
          cy="96"
          rx="68"
          ry="21"
          fill="var(--cup-rim)"
        />
        <ellipse
          cx="126"
          cy="97"
          rx="62"
          ry="17"
          fill="var(--cup-espresso)"
        />

        {/* Crema ring & latte art heart */}
        <ellipse
          cx="126"
          cy="98"
          rx="55"
          ry="14"
          fill="var(--cup-crema)"
          opacity="0.88"
        />
        <path
          d="M126 107 C126 107, 108 99, 112 92 C115 88, 122 89, 126 94 C130 89, 137 88, 140 92 C144 99, 126 107, 126 107 Z"
          fill="var(--cup-foam)"
        />
      </svg>
    </div>
  );
}
