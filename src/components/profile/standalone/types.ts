import type { ProfileExperience, ProfileEducation, ContactLink, ProfileView, Appearance, ProjectItem } from '@/lib/portfolio'

export type { ProfileExperience, ProfileEducation, ContactLink, ProjectItem } from '@/lib/portfolio'

export interface ProfileFormState {
  username: string
  displayName: string
  professionalTitle: string
  location: string
  bio: string
  avatarUrl: string
  skills: string[]
  experience: ProfileExperience[]
  education: ProfileEducation[]
  projects: ProjectItem[]
  contactLinks: ContactLink[]
  appearance: Appearance | null
}

export function profileToState(profile: ProfileView): ProfileFormState {
  return {
    username: profile.username ?? '',
    displayName: profile.displayName ?? '',
    professionalTitle: profile.professionalTitle ?? '',
    location: profile.location ?? '',
    bio: profile.bio ?? '',
    avatarUrl: profile.avatarUrl ?? '',
    skills: profile.skills ?? [],
    experience: profile.experience ?? [],
    education: profile.education ?? [],
    projects: profile.projects ?? [],
    contactLinks: profile.contactLinks ?? [],
    appearance: profile.appearance ?? null,
  }
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'
