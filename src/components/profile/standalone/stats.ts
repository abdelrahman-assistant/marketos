import {
  Users,
  Briefcase,
  Star,
  Award,
  Globe,
  Rocket,
  Lightbulb,
  Code,
  Trophy,
  Medal,
  TrendingUp,
  Target,
  Heart,
  Zap,
  Handshake,
  Camera,
  BarChart3,
  type LucideIcon,
} from 'lucide-react'
import { STAT_ICON_FA } from '@/lib/statIcons'

export interface StatIconOption {
  key: string
  label: string
  lucide: LucideIcon
}

export const STAT_ICONS: StatIconOption[] = [
  { key: 'users', label: 'عملاء', lucide: Users },
  { key: 'briefcase', label: 'خبرة', lucide: Briefcase },
  { key: 'star', label: 'تقييم', lucide: Star },
  { key: 'award', label: 'جوائز', lucide: Award },
  { key: 'globe', label: 'دول', lucide: Globe },
  { key: 'rocket', label: 'إطلاق', lucide: Rocket },
  { key: 'lightbulb', label: 'أفكار', lucide: Lightbulb },
  { key: 'project', label: 'مشاريع', lucide: Code },
  { key: 'trophy', label: 'إنجازات', lucide: Trophy },
  { key: 'medal', label: 'ميداليات', lucide: Medal },
  { key: 'trending', label: 'نمو', lucide: TrendingUp },
  { key: 'target', label: 'أهداف', lucide: Target },
  { key: 'heart', label: 'إعجابات', lucide: Heart },
  { key: 'zap', label: 'سرعة', lucide: Zap },
  { key: 'handshake', label: 'شراكات', lucide: Handshake },
  { key: 'camera', label: 'وسائط', lucide: Camera },
]

export function statLucide(key?: string): LucideIcon {
  return STAT_ICONS.find((i) => i.key === key)?.lucide ?? BarChart3
}

export { STAT_ICON_FA }
