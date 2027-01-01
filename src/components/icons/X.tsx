import type React from 'react'
import { Svg, type IconProps } from '@/components/icons/base'

export const X: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  )
}
