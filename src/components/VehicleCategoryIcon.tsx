'use client'

import type { VehicleIconKey } from '@/lib/categories'

interface VehicleCategoryIconProps {
  icon: VehicleIconKey
  className?: string
}

/**
 * Full-color custom vehicle pictogram SVGs covering all 22 Nepal DOTM
 * driving license categories (A, K, B, C, C1, D, E, F, G, H/H1/H2, I/I1/I2/I3, J/J1-J5).
 */
export default function VehicleCategoryIcon({
  icon,
  className = 'h-6 w-8',
}: VehicleCategoryIconProps) {
  const baseProps = {
    viewBox: '0 0 32 24',
    fill: 'none',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  }

  switch (icon) {
    case 'bike':
      return (
        <svg {...baseProps}>
          <path d="M7 17.5L13.5 16.5L17.5 13.5" stroke="#94a3b8" strokeWidth="1.6" />
          <path d="M5.5 16.5H12.5" stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M13.5 13.5L14.2 16.6H17.4L18.2 13.5Z" fill="#94a3b8" stroke="#475569" strokeWidth="1.1" />
          <path d="M5.5 13.2L10.5 12.6L14.6 11.4C15.6 9.3 18.8 9.3 20.6 11.5L18.2 13.5H12.5L5.5 13.2Z" fill="#EF4444" stroke="#B91C1C" strokeWidth="1.2" />
          <path d="M9.5 12.2H14.2" stroke="#1e293b" strokeWidth="2.1" />
          <path d="M20.8 7.5L25 17.5" stroke="#cbd5e1" strokeWidth="1.7" />
          <path d="M19.2 7L21.6 7.6" stroke="#64748b" strokeWidth="1.6" />
          <circle cx="22.8" cy="10.2" r="1.4" fill="#fbbf24" stroke="#d97706" strokeWidth="0.9" />
          <circle cx="7" cy="17.5" r="3.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="7" cy="17.5" r="1.3" fill="#e2e8f0" />
          <circle cx="25" cy="17.5" r="3.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="25" cy="17.5" r="1.3" fill="#e2e8f0" />
        </svg>
      )

    case 'scooter':
      return (
        <svg {...baseProps}>
          <path d="M5.2 15.2C5.2 12.3 7.4 11.5 12.8 12L14.8 15.4H19.4L21.5 8.4H23L21.6 15.5L24.5 18H14.2L12.5 15.2H5.2Z" fill="#F97316" stroke="#C2410C" strokeWidth="1.2" />
          <path d="M7.6 11.6H13.2" stroke="#1e293b" strokeWidth="2.2" />
          <path d="M22 10.6L24.5 18" stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M19.8 7.5H22.6" stroke="#64748b" strokeWidth="1.6" />
          <circle cx="23.5" cy="9.6" r="1.2" fill="#fbbf24" stroke="#d97706" strokeWidth="0.9" />
          <circle cx="7.5" cy="18" r="2.9" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="7.5" cy="18" r="1.1" fill="#e2e8f0" />
          <circle cx="24.5" cy="18" r="2.9" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="24.5" cy="18" r="1.1" fill="#e2e8f0" />
        </svg>
      )

    case 'car':
      return (
        <svg {...baseProps}>
          <path d="M4.5 17.5C4 17.5 3.6 17.1 3.6 16.5V13.8C3.6 12.9 4.2 12.2 5.1 12L8.8 11.5L11.7 7.3C12.2 6.7 12.9 6.4 13.7 6.4H20C20.8 6.4 21.5 6.8 22 7.5L24.4 11.5L27 12.2C27.8 12.4 28.4 13.1 28.4 13.9V16.5C28.4 17.1 28 17.5 27.5 17.5H4.5Z" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="1.2" />
          <path d="M10.2 11.4L12.3 7.7C12.6 7.3 13.1 7.1 13.6 7.1H19.6C20.2 7.1 20.8 7.4 21.1 7.9L23.3 11.4H10.2Z" fill="#bae6fd" stroke="#1e40af" strokeWidth="1" />
          <path d="M16.5 7.2V11.4" stroke="#1d4ed8" strokeWidth="1.2" />
          <rect x="26.5" y="13.2" width="1.6" height="1.5" rx="0.4" fill="#fbbf24" />
          <rect x="3.8" y="13.2" width="1.4" height="1.5" rx="0.4" fill="#ef4444" />
          <circle cx="9" cy="17.5" r="2.8" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="9" cy="17.5" r="1.1" fill="#e2e8f0" />
          <circle cx="23" cy="17.5" r="2.8" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="23" cy="17.5" r="1.1" fill="#e2e8f0" />
        </svg>
      )

    case 'auto':
      return (
        <svg {...baseProps}>
          <path d="M5.5 12.5V9.4C5.5 7.2 7.2 5.8 9.8 5.8H19C20.8 5.8 22 6.9 22.5 8.6L24 12.5H5.5Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
          <path d="M5.5 12.5H24L26.6 13.5C27.2 13.8 27.6 14.4 27.6 15.1V17.5H5.5V12.5Z" fill="#10B981" stroke="#047857" strokeWidth="1.2" />
          <rect x="10.4" y="10" width="5.4" height="7.3" fill="#0f172a" fillOpacity="0.22" stroke="#047857" strokeWidth="1" />
          <path d="M20.4 6.5L23.5 12.2H20.4V6.5Z" fill="#bae6fd" stroke="#0284c7" strokeWidth="0.9" />
          <circle cx="26.8" cy="14.5" r="1" fill="#fde047" stroke="#ca8a04" strokeWidth="0.7" />
          <circle cx="8" cy="18" r="2.6" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="8" cy="18" r="1" fill="#e2e8f0" />
          <circle cx="24.5" cy="18" r="2.6" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="24.5" cy="18" r="1" fill="#e2e8f0" />
        </svg>
      )

    case 'erickshaw':
      return (
        <svg {...baseProps}>
          <path d="M6 6.5H22.5L24 12.5" stroke="#06B6D4" strokeWidth="1.8" />
          <path d="M7 6.5V14.5" stroke="#0891B2" strokeWidth="1.5" />
          <path d="M13.5 6.5V14.5" stroke="#0891B2" strokeWidth="1.5" />
          <path d="M22.2 6.8L23.8 12.8" stroke="#bae6fd" strokeWidth="1.5" />
          <path d="M5.5 14.5H25.5C26.4 14.5 27 15.1 27 16V17.5H5.5V14.5Z" fill="#06B6D4" stroke="#0E7490" strokeWidth="1.2" />
          <rect x="8.4" y="12.2" width="4" height="2.2" rx="0.5" fill="#0f766e" />
          <path d="M18.6 8.2L16.3 11.2H18.4L17 13.8L20 10.6H17.9L18.6 8.2Z" fill="#facc15" stroke="#ca8a04" strokeWidth="0.7" />
          <circle cx="8" cy="18" r="2.5" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="8" cy="18" r="1" fill="#e2e8f0" />
          <circle cx="24.5" cy="18" r="2.5" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="24.5" cy="18" r="1" fill="#e2e8f0" />
        </svg>
      )

    case 'tiller':
      return (
        <svg {...baseProps}>
          <path d="M15.5 12L6.5 8.5L5 9.6" stroke="#94a3b8" strokeWidth="1.7" />
          <path d="M15.5 14.5L9.5 12.2" stroke="#64748b" strokeWidth="1.4" />
          <path d="M14 16.5L10.5 19.5" stroke="#94a3b8" strokeWidth="1.6" />
          <rect x="15.5" y="10.2" width="9.5" height="4.8" rx="1.2" fill="#84CC16" stroke="#4D7C0F" strokeWidth="1.2" />
          <path d="M25 12.8H27.8V16.5" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="19" cy="16.5" r="4.2" fill="#334155" stroke="#64748b" strokeWidth="1.3" />
          <circle cx="19" cy="16.5" r="1.6" fill="#facc15" stroke="#ca8a04" strokeWidth="0.8" />
        </svg>
      )

    case 'tractor':
      return (
        <svg {...baseProps}>
          <path d="M21.5 11V6.8L22.6 5.8" stroke="#94a3b8" strokeWidth="1.7" />
          <path d="M14.8 11L16 8.2" stroke="#94a3b8" strokeWidth="1.5" />
          <path d="M14.6 7.8L17.4 8.6" stroke="#475569" strokeWidth="1.6" />
          <path d="M14.5 11H24.2C25.1 11 25.8 11.7 25.8 12.6V15.8H14.5V11Z" fill="#22C55E" stroke="#15803D" strokeWidth="1.2" />
          <path d="M6 10.2C7.8 8.6 11.5 8.6 13.5 10.5" stroke="#22C55E" strokeWidth="2.1" />
          <path d="M8.5 8.6H11" stroke="#1e293b" strokeWidth="2" />
          <circle cx="9.5" cy="15.5" r="4.8" fill="#334155" stroke="#64748b" strokeWidth="1.4" />
          <circle cx="9.5" cy="15.5" r="1.9" fill="#facc15" stroke="#ca8a04" strokeWidth="0.9" />
          <circle cx="24.5" cy="17.5" r="2.9" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="24.5" cy="17.5" r="1.1" fill="#facc15" />
        </svg>
      )

    case 'bus':
      return (
        <svg {...baseProps}>
          <path d="M4.8 18C4.2 18 3.8 17.6 3.8 17V8.5C3.8 7.3 4.7 6.4 5.9 6.4H23.6C25.1 6.4 26.3 7.4 26.7 8.9L27.8 13.2V17C27.8 17.6 27.4 18 26.8 18H4.8Z" fill="#8B5CF6" stroke="#6D28D9" strokeWidth="1.2" />
          <path d="M4.2 14.2H27.4" stroke="#f59e0b" strokeWidth="1.8" />
          <path d="M6.2 8.4H24.6L26 12.2H6.2V8.4Z" fill="#ddd6fe" stroke="#6d28d9" strokeWidth="0.9" />
          <path d="M11.2 8.4V12.2M16.2 8.4V12.2M21.2 8.4V12.2" stroke="#6d28d9" strokeWidth="1.1" />
          <circle cx="26.5" cy="15.5" r="0.9" fill="#fde047" />
          <circle cx="9" cy="18" r="2.6" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="9" cy="18" r="1" fill="#e2e8f0" />
          <circle cx="23.5" cy="18" r="2.6" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="23.5" cy="18" r="1" fill="#e2e8f0" />
        </svg>
      )

    case 'truck':
      return (
        <svg {...baseProps}>
          <rect x="3.5" y="5.8" width="16" height="9.8" rx="1" fill="#6366F1" stroke="#4338CA" strokeWidth="1.2" />
          <path d="M6.5 8.5H16.5M6.5 11.5H16.5" stroke="#c7d2fe" strokeWidth="1.1" />
          <path d="M19.5 8.6H23.8C24.7 8.6 25.5 9.2 25.9 10L27.6 13.2V17.4H19.5V8.6Z" fill="#f97316" stroke="#c2410c" strokeWidth="1.2" />
          <path d="M21.4 10H25L26 12.6H21.4V10Z" fill="#bae6fd" stroke="#c2410c" strokeWidth="0.9" />
          <path d="M3.5 16.5H27.5" stroke="#64748b" strokeWidth="1.6" />
          <rect x="26.2" y="14.2" width="1.2" height="1.2" rx="0.3" fill="#fde047" />
          <circle cx="8.2" cy="18" r="2.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="8.2" cy="18" r="0.9" fill="#e2e8f0" />
          <circle cx="13.8" cy="18" r="2.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="13.8" cy="18" r="0.9" fill="#e2e8f0" />
          <circle cx="24.4" cy="18" r="2.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="24.4" cy="18" r="0.9" fill="#e2e8f0" />
        </svg>
      )

    case 'rollerDozer':
      return (
        <svg {...baseProps}>
          {/* Yellow cab & hood (Road Roller + Dozer combined) */}
          <path d="M6.5 13V8.2H12.5V12H19.5V15H6.5V13Z" fill="#EAB308" stroke="#A16207" strokeWidth="1.2" />
          <rect x="8" y="9.4" width="3.2" height="2.4" fill="#bae6fd" stroke="#a16207" strokeWidth="0.8" />
          {/* Front dozer blade */}
          <path d="M26 11.5L27.5 17.5H25.2" stroke="#64748b" strokeWidth="1.8" />
          <path d="M22.5 15.5H26" stroke="#94a3b8" strokeWidth="1.4" />
          {/* Heavy steel front drum roller */}
          <circle cx="21" cy="16.8" r="3.4" fill="#94a3b8" stroke="#475569" strokeWidth="1.2" />
          <circle cx="21" cy="16.8" r="1.1" fill="#eab308" />
          {/* Rear drive tire */}
          <circle cx="9.2" cy="16.4" r="3.8" fill="#334155" stroke="#64748b" strokeWidth="1.3" />
          <circle cx="9.2" cy="16.4" r="1.4" fill="#facc15" />
        </svg>
      )

    case 'dozer':
      return (
        <svg {...baseProps}>
          {/* Amber cab & engine */}
          <path d="M6 14.2V8.2H12.8V11.2H18.8V14.8H6V14.2Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
          <rect x="7.6" y="9.4" width="3.6" height="2.4" fill="#bae6fd" stroke="#b45309" strokeWidth="0.8" />
          <path d="M16.5 11.2V8.5" stroke="#475569" strokeWidth="1.4" />
          {/* Heavy curved front bulldozer blade & push arm */}
          <path d="M17.5 15.5H23" stroke="#94a3b8" strokeWidth="1.6" />
          <path d="M23.5 10.5C25.5 12 26 15.5 23.5 18.8L26.2 18.8C27.5 16 27.2 12.2 25.5 10.5Z" fill="#94a3b8" stroke="#475569" strokeWidth="1.1" />
          {/* Crawler track */}
          <rect x="4.8" y="14.6" width="14.4" height="4.8" rx="2.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="8" cy="17" r="0.9" fill="#e2e8f0" />
          <circle cx="12" cy="17" r="0.9" fill="#e2e8f0" />
          <circle cx="16" cy="17" r="0.9" fill="#e2e8f0" />
        </svg>
      )

    case 'roller':
      return (
        <svg {...baseProps}>
          {/* Amber body & cab */}
          <path d="M6.5 13V7.5H13.5V11.8H19.5V14.5H6.5V13Z" fill="#D97706" stroke="#92400E" strokeWidth="1.2" />
          <rect x="8.2" y="8.8" width="3.8" height="2.6" fill="#bae6fd" stroke="#92400e" strokeWidth="0.8" />
          {/* Roller yoke */}
          <path d="M19.5 13L22.5 16.5" stroke="#64748b" strokeWidth="1.6" />
          {/* Smooth steel front compaction drum */}
          <circle cx="22.8" cy="16.5" r="3.9" fill="#cbd5e1" stroke="#475569" strokeWidth="1.3" />
          <circle cx="22.8" cy="16.5" r="1.4" fill="#d97706" />
          {/* Rear lugged tire */}
          <circle cx="9.2" cy="16.5" r="3.8" fill="#334155" stroke="#64748b" strokeWidth="1.3" />
          <circle cx="9.2" cy="16.5" r="1.4" fill="#facc15" />
        </svg>
      )

    case 'craneFireLoader':
      return (
        <svg {...baseProps}>
          {/* Heavy utility chassis & cab */}
          <path d="M4.5 16.5V12.5H19.5V9.5H24.2L26.5 12.8V16.5H4.5Z" fill="#EC4899" stroke="#BE185D" strokeWidth="1.2" />
          <path d="M21 10.6H24L25.2 12.6H21V10.6Z" fill="#bae6fd" stroke="#be185d" strokeWidth="0.8" />
          {/* Angled utility boom */}
          <path d="M7.5 12.5L17.5 4.8L19.5 6.8" stroke="#f472b6" strokeWidth="2.1" />
          <path d="M17.5 6.8V10" stroke="#cbd5e1" strokeWidth="1.3" />
          {/* Wheels */}
          <circle cx="8.5" cy="17.5" r="2.6" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="8.5" cy="17.5" r="1" fill="#e2e8f0" />
          <circle cx="22.5" cy="17.5" r="2.6" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="22.5" cy="17.5" r="1" fill="#e2e8f0" />
        </svg>
      )

    case 'crane':
      return (
        <svg {...baseProps}>
          {/* Crane carrier deck & cab */}
          <rect x="4" y="13.2" width="16.5" height="3.8" rx="0.8" fill="#F43F5E" stroke="#BE123C" strokeWidth="1.2" />
          <path d="M19.5 10.5H23.5L25.5 13.5V17H19.5V10.5Z" fill="#F43F5E" stroke="#BE123C" strokeWidth="1.2" />
          <path d="M20.8 11.6H23.2L24.2 13.4H20.8V11.6Z" fill="#bae6fd" />
          {/* Tall telescopic boom + hook cable */}
          <path d="M7.5 13.2L20.5 4.5" stroke="#fbbf24" strokeWidth="2.3" />
          <path d="M20.5 4.5V10.2" stroke="#cbd5e1" strokeWidth="1.3" />
          <path d="M19.7 10.2C19.7 11.2 21.3 11.2 21.3 10.2" stroke="#94a3b8" strokeWidth="1.2" />
          {/* Carrier wheels */}
          <circle cx="7.5" cy="17.8" r="2.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="7.5" cy="17.8" r="0.9" fill="#e2e8f0" />
          <circle cx="13.5" cy="17.8" r="2.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="13.5" cy="17.8" r="0.9" fill="#e2e8f0" />
          <circle cx="22.8" cy="17.8" r="2.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="22.8" cy="17.8" r="0.9" fill="#e2e8f0" />
        </svg>
      )

    case 'firetruck':
      return (
        <svg {...baseProps}>
          {/* Fire engine red body */}
          <path d="M3.8 17V10.2H22.5L26 11.5L27.5 14V17H3.8Z" fill="#DC2626" stroke="#991B1B" strokeWidth="1.2" />
          {/* White emergency stripe */}
          <path d="M4.2 14.5H27" stroke="#f8fafc" strokeWidth="1.4" />
          {/* Cab window */}
          <path d="M21 11.2H24.6L26 13.5H21V11.2Z" fill="#bae6fd" stroke="#991b1b" strokeWidth="0.8" />
          {/* Roof extension ladder */}
          <path d="M5.5 8.5L18.5 6.2" stroke="#e2e8f0" strokeWidth="1.8" />
          <path d="M7.5 9.8L18.5 7.8" stroke="#cbd5e1" strokeWidth="1.2" />
          {/* Flashing blue/amber siren */}
          <rect x="21.5" y="8.4" width="2.2" height="1.5" rx="0.6" fill="#38bdf8" stroke="#0284c7" strokeWidth="0.7" />
          {/* Wheels */}
          <circle cx="8.2" cy="17.8" r="2.5" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="8.2" cy="17.8" r="1" fill="#e2e8f0" />
          <circle cx="22.8" cy="17.8" r="2.5" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="22.8" cy="17.8" r="1" fill="#e2e8f0" />
        </svg>
      )

    case 'loader':
      return (
        <svg {...baseProps}>
          {/* Front loader body & cab */}
          <path d="M5.5 15V10.5H8.5V7.5H14V11.5H18V15H5.5Z" fill="#FB923C" stroke="#C2410C" strokeWidth="1.2" />
          <rect x="9.8" y="8.6" width="3.2" height="2.4" fill="#bae6fd" stroke="#c2410c" strokeWidth="0.8" />
          {/* Loader hydraulic arm & large front bucket */}
          <path d="M14.5 12L21.5 10.2L23.5 14.5" stroke="#94a3b8" strokeWidth="1.8" />
          <path d="M22.5 13L27.5 14.5L26 18.2L21.8 17.6Z" fill="#64748b" stroke="#334155" strokeWidth="1.1" />
          {/* Heavy loader wheels */}
          <circle cx="8.2" cy="16.8" r="3.1" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="8.2" cy="16.8" r="1.2" fill="#fdba74" />
          <circle cx="16.5" cy="16.8" r="3.1" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="16.5" cy="16.8" r="1.2" fill="#fdba74" />
        </svg>
      )

    case 'heavyCombo':
      return (
        <svg {...baseProps}>
          {/* Teal heavy machinery cab */}
          <path d="M6 14.8V11.5H9.2V7.6H14.2L15.8 11.5V14.8H6Z" fill="#14B8A6" stroke="#0F766E" strokeWidth="1.2" />
          <path d="M10.8 9.1H13.3L14.2 11.5H10.8V9.1Z" fill="#bae6fd" stroke="#0f766e" strokeWidth="0.9" />
          <path d="M15.8 12.4L21.5 6.4L26.2 11.2L25 14.4" stroke="#2dd4bf" strokeWidth="2.1" />
          <path d="M25 14.4L27.6 15.4L26 18L23.4 17L25 14.4Z" fill="#64748b" stroke="#334155" strokeWidth="1.1" />
          <rect x="4.5" y="14.8" width="14.5" height="5" rx="2.5" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="7.8" cy="17.3" r="0.9" fill="#e2e8f0" />
          <circle cx="11.8" cy="17.3" r="0.9" fill="#e2e8f0" />
          <circle cx="15.8" cy="17.3" r="0.9" fill="#e2e8f0" />
        </svg>
      )

    case 'excavator':
      return (
        <svg {...baseProps}>
          {/* Deep teal & yellow excavator */}
          <path d="M5.8 14.8V11H8.8V7.2H13.8L15.2 11V14.8H5.8Z" fill="#0D9488" stroke="#115E59" strokeWidth="1.2" />
          <path d="M10.2 8.7H12.8L13.7 11H10.2V8.7Z" fill="#bae6fd" stroke="#115e59" strokeWidth="0.9" />
          <path d="M15.2 12L21.2 5.6L26.5 11.2L25 14.8" stroke="#facc15" strokeWidth="2.2" />
          <path d="M25 14.8L27.8 15.8L26.2 18.6L23.5 17.4Z" fill="#64748b" stroke="#334155" strokeWidth="1.1" />
          <rect x="4.2" y="14.8" width="14.8" height="4.8" rx="2.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="7.5" cy="17.2" r="0.9" fill="#e2e8f0" />
          <circle cx="11.6" cy="17.2" r="0.9" fill="#e2e8f0" />
          <circle cx="15.7" cy="17.2" r="0.9" fill="#e2e8f0" />
        </svg>
      )

    case 'backhoe':
      return (
        <svg {...baseProps}>
          {/* Rear digging backhoe arm */}
          <path d="M9.5 12L5.5 7L3.5 11.5" stroke="#facc15" strokeWidth="1.9" />
          <path d="M3.5 11.5L2.5 13.5L4.8 14" stroke="#64748b" strokeWidth="1.5" />
          {/* Sky-blue JCB / backhoe body & cab */}
          <path d="M9.5 15V8.5H15.8V11.8H19.5V15H9.5Z" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.2" />
          <rect x="11" y="9.6" width="3.5" height="2.4" fill="#bae6fd" stroke="#0369a1" strokeWidth="0.8" />
          {/* Front loader arm & bucket */}
          <path d="M18.5 12.2L23.8 11.2L25.5 15" stroke="#facc15" strokeWidth="1.8" />
          <path d="M24.8 14L28.2 15.2L27 18L23.8 17.4Z" fill="#64748b" stroke="#334155" strokeWidth="1.1" />
          {/* Big rear + front wheels */}
          <circle cx="11.2" cy="17" r="3" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="11.2" cy="17" r="1.1" fill="#facc15" />
          <circle cx="18.8" cy="17.5" r="2.5" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="18.8" cy="17.5" r="0.9" fill="#facc15" />
        </svg>
      )

    case 'grader':
      return (
        <svg {...baseProps}>
          {/* Long articulated grader beam & rear cab */}
          <path d="M4.5 14.5V8.5H10.5V12.5H24.5V14.5H4.5Z" fill="#A855F7" stroke="#7E22CE" strokeWidth="1.2" />
          <rect x="6" y="9.6" width="3.2" height="2.4" fill="#f3e8ff" stroke="#7e22ce" strokeWidth="0.8" />
          {/* Mid-mounted angled grading blade */}
          <path d="M14.5 14.5L16.5 18.2H20.2" stroke="#facc15" strokeWidth="2.1" />
          {/* Wheels */}
          <circle cx="7" cy="17.5" r="2.6" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="7" cy="17.5" r="1" fill="#e2e8f0" />
          <circle cx="24.5" cy="17.5" r="2.6" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="24.5" cy="17.5" r="1" fill="#e2e8f0" />
        </svg>
      )

    case 'forklift':
      return (
        <svg {...baseProps}>
          {/* Crimson-rose forklift body & overhead guard */}
          <path d="M4.5 16.5V12.5H15.5V16.5H4.5Z" fill="#E11D48" stroke="#9F1239" strokeWidth="1.2" />
          <path d="M6.5 12.5V8H13.2L15.5 12.5" stroke="#475569" strokeWidth="1.5" />
          {/* Vertical mast & steel forks */}
          <path d="M18.5 5.5V17.8" stroke="#94a3b8" strokeWidth="2" />
          <path d="M18.5 16.5H26.5" stroke="#cbd5e1" strokeWidth="1.8" />
          {/* Wooden/amber cargo pallet on forks */}
          <rect x="20.5" y="12.2" width="5.5" height="3.6" rx="0.6" fill="#f59e0b" stroke="#b45309" strokeWidth="1" />
          {/* Wheels */}
          <circle cx="7.2" cy="17.8" r="2.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="7.2" cy="17.8" r="0.9" fill="#e2e8f0" />
          <circle cx="14.2" cy="17.8" r="2.4" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="14.2" cy="17.8" r="0.9" fill="#e2e8f0" />
        </svg>
      )

    case 'gear':
      return (
        <svg {...baseProps}>
          {/* Heavy machinery dual interlocking gears */}
          <circle cx="13.5" cy="12" r="5.2" fill="#64748B" stroke="#334155" strokeWidth="1.2" />
          <path d="M13.5 5.2V6.8M13.5 17.2V18.8M6.7 12H8.3M18.7 12H20.3M8.7 7.2L9.8 8.3M17.2 15.7L18.3 16.8M18.3 7.2L17.2 8.3M9.8 15.7L8.7 16.8" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="13.5" cy="12" r="2" fill="#e2e8f0" />
          {/* Secondary amber gear */}
          <circle cx="22.8" cy="16.2" r="3.2" fill="#F59E0B" stroke="#B45309" strokeWidth="1.1" />
          <path d="M22.8 11.8V13M22.8 19.4V20.6M18.4 16.2H19.6M26 16.2H27.2" stroke="#f59e0b" strokeWidth="1.6" />
          <circle cx="22.8" cy="16.2" r="1.1" fill="#fef3c7" />
        </svg>
      )
  }
}
