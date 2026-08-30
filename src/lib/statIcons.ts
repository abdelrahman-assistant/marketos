export const STAT_ICON_FA: Record<string, string> = {
  users: 'fas fa-users',
  briefcase: 'fas fa-briefcase',
  star: 'fas fa-star',
  award: 'fas fa-award',
  globe: 'fas fa-globe',
  rocket: 'fas fa-rocket',
  lightbulb: 'fas fa-lightbulb',
  project: 'fas fa-project-diagram',
  trophy: 'fas fa-trophy',
  medal: 'fas fa-medal',
  trending: 'fas fa-chart-line',
  target: 'fas fa-bullseye',
  heart: 'fas fa-heart',
  zap: 'fas fa-bolt',
  handshake: 'fas fa-handshake',
  camera: 'fas fa-camera',
}

export function statFaClass(key?: string): string {
  return (key && STAT_ICON_FA[key]) || 'fas fa-chart-bar'
}
