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
