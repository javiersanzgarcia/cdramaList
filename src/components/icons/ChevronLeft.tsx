import type React from 'react'
import { Svg, type IconProps } from '@/components/icons/base'

export const ChevronLeft: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="m15 5-7 7 7 7" />
    </Svg>
  )
}
