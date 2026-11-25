import type { ElementType } from 'react'

export interface FeatureItem {
  title: string
  body: string
  icon: ElementType
}

export interface RoleItem {
  title: string
  body: string
  icon: ElementType
}

export interface StepItem {
  n: string
  title: string
  body: string
  icon: ElementType
}

export interface NavLink {
  href: string
  label: string
}
