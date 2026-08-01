import type { AiInput, AiOutput, AiProvider } from './types'

const mockCaptions: Record<string, string[]> = {
  instagram: [
    'Stop scrolling. Start {action}.',
    'Your {audience} needs this. Here is why.',
    'The secret to {industry} success? {insight}',
    'Drop a ❤️ if you agree that {insight}',
    'This one tip changed everything for {audience}',
  ],
  facebook: [
    'We asked {audience} what they thought about {topic}. The results surprised us.',
    'Here is a simple {industry} hack that saves hours.',
    'Have you tried {action} yet? Here is how it works.',
    'Your {audience} will thank you for this.',
    'The ultimate guide to {topic} in 2025',
  ],
  linkedin: [
    'I have been thinking about {insight}. Here is my take.',
    '3 things I learned about {industry} this week:',
    'The {industry} landscape is changing. Here is what you need to know.',
    'Why {insight} matters more than ever.',
    'A thread on {topic} for {audience}:',
  ],
  tiktok: [
    'POV: You just discovered the secret to {action}',
    'How to {action} in 30 seconds flat.',
    'Wait for it... the best {industry} hack of 2025',
    'This is why your {topic} is not working.',
    'Watch this before you {action}.',
  ],
  x: [
    'hot take: {insight}',
    'unpopular opinion in {industry}: {insight}',
    '{audience} will love this thread about {topic}',
    'Tip: {action} changed everything for me.',
    'controversial but true: {insight}',
  ],
  threads: [
    'thinking about {insight} today.',
    'anyone else wish {topic} was easier? asking for {audience}',
    'just tried {action} and wow.',
    'hot take on {industry}: {insight}',
    'your weekly reminder that {insight}',
  ],
}

const defaultCaptions = [
  'Transform your {industry} workflow with this simple {action} strategy.',
  'The one thing {audience} wishes they knew sooner.',
  'Here is what nobody tells you about {topic}.',
  'Actionable {industry} advice: {insight}',
  'Your {audience} deserves better. Start with {action}.',
]

const hooks = [
  'The surprising truth about {topic}',
  'Why {audience} is switching to {action}',
  'What happens when you {action} for 30 days',
  'The {industry} secret they do not want you to know',
  'How I {action} and doubled my results',
  'Everything you know about {topic} is wrong',
  'The #1 mistake {audience} makes',
  'Why {insight} is the future of {industry}',
  'I tried {action} for a week. Here is what happened.',
  'Stop {action} the wrong way. Do this instead.',
]

const hashtags = [
  '#marketing', '#socialmedia', '#growth', '#tips', '#strategy',
  '#contentcreation', '#digitalmarketing', '#branding', '#business', '#entrepreneur',
  '#smallbusiness', '#startup', '#innovation', '#success', '#motivation',
  '#goals', '#productivity', '#creativity', '#trending', '#viral',
]

const genericActions = ['create', 'optimize', 'scale', 'engage']
const genericInsights = ['consistency beats perfection', 'quality over quantity', 'engagement is the new currency']

interface ContextValues {
  brand: string
  industry: string
  audience: string
  goal: string
  tone: string
}

function parseBrandContext(context: string): ContextValues {
  const vals: ContextValues = { brand: '', industry: '', audience: '', goal: '', tone: '' }
  if (!context) return vals
  const lines = context.split('\n')
  for (const line of lines) {
    const [key, ...rest] = line.split(':')
    const value = rest.join(':').trim()
    const k = key.trim().toLowerCase()
    if (k === 'brand') vals.brand = value
    if (k === 'industry') vals.industry = value
    if (k === 'audience') vals.audience = value
    if (k === 'goal') vals.goal = value
    if (k === 'tone') vals.tone = value
  }
  return vals
}

function fillTemplate(template: string, context: ContextValues, topic: string, action: string): string {
  return template
    .replace('{action}', action)
    .replace('{audience}', context.audience || 'your audience')
    .replace('{industry}', context.industry || 'your industry')
    .replace('{insight}', context.goal || genericInsights[Math.floor(Math.random() * genericInsights.length)])
    .replace('{topic}', topic)
}

function pickRandom(arr: string[], count: number): string[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

export class MockAiProvider implements AiProvider {
  async generate(input: AiInput): Promise<AiOutput> {
    const start = Date.now()

    const context = parseBrandContext(input.brandContext)
    const topic = input.title || context.brand || input.platform
    const platformCaptions = mockCaptions[input.platform] || defaultCaptions

    await new Promise((r) => setTimeout(r, 600 + Math.random() * 400))

    let suggestions: string[] = []

    switch (input.actionType) {
      case 'caption': {
        const action = pickRandom(genericActions, 1)[0]
        suggestions = pickRandom(platformCaptions, 3).map((t) => {
          const filled = fillTemplate(t, context, topic, action)
          return input.contentDraft ? `${input.contentDraft.trim()}\n\n${filled}` : filled
        })
        break
      }
      case 'hook': {
        const action = pickRandom(genericActions, 1)[0]
        suggestions = pickRandom(hooks, 3).map((t) =>
          fillTemplate(t, context, topic, action),
        )
        break
      }
      case 'hashtags': {
        const industryTag = context.industry ? `#${context.industry.replace(/\s+/g, '')}` : ''
        const platformTag = `#${input.platform}Tips`
        const tags = industryTag ? [industryTag, platformTag, ...pickRandom(hashtags, 18)] : [platformTag, ...pickRandom(hashtags, 19)]
        suggestions = tags
        break
      }
      case 'improve': {
        const original = input.contentDraft || input.title || 'your post'
        suggestions = [
          `✨ **Polished:** ${original}\n\nThis version is punchier and more direct.`,
          `📝 **Expanded:** ${original}\n\nAdd value by elaborating on your key point with an example or statistic.`,
          `🎯 **Focused:** ${original}\n\nTighten the message to one clear takeaway for your audience.`,
        ]
        break
      }
      case 'strategy': {
        const original = input.contentDraft?.trim() || input.title || 'محتوى استراتيجيتك'
        const actionLabel = input.title || 'تحسين'
        suggestions = [
          `${actionLabel}:\n\n${original}\n\n(نسخة مقترحة بالعربية — قم بمراجعتها وتعديلها لتناسب صوت علامتك التجارية)`,
          `اقتراح آخر:\n\n- ركز على نقطة أساسية واحدة في كل فقرة.\n- أضف أرقاماً وإحصائيات تدعم الأفكار.\n- أنهِ القسم بخلاصة قابلة للتنفيذ.`,
          `نصيحة للصياغة العربية:\n\nاستخدم جمل قصيرة، وفعالة، مع تنويع بين الفصحى المبسطة والمصطلحات التسويقية الشائعة.`,
        ]
        break
      }
    }

    return {
      suggestions,
      model: 'mock-v1',
      latencyMs: Date.now() - start,
    }
  }
}
