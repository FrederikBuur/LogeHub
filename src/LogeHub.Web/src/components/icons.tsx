import type { ReactNode } from 'react'

/** Small line icons in the text's colour. Decorative: the text beside them says what they mean. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  )
}

export const SignOutIcon = () => (
  <Icon>
    <path d="M9 4H5v16h4M10 12h10M16 8l4 4-4 4" />
  </Icon>
)
export const CalendarIcon = () => (
  <Icon>
    <path d="M4 6h16v14H4zM4 10.5h16M8 3v5M16 3v5" />
  </Icon>
)
export const DiceIcon = () => (
  <Icon>
    <path d="M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM8.5 8.5v.01M15.5 8.5v.01M12 12v.01M8.5 15.5v.01M15.5 15.5v.01" />
  </Icon>
)
/** A laughing face: the memories, jokes and photos. */
export const LaughIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M7.5 13h9a4.5 4.5 0 0 1-9 0zM7.5 9.5l1.3-1.3 1.3 1.3M13.9 9.5l1.3-1.3 1.3 1.3" />
  </Icon>
)
export const LockIcon = () => (
  <Icon>
    <path d="M5 11h14v9.5H5zM8 11V7.5a4 4 0 0 1 8 0V11" />
  </Icon>
)
export const PlusIcon = () => (
  <Icon>
    <path d="M12 4v16M4 12h16" />
  </Icon>
)
export const ArrowIcon = () => (
  <Icon>
    <path d="M4 12h16M14 6l6 6-6 6" />
  </Icon>
)
export const ChevronIcon = () => (
  <Icon>
    <path d="M9 5l7 7-7 7" />
  </Icon>
)
export const ProfileIcon = () => (
  <Icon>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20.5c0-4 3-6.5 7.5-6.5s7.5 2.5 7.5 6.5" />
  </Icon>
)
/** A person with a key: the passkey. */
export const PasskeyIcon = () => (
  <Icon>
    <circle cx="9" cy="7.5" r="4" />
    <path d="M2 20.5c0-4 3-6.5 7-6.5 1.5 0 2.800 .3 4  .9" />
    <circle cx="18" cy="11.5" r="3" />
    <path d="M18 14.5v7M18 18.5h2.5" />
  </Icon>
)
export const MailIcon = () => (
  <Icon>
    <path d="M3 5.5h18v13H3zM3.5 6.5l8.5 6.5 8.5-6.5" />
  </Icon>
)
export const CrossIcon = () => (
  <Icon>
    <path d="M5 5l14 14M19 5L5 19" />
  </Icon>
)
export const WarningIcon = () => (
  <Icon>
    <path d="M12 4L2.5 20h19zM12 10v4.5M12 17.4v.1" />
  </Icon>
)
