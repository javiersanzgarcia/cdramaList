import type React from 'react'
import { Svg, type IconProps } from '@/components/icons/base'

export const Sparkles: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z" />
      <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" />
    </Svg>
  )
}
