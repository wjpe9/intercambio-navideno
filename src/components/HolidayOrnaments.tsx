export function PineSprigDivider() {
  return (
    <div aria-hidden="true" className="flex items-center gap-4 my-2">
      <div className="h-px flex-1 bg-[#E6DDD0]" />
      <svg
        width="56"
        height="20"
        viewBox="0 0 56 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <path
          d="M6 10C12 10 17 7 22 10C17 13 12 10 6 10Z"
          stroke="#163A2B"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M50 10C44 10 39 7 34 10C39 13 44 10 50 10Z"
          stroke="#163A2B"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 6.5L17 10L12 13.5"
          stroke="#163A2B"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M44 6.5L39 10L44 13.5"
          stroke="#163A2B"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <circle cx="28" cy="8" r="2.2" fill="#A62626" />
        <circle cx="25.5" cy="12" r="2" fill="#A62626" />
        <circle cx="30.5" cy="12" r="2" fill="#C6922C" />
      </svg>
      <div className="h-px flex-1 bg-[#E6DDD0]" />
    </div>
  );
}

export function WinterStarIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M12 2V22M3.34 7L20.66 17M20.66 7L3.34 17"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M9.5 4.5L12 7L14.5 4.5M9.5 19.5L12 17L14.5 19.5M4.5 10.5L7.5 9.5L6.5 6.5M19.5 13.5L16.5 14.5L17.5 17.5M17.5 6.5L16.5 9.5L19.5 10.5M6.5 17.5L7.5 14.5L4.5 13.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HollyCornerMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M6 20C6 13 12 8 20 8C19 14 14 19 6 20Z"
        fill="#163A2B"
        fillOpacity="0.16"
        stroke="#163A2B"
        strokeWidth="1.2"
      />
      <path
        d="M14 25C13 19 17 13 24 12C24 18 20 23 14 25Z"
        fill="#163A2B"
        fillOpacity="0.12"
        stroke="#163A2B"
        strokeWidth="1.2"
      />
      <circle cx="11" cy="21" r="2.1" fill="#A62626" />
      <circle cx="15" cy="23.5" r="1.9" fill="#A62626" />
      <circle cx="14.5" cy="19" r="1.7" fill="#C6922C" />
    </svg>
  );
}
