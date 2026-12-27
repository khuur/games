import type { ReactNode } from 'react'

const Icon = ({ children }: { children: ReactNode }) => (
  <svg className="game-icon" viewBox="0 0 48 48" width="24" height="24" aria-hidden="true">
    {children}
  </svg>
)

export const FourIcon = () => (
  <Icon>
    <rect x="3" y="6" width="42" height="36" rx="7" fill="#4a63d8" />
    <circle cx="13" cy="16" r="5" fill="#f4bf3a" />
    <circle cx="24" cy="16" r="5" fill="#e5484d" />
    <circle cx="35" cy="16" r="5" fill="#f4bf3a" />
    <circle cx="13" cy="32" r="5" fill="#e5484d" />
    <circle cx="24" cy="32" r="5" fill="#f4bf3a" />
    <circle cx="35" cy="32" r="5" fill="#e5484d" />
  </Icon>
)

export const ReversiIcon = () => (
  <Icon>
    <rect x="4" y="4" width="40" height="40" rx="7" fill="#2f8f5f" />
    <path d="M24 4v40M4 24h40" stroke="#1f6b45" strokeWidth="2" />
    <circle cx="14" cy="14" r="7" fill="#20253c" />
    <circle cx="34" cy="14" r="7" fill="#f7f8fc" />
    <circle cx="14" cy="34" r="7" fill="#f7f8fc" />
    <circle cx="34" cy="34" r="7" fill="#20253c" />
  </Icon>
)

export const SeaIcon = () => (
  <Icon>
    <rect x="4" y="4" width="40" height="40" rx="7" fill="#3f8fd2" />
    <rect x="9" y="20" width="24" height="9" rx="4.5" fill="#e9edf6" />
    <circle cx="16" cy="24.5" r="2.5" fill="#e5484d" />
    <circle cx="36" cy="12" r="3" fill="#bfe0f7" />
    <circle cx="14" cy="38" r="3" fill="#bfe0f7" />
  </Icon>
)

export const DotsIcon = () => (
  <Icon>
    <rect x="9" y="9" width="15" height="15" fill="#e5484d" opacity="0.45" />
    <rect x="24" y="24" width="15" height="15" fill="#3b82f6" opacity="0.45" />
    <path d="M9 24V9h15v15zM24 24h15v15H24z" fill="none" stroke="#7b84a8" strokeWidth="3.5" />
    {[9, 24, 39].flatMap((x) => [9, 24, 39].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#7b84a8" />))}
  </Icon>
)

export const PairsIcon = () => (
  <Icon>
    <rect x="5" y="8" width="21" height="29" rx="4" fill="#8d6bf0" transform="rotate(-8 15 22)" />
    <rect x="21" y="11" width="21" height="29" rx="4" fill="#f4bf3a" transform="rotate(8 31 25)" />
    <path d="m31 19 2 4.6 5 .4-3.8 3.3 1.2 4.9-4.4-2.7-4.3 2.7 1.2-4.9-3.9-3.3 5-.4z" fill="#fff" />
  </Icon>
)

export const DiceIcon = () => (
  <Icon>
    <rect x="4" y="13" width="26" height="26" rx="6" fill="#e5484d" transform="rotate(-10 17 26)" />
    <circle cx="11" cy="21" r="2.4" fill="#fff" />
    <circle cx="17" cy="26" r="2.4" fill="#fff" />
    <circle cx="23" cy="31" r="2.4" fill="#fff" />
    <rect x="24" y="6" width="19" height="19" rx="5" fill="#4a63d8" transform="rotate(12 33 15)" />
    <circle cx="33.5" cy="15.5" r="2.3" fill="#fff" />
  </Icon>
)

export const CheckersIcon = () => (
  <Icon>
    <rect x="4" y="4" width="40" height="40" rx="7" fill="#e9d3ad" />
    <path d="M24 4h13a7 7 0 0 1 7 7v13H24zM4 24h20v20H11a7 7 0 0 1-7-7z" fill="#9a6a44" />
    <circle cx="34" cy="14" r="7" fill="#20253c" />
    <circle cx="14" cy="34" r="7" fill="#f7f8fc" />
  </Icon>
)

export const MorrisIcon = () => (
  <Icon>
    <path d="M6 6h36v36H6zM15 15h18v18H15zM24 6v9M24 33v9M6 24h9M33 24h9" fill="none" stroke="#8a93b5" strokeWidth="3" />
    <circle cx="6" cy="6" r="5" fill="#e5484d" />
    <circle cx="24" cy="6" r="5" fill="#e5484d" />
    <circle cx="42" cy="6" r="5" fill="#e5484d" />
    <circle cx="24" cy="33" r="5" fill="#f4bf3a" />
    <circle cx="42" cy="24" r="5" fill="#f4bf3a" />
  </Icon>
)

export const MancalaIcon = () => (
  <Icon>
    <rect x="3" y="11" width="42" height="26" rx="13" fill="#a8683a" />
    {[15, 24, 33].flatMap((x) => [18.5, 29.5].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.2" fill="#6d3f1f" />))}
    <circle cx="15" cy="18" r="2" fill="#f4bf3a" />
    <circle cx="24" cy="30" r="2" fill="#5fd0c4" />
    <circle cx="33" cy="19" r="2" fill="#f06b8a" />
  </Icon>
)

/** Two people side by side, in the corner of the games played together. */
const Pair = () => (
  <>
    <circle cx="36" cy="36" r="11" fill="#5b55e0" />
    <circle cx="32.5" cy="33" r="2.8" fill="#fff" />
    <circle cx="39.5" cy="33" r="2.8" fill="#fff" />
    <path d="M28 41.5a4.5 4.5 0 0 1 8 0 4.5 4.5 0 0 1 8 0" fill="#fff" />
  </>
)

export const MinesTogetherIcon = () => (
  <Icon>
    <path d="M20 4v6M20 30v6M4 20h6M30 20h6M9 9l4 4M27 27l4 4M9 31l4-4M27 13l4-4" stroke="#6b7290" strokeWidth="3.6" strokeLinecap="round" />
    <circle cx="20" cy="20" r="11" fill="#6b7290" />
    <circle cx="16.5" cy="16.5" r="3" fill="#fff" opacity="0.7" />
    <Pair />
  </Icon>
)

export const SudokuTogetherIcon = () => (
  <Icon>
    <rect x="4" y="4" width="34" height="34" rx="6" fill="#fff" stroke="#6b7290" strokeWidth="3" />
    <path d="M15.5 4v34M26.5 4v34M4 15.5h34M4 26.5h34" stroke="#6b7290" strokeWidth="2" />
    <rect x="17" y="6" width="8" height="8" fill="#e5484d" />
    <rect x="6" y="17" width="8" height="8" fill="#f4bf3a" />
    <rect x="17" y="17" width="8" height="8" fill="#e5484d" />
    <Pair />
  </Icon>
)

export const FireworksIcon = () => (
  <Icon>
    <path d="M18 5v8M18 23v8M5 18h8M23 18h8M9 9l5 5M22 22l5 5M9 27l5-5M22 14l5-5" stroke="#e5484d" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="18" cy="18" r="3" fill="#f4bf3a" />
    <path d="M37 6v4M37 15v4M30.5 12.5h4M39.5 12.5h4" stroke="#17a8a8" strokeWidth="3" strokeLinecap="round" />
    <Pair />
  </Icon>
)
