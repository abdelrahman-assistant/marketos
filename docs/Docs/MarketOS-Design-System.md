# MarketOS Design System
## Version 1.0
### Brand Identity

> MarketOS is not another dashboard.
> It is the operating system for marketers.

The design language should communicate:

- Calm
- Organized
- Professional
- Creative
- Modern
- Premium
- Easy to use for long working sessions

---

# Design Principles

## 1. Calm before Color

The interface should never feel loud.

Color is used only to guide attention.

The UI should feel similar to:

- Notion
- Linear
- Raycast
- Arc Browser
- Stripe Dashboard

Lots of whitespace.
Soft backgrounds.
Minimal borders.
Gentle shadows.

---

## 2. Warm Workspace

Pure white (#FFFFFF) is forbidden.

Marketing teams spend hours inside the product.

Warm backgrounds reduce eye fatigue.

The workspace should feel like premium paper.

---

## 3. Cards First

Everything is a card.

Strategy

Campaign

Calendar

Task

Analytics

AI

Files

Everything lives inside cards.

Rounded.

Soft.

Floating.

---

## 4. Premium Simplicity

Avoid gradients everywhere.

Avoid colorful dashboards.

One primary color.

One accent.

Everything else neutral.

---

# Light Theme

## Background

Page Background

```css
#F7F4EE
```

Warm ivory.

Never pure white.

---

Surface

```css
#FFFDF8
```

Cards.

Panels.

Dialogs.

---

Secondary Surface

```css
#F2EEE7
```

Sidebar.

Inputs.

Hover containers.

---

Hover

```css
#ECE6DD
```

---

Border

```css
#E5DDD1
```

Very soft.

Never dark gray.

---

Primary Brand

```css
#0F766E
```

Deep Teal

Used for:

- Buttons
- Links
- Active navigation
- Selected states

---

Primary Hover

```css
#115E59
```

---

Primary Light

```css
#D7F5F0
```

Selection

Badges

Focus

---

Accent

```css
#D97706
```

Warm Amber

Used sparingly.

Notifications.

Highlights.

AI.

---

Text Primary

```css
#1D1D1B
```

---

Text Secondary

```css
#5F5B55
```

---

Muted Text

```css
#8C867D
```

---

Success

```css
#16A34A
```

---

Warning

```css
#F59E0B
```

---

Danger

```css
#DC2626
```

---

Info

```css
#0EA5E9
```

---

# Dark Theme

Dark mode should NOT be black.

It should feel like:

Luxury.

Focus.

Cinema.

---

Background

```css
#15181C
```

---

Surface

```css
#1D2126
```

---

Secondary Surface

```css
#252A31
```

---

Hover

```css
#2F353D
```

---

Border

```css
#363C45
```

---

Primary

```css
#2DD4BF
```

---

Primary Hover

```css
#14B8A6
```

---

Primary Surface

```css
rgba(45,212,191,.12)
```

---

Accent

```css
#FBBF24
```

---

Text Primary

```css
#F5F5F4
```

---

Text Secondary

```css
#D6D3D1
```

---

Muted Text

```css
#A8A29E
```

---

Success

```css
#4ADE80
```

---

Warning

```css
#FBBF24
```

---

Danger

```css
#F87171
```

---

Info

```css
#38BDF8
```

---

# Typography

Primary Font

Inter

Fallback

```css
Inter,
SF Pro Display,
Segoe UI,
sans-serif
```

---

Font Weights

300

400

500

600

700

---

Scale

Display

48

Heading 1

36

Heading 2

30

Heading 3

24

Title

20

Body

16

Small

14

Caption

12

---

# Radius

Small

```css
10px
```

Medium

```css
16px
```

Large

```css
22px
```

Modal

```css
28px
```

Full

```css
999px
```

---

# Shadows

Small

```css
0 2px 8px rgba(0,0,0,.04)
```

Medium

```css
0 10px 30px rgba(0,0,0,.08)
```

Large

```css
0 24px 60px rgba(0,0,0,.12)
```

Dark Mode

```css
0 20px 50px rgba(0,0,0,.45)
```

---

# Spacing

Base Unit

```css
8px
```

Scale

4

8

12

16

20

24

32

40

48

64

80

---

# Buttons

Primary

Filled Teal

White text

---

Secondary

Soft Surface

Dark Text

Border

---

Ghost

Transparent

Hover Surface

---

Danger

Soft Red

---

# Inputs

Height

48px

Radius

14px

Background

Surface

Border

Soft Border

Focus

2px Primary Ring

Placeholder

Muted Text

---

# Sidebar

Width

280px

Warm surface

Minimal icons

Large spacing

Active item

Primary background

White text

---

# Cards

Padding

24px

Radius

20px

Soft shadow

Warm background

Never use borders unless necessary.

---

# Calendar

Background

Warm Surface

Today

Primary Filled Pill

Weekend

Subtle Surface

Cards

Rounded

Soft Shadow

Platform Accent

Status Badge

Minimal Color

---

# AI Components

AI elements always use

Amber Accent

Never Teal.

Reason:

Differentiate intelligence from navigation.

---

# Charts

Very little color.

One main series.

Muted grids.

Rounded bars.

Soft animations.

---

# Motion

Fast

150ms

Normal

250ms

Slow

350ms

Use:

ease-out

Avoid:

bounce

elastic

---

# Icons

Lucide Icons

Stroke

2px

Rounded

20px default

---

# Accessibility

Minimum contrast

AA

Keyboard navigation

Required

Visible focus ring

Required

Reduced motion

Supported

---

# Overall Feeling

When someone opens MarketOS they should think:

"This feels calmer than Notion."

"It feels more premium than ClickUp."

"It feels easier than Monday."

"It feels built specifically for marketers."

The interface should disappear.

The work should become the focus.