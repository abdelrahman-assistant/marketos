'use client'
import { useFCM } from '@/lib/hooks/useFCM'

export function FcmInitializer() {
  useFCM()
  return null
}
