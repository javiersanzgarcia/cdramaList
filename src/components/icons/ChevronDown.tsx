import type React from 'react'
import { Svg, type IconProps } from '@/components/icons/base'

export const ChevronDown: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="m5 9 7 7 7-7" />
    </Svg>
  )
}
