import { WinterStarIcon } from './HolidayOrnaments';

const FLAKES = [
  { left: '7%', size: 12, delay: '0s', duration: '16s', kind: 'star' as const },
  { left: '21%', size: 5, delay: '3s', duration: '15s', kind: 'dot' as const },
  { left: '37%', size: 10, delay: '6s', duration: '18s', kind: 'star' as const },
  { left: '53%', size: 5, delay: '1.5s', duration: '17s', kind: 'dot' as const },
  { left: '68%', size: 12, delay: '4.5s', duration: '16s', kind: 'star' as const },
  { left: '84%', size: 5, delay: '7s', duration: '19s', kind: 'dot' as const },
  { left: '93%', size: 10, delay: '2.5s', duration: '17s', kind: 'star' as const },
];

export function SnowAccent() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {FLAKES.map((flake, index) =>
        flake.kind === 'star' ? (
          <span
            key={index}
            className="snow-flake absolute top-0 text-[#C6922C]/30"
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
            }}
          >
            <WinterStarIcon className="w-full h-full" />
          </span>
        ) : (
          <span
            key={index}
            className="snow-flake absolute top-0 rounded-full bg-white/80 border border-[#C6922C]/20"
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
            }}
          />
        ),
      )}
    </div>
  );
}
