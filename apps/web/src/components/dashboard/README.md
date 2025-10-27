# Dashboard Components

CashCommand-inspired dashboard components for VERO Intelligence platform with dark theme and mint-green accents.

## Components

### 1. Dashboard

Main dashboard page component with complete layout.

**Features:**

- Header with title and current date
- 4 summary stat cards (Active Cases, Evidence Items, Open Hypotheses, Confidence Score)
- Quick action buttons
- Recent cases widget
- Recent activity feed

**Usage:**

```tsx
import { Dashboard } from "@/components/dashboard";

export default function DashboardPage() {
  return <Dashboard />;
}
```

### 2. StatCard

Reusable stat card component for displaying metrics.

**Props:**

- `label` (string): Card label text
- `value` (string | number): Main value to display
- `subtitle` (string, optional): Additional subtitle text
- `trend` (object, optional): Trend indicator with value and direction
  - `value` (number): Percentage value
  - `direction` ('up' | 'down'): Trend direction
- `icon` (LucideIcon): Icon component from lucide-react
- `iconClassName` (string, optional): Custom icon color classes
- `valueClassName` (string, optional): Custom value color classes
- `delay` (number, optional): Animation delay
- `className` (string, optional): Additional CSS classes

**Example:**

```tsx
import { StatCard } from '@/components/dashboard';
import { FolderKanban } from 'lucide-react';

<StatCard
  label="Active Cases"
  value={12}
  icon={FolderKanban}
  iconClassName="text-[#8b949e]"
  valueClassName="text-white"
  delay={0}
/>

<StatCard
  label="Evidence Items"
  value={247}
  trend={{ value: 18, direction: 'up' }}
  icon={FileSearch}
  valueClassName="text-emerald-400"
  delay={0.1}
/>
```

### 3. RecentActivity

Activity feed widget showing recent actions.

**Features:**

- Scrollable list of activities
- Icon-based activity types
- Timestamps
- Hover effects
- Activity indicators

**Usage:**

```tsx
import { RecentActivity } from "@/components/dashboard";

<RecentActivity />;
```

### 4. QuickActions

Quick action buttons for common tasks.

**Features:**

- Primary and secondary action variants
- Icon-based buttons
- Hover animations and effects
- Descriptions for each action

**Usage:**

```tsx
import { QuickActions } from "@/components/dashboard";

<QuickActions />;
```

## Styling

### Color Scheme

- **Background:** `#1c2128` (cards), `#0d1117` (page)
- **Border:** `#30363d` (default), `#484f58` (hover)
- **Text:** `white` (primary), `#8b949e` (secondary/muted)
- **Accent:** `emerald-400` (mint-green for highlights and interactive elements)

### Typography

- **Headings:** Bold, white text
- **Body:** Regular, muted gray text (`#8b949e`)
- **Values:** Large, bold, white or emerald-400

### Effects

- Smooth transitions on hover
- Border glow effects
- Subtle scale animations
- Emerald-tinted hover states

## Layout Structure

```
Dashboard
├── Header (title + date)
├── Stat Cards (4 columns on desktop)
│   ├── Active Cases
│   ├── Evidence Items (with trend)
│   ├── Open Hypotheses
│   └── Confidence Score (with trend)
├── Quick Actions (4 buttons)
└── Grid Layout (3 columns)
    ├── Main Content (2 columns)
    │   └── Recent Cases widget
    └── Recent Activity (1 column)
```

## Responsive Design

- **Mobile:** Single column layout
- **Tablet:** 2 columns for stat cards
- **Desktop:** 4 columns for stat cards, 3-column main layout

## Dependencies

- React 18
- Framer Motion (animations)
- Lucide React (icons)
- date-fns (date formatting)
- clsx (conditional classes)
- Tailwind CSS

## Customization

To customize the dashboard:

1. **Update stat cards:** Modify the values in `Dashboard.tsx`
2. **Change colors:** Update the hex values in component classes
3. **Add widgets:** Insert new components in the grid layout
4. **Modify actions:** Update the `quickActions` array in `QuickActions.tsx`
5. **Update activities:** Modify `mockActivities` in `RecentActivity.tsx`

## Integration

These components can be integrated into:

- Next.js App Router: Use directly in `app/dashboard/page.tsx`
- Next.js Pages Router: Import into `pages/dashboard.tsx`
- Standalone React: Import and use in any React application

## Example Integration (App Router)

```tsx
// apps/web/src/app/dashboard/page.tsx
import { Dashboard } from "@/components/dashboard";

export const metadata = {
  title: "Dashboard - VERO Intelligence",
  description: "Investigation dashboard",
};

export default function DashboardPage() {
  return <Dashboard />;
}
```
