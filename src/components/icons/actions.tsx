import type React from 'react'
import { Svg, type IconProps } from '@/components/icons/base'

export const Check: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="m4.5 12.5 5 5 10-11" />
    </Svg>
  )
}

export const Download: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </Svg>
  )
}

export const Upload: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M12 16V4m0 0 4 4m-4-4L8 8" />
      <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </Svg>
  )
}

export const Trash: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M4 7h16M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7" />
      <path d="M6.5 7 7.4 20a1 1 0 0 0 1 .9h7.2a1 1 0 0 0 1-.9L17.5 7" />
      <path d="M10 11v6M14 11v6" />
    </Svg>
  )
}

export const Pencil: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="m13.5 6.5 3 3" />
    </Svg>
  )
}

export const Key: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <circle cx="7.5" cy="15.5" r="3.5" />
      <path d="m10 13 8.5-8.5M15 8l2 2M17.5 5.5l2 2" />
    </Svg>
  )
}

export const Eye: React.FC<IconProps & { filled?: boolean }> = ({
  filled = false,
  ...props
}) => {
  return (
    <Svg {...props}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" fill={filled ? 'currentColor' : 'none'} />
    </Svg>
  )
}

export const EyeOff: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M3 3l18 18" />
      <path d="M10.6 6c.45-.08.92-.12 1.4-.12 6 0 9.5 6.12 9.5 6.12a17 17 0 0 1-2.1 2.82" />
      <path d="M6.4 6.8A16.8 16.8 0 0 0 2.5 12S6 18.12 12 18.12c1.55 0 2.95-.4 4.18-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </Svg>
  )
}

export const LinkIcon: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M10 13a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7" />
      <path d="M14 11a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.7-1.7" />
    </Svg>
  )
}

export const Tag: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-7.2-7.2a2 2 0 0 1-.6-1.4V5a2 2 0 0 1 2-2h7a2 2 0 0 1 1.4.6l7.2 7.2a2 2 0 0 1 .2 2.6Z" />
      <circle cx="7.5" cy="7.5" r="1.3" fill="currentColor" stroke="none" />
    </Svg>
  )
}

export const Info: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 7.8h.01" strokeWidth={2.4} />
    </Svg>
  )
}

export const Expand: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M15 3h6v6" />
      <path d="M9 21H3v-6" />
      <path d="M21 3l-7 7" />
      <path d="M3 21l7-7" />
    </Svg>
  )
}
