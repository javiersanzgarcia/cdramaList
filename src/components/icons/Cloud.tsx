import type React from 'react'
import { Svg, type IconProps } from '@/components/icons/base'

export const Cloud: React.FC<IconProps> = (props) => {
  return (
    <Svg {...props}>
      <path d="M7 18.5a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.8 8.6 4 4 0 0 1 17 18.5H7Z" />
    </Svg>
  )
}
