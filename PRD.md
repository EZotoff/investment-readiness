# VC Brief Analyzer - Product Requirements Document

A sophisticated AI-powered tool that evaluates startup project briefs against venture capital investment criteria and provides actionable investability scores.

**Experience Qualities**:
1. **Professional**: Clean, analytical interface that conveys expertise and trustworthiness
2. **Insightful**: Provides deep, structured analysis that reveals non-obvious patterns and risks
3. **Actionable**: Delivers clear scores and recommendations that guide investment decisions

**Complexity Level**: Light Application (multiple features with basic state)
- Handles PDF upload, AI analysis, and results presentation with persistent scoring history

## Essential Features

### PDF Upload & Processing
- **Functionality**: Drag-and-drop PDF upload with text extraction
- **Purpose**: Enables analysis of project briefs in their native format
- **Trigger**: User drags PDF onto upload zone or clicks to browse
- **Progression**: File selection → upload validation → text extraction → analysis ready
- **Success criteria**: PDF text successfully extracted and displayed for review

### AI-Powered Brief Analysis
- **Functionality**: Comprehensive evaluation across 9 VC criteria using GPT-4
- **Purpose**: Provides objective, structured assessment of investment potential
- **Trigger**: User clicks "Analyze Brief" after PDF upload
- **Progression**: Analysis request → AI processing → structured scoring → detailed insights
- **Success criteria**: Complete scoring across all criteria with specific recommendations

### Interactive Scoring Dashboard
- **Functionality**: Visual breakdown of scores with expandable detailed analysis
- **Purpose**: Allows quick assessment while providing deep-dive capability
- **Trigger**: Analysis completion automatically displays dashboard
- **Progression**: Score overview → category breakdown → detailed insights → action items
- **Success criteria**: Clear visual hierarchy showing overall score and category performance

### Analysis History & Comparison
- **Functionality**: Persistent storage of previous analyses with comparison tools
- **Purpose**: Enables pattern recognition and portfolio-level insights
- **Trigger**: User accesses history tab or completes new analysis
- **Progression**: History view → select comparisons → side-by-side analysis → insights
- **Success criteria**: Historical data persists and enables meaningful comparisons

## Edge Case Handling
- **Corrupted PDFs**: Clear error messaging with suggestions for re-upload or format conversion
- **Non-English briefs**: Detection and graceful handling with language notification
- **Incomplete briefs**: Scoring adjustments and flagging of missing critical sections
- **Large files**: Progress indicators and chunked processing for files over 10MB
- **Network issues**: Offline state management with retry mechanisms

## Design Direction
The design should evoke confidence and analytical rigor - think Goldman Sachs research reports meets modern SaaS. Clean, data-driven aesthetic with sophisticated typography that signals expertise without being intimidating. Minimal interface that lets the analysis shine through.

## Color Selection
Triadic (three equally spaced colors) - Professional blues, warning oranges, and success greens to create a sophisticated analytical dashboard that communicates trust and expertise.

- **Primary Color**: Deep Professional Blue (oklch(0.45 0.15 240)) - conveys trust, expertise, and analytical rigor
- **Secondary Colors**: Neutral Gray (oklch(0.95 0.02 240)) for backgrounds and supporting elements, Dark Text (oklch(0.2 0.02 240)) for primary content
- **Accent Color**: Strategic Orange (oklch(0.65 0.15 45)) for alerts, warnings, and calls-to-action
- **Foreground/Background Pairings**: 
  - Background (Light Gray oklch(0.98 0.01 240)): Dark Text (oklch(0.2 0.02 240)) - Ratio 14.8:1 ✓
  - Primary (Deep Blue oklch(0.45 0.15 240)): White text (oklch(1 0 0)) - Ratio 8.2:1 ✓
  - Accent (Strategic Orange oklch(0.65 0.15 45)): White text (oklch(1 0 0)) - Ratio 4.9:1 ✓
  - Card (Pure White oklch(1 0 0)): Dark Text (oklch(0.2 0.02 240)) - Ratio 15.1:1 ✓

## Font Selection
Typography should convey analytical precision and modern professionalism - Inter for its excellent readability in data-heavy interfaces, with carefully structured hierarchy that guides users through complex information.

- **Typographic Hierarchy**: 
  - H1 (Page Title): Inter Bold/32px/tight letter spacing
  - H2 (Section Headers): Inter Semibold/24px/normal spacing  
  - H3 (Subsection): Inter Medium/18px/normal spacing
  - Body (Analysis Text): Inter Regular/16px/relaxed line height
  - Score Display: Inter Bold/48px/tight spacing
  - Metadata: Inter Regular/14px/muted color

## Animations
Subtle, purposeful animations that reinforce the analytical nature - smooth transitions during analysis phases, gentle score reveals, and professional state changes that build confidence without distraction.

- **Purposeful Meaning**: Motion communicates analytical progression and builds anticipation for results while maintaining professional gravitas
- **Hierarchy of Movement**: Analysis progress gets primary animation focus, score reveals are emphasized, UI transitions are minimal and smooth

## Component Selection
- **Components**: Card for analysis sections, Progress for analysis status, Badge for scores, Accordion for detailed breakdowns, Button for primary actions, Alert for warnings/errors, Separator for visual organization
- **Customizations**: Custom score visualization components, PDF preview component, comparison table component
- **States**: Loading states during analysis, success/warning/error states for scores, hover states revealing additional insights
- **Icon Selection**: Upload (cloud/document), Analysis (brain/chart), Score (star/trophy), Warning (alert-triangle), Success (check-circle)
- **Spacing**: Consistent 4/6/8/12/16px spacing using Tailwind scale for professional density
- **Mobile**: Single-column layout with collapsible sections, touch-friendly score cards, simplified comparison views