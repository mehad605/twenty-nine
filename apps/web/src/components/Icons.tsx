interface IconProps {
  size?: number;
  class?: string;
}

const baseProps = (size: number, cls?: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '1.7',
  'stroke-linecap': 'round' as const,
  'stroke-linejoin': 'round' as const,
  class: cls,
  'aria-hidden': 'true' as const
});

export function IconBot({ size = 16, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <rect x="4" y="8" width="16" height="11" rx="3" />
      <path d="M12 4v4M9 13h.01M15 13h.01M9.5 16h5" />
    </svg>
  );
}

export function IconGlobe({ size = 16, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" />
    </svg>
  );
}

export function IconWifi({ size = 16, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01" />
    </svg>
  );
}

export function IconRadar({ size = 16, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 12l6.3-6.3" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconBook({ size = 16, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5Z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
    </svg>
  );
}

export function IconPalette({ size = 16, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H13a2 2 0 0 1 0-4h4.5A3.5 3.5 0 0 0 21 8.5 5.5 5.5 0 0 0 12 3Z" />
      <circle cx="8" cy="10" r=".8" fill="currentColor" />
      <circle cx="11" cy="7.5" r=".8" fill="currentColor" />
      <circle cx="7.5" cy="14" r=".8" fill="currentColor" />
    </svg>
  );
}

export function IconUsers({ size = 16, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 19a6 6 0 0 1 12 0M16 7a2.5 2.5 0 0 1 0 5M21 19a5 5 0 0 0-4-4.8" />
    </svg>
  );
}

export function IconLock({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export function IconUnlock({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 7.5-1.8" />
    </svg>
  );
}

export function IconMic({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" />
    </svg>
  );
}

export function IconMicOff({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M9 5a3 3 0 0 1 6 0v5M5 11a7 7 0 0 0 11.4 5.4M12 18v3M9 21h6M3 3l18 18" />
    </svg>
  );
}

export function IconVolume({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}

export function IconVolumeOff({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M11 5 6 9H3v6h3l5 4V5ZM22 9l-6 6M16 9l6 6" />
    </svg>
  );
}

export function IconBell({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5ZM10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function IconBellOff({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M8.7 4.7A6 6 0 0 1 18 9c0 3.2.8 4.9 1.4 5.8M6 9c0 5-2 6.5-2 6.5h11.5M10 19a2 2 0 0 0 4 0M3 3l18 18" />
    </svg>
  );
}

export function IconChat({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.6L3 20l1.2-4.6A8.5 8.5 0 1 1 21 11.5Z" />
    </svg>
  );
}

export function IconEye({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

export function IconCrown({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18Z" />
    </svg>
  );
}

export function IconHistory({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </svg>
  );
}

export function IconCopy({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function IconLogOut({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
    </svg>
  );
}

export function IconClose({ size = 16, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function IconInfo({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  );
}

export function IconList({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
    </svg>
  );
}

export function IconSmile({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.5a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01" />
    </svg>
  );
}

export function IconQr({ size = 15, class: cls }: IconProps) {
  return (
    <svg {...baseProps(size, cls)}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2" />
    </svg>
  );
}

export function SuitSvg({
  suit,
  size = 16,
  color
}: {
  suit: 'S' | 'H' | 'D' | 'C';
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color ?? 'currentColor'}
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: 'middle' }}
    >
      {suit === 'S' && (
        <path d="M12 2.5C12 2.5 4.5 9.6 4.5 14a4.2 4.2 0 0 0 6.5 3.5c-.2 1.6-.9 3-2.5 4h7c-1.6-1-2.3-2.4-2.5-4A4.2 4.2 0 0 0 19.5 14C19.5 9.6 12 2.5 12 2.5Z" />
      )}
      {suit === 'H' && (
        <path d="M12 21.2s-8.2-5.4-8.2-11.2A4.8 4.8 0 0 1 12 6.8 4.8 4.8 0 0 1 20.2 10c0 5.8-8.2 11.2-8.2 11.2Z" />
      )}
      {suit === 'D' && <path d="M12 2.5 19.5 12 12 21.5 4.5 12 12 2.5Z" />}
      {suit === 'C' && (
        <path d="M12 3a3.8 3.8 0 0 0-3.3 5.6A3.8 3.8 0 1 0 9.6 16c-.3 1.8-1 3.3-2.6 4.5h10c-1.6-1.2-2.3-2.7-2.6-4.5a3.8 3.8 0 1 0 .9-7.4A3.8 3.8 0 0 0 12 3Z" />
      )}
    </svg>
  );
}
