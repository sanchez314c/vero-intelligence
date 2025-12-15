# VERO CashCommand-Style Dark Theme Configuration

## Overview

Complete Tailwind CSS theme configuration with dark mode colors matching CashCommand design system.

## Configuration Files

### 1. `tailwind.config.ts`

- **Type**: TypeScript configuration (Type-safe)
- **Dark Mode**: Class-based strategy (default enabled)
- **Custom Colors**: CashCommand-inspired palette
- **Custom Fonts**: Inter (UI), JetBrains Mono (code)
- **Animations**: Fade, slide, scale, pulse, glow effects
- **Box Shadows**: Card shadows and glow effects for dark theme

### 2. `src/styles/globals.css`

- **Tailwind Directives**: Base, components, utilities
- **CSS Variables**: HSL-based color system
- **Custom Scrollbar**: Dark, thin scrollbar styling
- **Selection Highlight**: Mint green (#10b981)
- **Component Classes**: Buttons, inputs, cards, badges
- **Utility Classes**: Animations, scrollbars, gradients

## Color Palette

### Background Colors

```css
--background: #0d1117 /* Very dark background */ --background-secondary: #161b22
  /* Slightly lighter background */;
```

### Surface/Card Colors

```css
--surface: #1c2128 /* Card/surface dark gray */ --surface-secondary: #21262d
  /* Alternate surface */ --surface-hover: #292e36 /* Hover state */;
```

### Border Colors

```css
--border: #30363d /* Subtle borders */ --border-hover: #484f58
  /* Border on hover */;
```

### Primary Accent - Mint/Emerald Green

```css
--primary: #10b981 /* Main accent */ --primary-light: #34d399 /* Light accent */
  --primary-foreground: #ffffff /* Text on primary */;
```

### Text Colors

```css
--text-primary: #f0f6fc /* White text */ --text-secondary: #8b949e
  /* Gray text */ --text-muted: #6e7681 /* More muted */
  --text-disabled: #484f58 /* Disabled state */;
```

### Semantic Colors

```css
--success: #3fb950 /* Green */ --warning: #d29922 /* Amber */ --error: #f85149
  /* Red */ --info: #58a6ff /* Blue */;
```

## Typography

### Font Families

- **Sans Serif**: Inter (UI text)
- **Monospace**: JetBrains Mono (code, technical content)

### Font Sizes

- `2xs`: 0.625rem (10px)
- `xs`: 0.75rem (12px)
- `sm`: 0.875rem (14px)
- `base`: 1rem (16px)
- `lg`: 1.125rem (18px)
- `xl`: 1.25rem (20px)
- `2xl`: 1.5rem (24px)
- `3xl`: 1.875rem (30px)
- `4xl`: 2.25rem (36px)

## Component Classes

### Buttons

- `.btn-primary` - Mint green primary button with glow
- `.btn-secondary` - Dark surface button with border
- `.btn-ghost` - Transparent button with hover effect
- `.btn-success` - Green success button
- `.btn-error` - Red error button
- `.btn-warning` - Amber warning button

### Cards

- `.card-dark` - Dark card with border and shadow
- `.card-dark-hover` - Interactive card with hover effect
- `.glass-card` - Glass morphism card effect

### Inputs

- `.input-dark` - Dark input with focus ring
- `.input-dark-lg` - Large dark input
- `.textarea-dark` - Dark textarea

### Badges

- `.evidence-tier-1` through `.evidence-tier-5` - Evidence quality indicators
- `.severity-critical`, `.severity-high`, `.severity-medium`, `.severity-low`, `.severity-info` - Severity badges

### Navigation

- `.sidebar-item` - Sidebar navigation item
- `.sidebar-item-active` - Active sidebar item with primary accent

## Animations

### Available Animations

- `animate-fade-in` - Fade in (0.2s)
- `animate-fade-out` - Fade out (0.2s)
- `animate-slide-up` - Slide up from bottom (0.3s)
- `animate-slide-down` - Slide down from top (0.3s)
- `animate-slide-in-left` - Slide in from left (0.3s)
- `animate-slide-in-right` - Slide in from right (0.3s)
- `animate-scale-in` - Scale in (0.2s)
- `animate-pulse-slow` - Slow pulse (3s)
- `animate-pulse-glow` - Pulsing glow effect (2s)
- `animate-spin-slow` - Slow spin (3s)

## Box Shadows

### Card Shadows (Dark Mode)

- `shadow-card-sm` - Small card shadow
- `shadow-card` - Default card shadow
- `shadow-card-md` - Medium card shadow
- `shadow-card-lg` - Large card shadow
- `shadow-card-xl` - Extra large card shadow

### Glow Effects

- `shadow-glow-primary` - Mint green glow
- `shadow-glow-primary-lg` - Large mint green glow
- `shadow-glow-success` - Green glow
- `shadow-glow-error` - Red glow
- `shadow-glow-warning` - Amber glow

## Scrollbar Styling

### Custom Scrollbar

- **Width**: 10px (page), 6px (thin variant)
- **Track**: Transparent
- **Thumb**: Dark gray (#30363d)
- **Thumb Hover**: Lighter gray (#484f58)

### Utility Classes

- `.scrollbar-thin` - Thin dark scrollbar
- `.scrollbar-hide` - Hide scrollbar but keep functionality

## Selection Highlighting

- **Background**: Mint green with 30% opacity (rgba(16, 185, 129, 0.3))
- **Text Color**: White (#f0f6fc)

## Usage Examples

### Basic Card

```jsx
<div className="card-dark p-6">
  <h2 className="text-text-primary text-xl font-bold">Card Title</h2>
  <p className="text-text-secondary mt-2">Card content</p>
</div>
```

### Primary Button

```jsx
<button className="btn-primary">Submit Analysis</button>
```

### Input Field

```jsx
<input
  type="text"
  className="input-dark w-full"
  placeholder="Enter hypothesis..."
/>
```

### Evidence Tier Badge

```jsx
<span className="evidence-tier-1">Tier 1: Peer-reviewed</span>
```

### Animated Content

```jsx
<div className="animate-slide-up">
  <p>This content slides up on mount</p>
</div>
```

## Integration

### Layout Setup

The root layout (`src/app/layout.tsx`) includes:

- Dark mode class on `<html>` element
- Custom font variables (Inter, JetBrains Mono)
- Background color applied to `<body>`
- Global styles import from `src/styles/globals.css`

### Theme Color (Viewport)

- **Light Mode**: #f0f6fc
- **Dark Mode**: #0d1117 (default)

## VERO-Specific Features

### Evidence Quality Tiers

5-tier system with color-coded badges for evidence quality assessment.

### Pattern Severity Levels

5-level severity system (critical, high, medium, low, info) for pattern recognition alerts.

## Development

### Build Process

1. Tailwind processes `tailwind.config.ts`
2. Scans all files in `content` array
3. Generates optimized CSS based on used classes
4. PostCSS processes final output

### Files Modified

- Created: `tailwind.config.ts`
- Created: `src/styles/globals.css`
- Updated: `src/app/layout.tsx` (import path, theme colors, body class)
- Archived: Legacy `tailwind.config.js` and `src/app/globals.css`

## Browser Support

- Modern browsers with CSS Variables support
- Dark mode via class strategy (user/system preference)
- Graceful degradation for older browsers
- Reduced motion support for accessibility

---

**Master Control**: Theme optimization complete. Dark theme materialized with CashCommand design system.
