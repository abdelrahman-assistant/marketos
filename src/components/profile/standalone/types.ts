import type { ProfileExperience, ProfileEducation, ContactLink, ProfileView, Appearance, ProjectItem } from '@/lib/portfolio'
import { toLString, toLStringArray, type Lang, type LString } from './i18n'

export type { ProfileExperience, ProfileEducation, ContactLink, ProjectItem } from '@/lib/portfolio'

export interface ProfileFormState {
  username: string
  displayName: LString
  professionalTitle: LString
  location: LString
  bio: LString
  avatarUrl: string
  skills: { ar: string[]; en: string[] }
  experience: ProfileExperience[]
  education: ProfileEducation[]
  projects: ProjectItem[]
  contactLinks: ContactLink[]
  appearance: Appearance | null
}

export function profileToState(profile: ProfileView): ProfileFormState {
  const loc = profile.localized
  const scalar = (k: 'displayName' | 'professionalTitle' | 'bio' | 'location'): LString => {
    const v = loc?.[k] as Partial<LString> | undefined
    return {
      ar: v?.ar ?? profile[k] ?? '',
      en: v?.en ?? '',
    }
  }
  return {
    username: profile.username ?? '',
    displayName: scalar('displayName'),
    professionalTitle: scalar('professionalTitle'),
    location: scalar('location'),
    bio: scalar('bio'),
    avatarUrl: profile.avatarUrl ?? '',
    skills: loc?.skills ?? toLStringArray(profile.skills),
    experience: (profile.experience ?? []).map((e) => ({ ...e })),
    education: (profile.education ?? []).map((e) => ({ ...e })),
    projects: (profile.projects ?? []).map((p) => ({ ...p })),
    contactLinks: profile.contactLinks ?? [],
    appearance: profile.appearance ?? null,
  }
}

export { toLString, toLStringArray }
export type { Lang, LString }

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'
