# MindGate — AI-Powered Intentional Screen Time App

## Complete Technical Specification & Build Prompt

---

## 1. PROJECT OVERVIEW

### What Is MindGate?

MindGate is an Android app that replaces dumb screen time limits with intentional, AI-guided access control. Instead of fixed timers that users mindlessly dismiss, MindGate intercepts app launches and asks the user to explain *why* they want to use that app. An LLM (Claude) evaluates the purpose, grants or suggests reconsideration, and assigns a context-appropriate time limit.

### Core Philosophy

- The app is a **reflective tool**, not a punisher. It's designed to build self-awareness about digital habits.
- The AI should be warm, non-judgmental, and curious — not authoritarian.
- The user is always in control. They can override the AI's suggestion, but the friction of explaining intent is itself the intervention.

### Target User

College students and young adults who struggle with compulsive app usage (especially social media), want to be more intentional about their phone time, and have tried traditional screen time tools that didn't work because they just tap through limits without thinking.

### Hackathon Context

This is being built for the Claude Hackathon (Spring 2026, Indiana University) under **Track 2: Neuroscience & Mental Health**. The project will be judged on:
- **Impact Potential (25 pts)**: Real problem, specific population, clear benefit
- **Technical Execution (30 pts)**: Working prototype, purposeful AI usage
- **Ethical Alignment (25 pts)**: Empowers users, considers harms, has safeguards
- **Presentation (20 pts)**: Clear demo video explaining problem, solution, impact

---

## 2. TECH STACK

| Layer | Technology |
|-------|-----------|
| Framework | React Native (latest stable) |
| Native Module | Kotlin (for Android Accessibility Service) |
| AI Backend | Claude API (claude-sonnet-4-20250514) via direct HTTPS calls |
| State Management | React Context + AsyncStorage for persistence |
| UI | React Native built-in components + custom styling |
| Build Tool | Android Studio + Metro bundler |

### Why React Native + Native Module?

- Team has React/JS experience — React Native lets them be productive immediately
- The accessibility service MUST be native Android (no JS equivalent exists)
- The native module is small (~100 lines of Kotlin) and communicates with JS via React Native Bridge
- All UI, API calls, and logic live in familiar JS/React code

---

## 3. APP ARCHITECTURE

```
┌─────────────────────────────────────────────────┐
│                  REACT NATIVE LAYER              │
│                                                   │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────┐ │
│  │  Overlay UI  │  │ Claude API   │  │ Settings│ │
│  │  (Chat +     │  │ Integration  │  │ & App   │ │
│  │   Timer)     │  │ (Intent      │  │ Picker  │ │
│  │             │  │  Evaluation)  │  │         │ │
│  └──────┬──────┘  └──────┬───────┘  └────┬────┘ │
│         │                │                │      │
│         └────────┬───────┘                │      │
│                  │                        │      │
│         ┌────────▼────────┐   ┌──────────▼────┐ │
│         │  App Session    │   │  Managed App  │ │
│         │  Manager        │   │  List Store   │ │
│         │  (Timer logic,  │   │  (AsyncStorage│ │
│         │   usage logs)   │   │   persistence)│ │
│         └────────┬────────┘   └───────────────┘ │
│                  │                                │
├──────────────────┼────────────────────────────────┤
│    NATIVE BRIDGE │                                │
├──────────────────┼────────────────────────────────┤
│                  │          NATIVE KOTLIN LAYER   │
│         ┌────────▼────────────┐                   │
│         │  Accessibility      │                   │
│         │  Service            │                   │
│         │  - Detects app      │                   │
│         │    launches         │                   │
│         │  - Sends package    │                   │
│         │    name to JS       │                   │
│         │  - Receives         │                   │
│         │    block/allow      │                   │
│         └─────────────────────┘                   │
└─────────────────────────────────────────────────┘
```

---

## 4. DETAILED FEATURE SPECIFICATION

### 4.1 Onboarding Flow

**Screen 1: Welcome**
- App name, tagline: "Use your phone with intention"
- Brief explanation: "MindGate doesn't block your apps. It asks you one simple question before you open them: Why?"
- "Get Started" button

**Screen 2: Select Apps to Manage**
- Display a list of installed apps (fetched via native module using PackageManager)
- User selects which apps they want MindGate to monitor (checkboxes)
- Common preselections suggested: Instagram, TikTok, X/Twitter, YouTube, Reddit, Snapchat
- User can add/remove apps later in settings

**Screen 3: Permissions**
- Guide user to enable the Accessibility Service (required — must navigate to system Settings > Accessibility > MindGate)
- Guide user to grant "Display Over Other Apps" permission (SYSTEM_ALERT_WINDOW)
- Guide user to grant "Usage Stats Access" (for tracking time spent)
- Clear explanation of WHY each permission is needed
- Cannot proceed without these permissions

**Screen 4: Set Your Intention**
- Optional: User writes a brief personal note about why they want to be more intentional (e.g., "I want to spend less time doom-scrolling and more time on my coursework")
- This context is included in Claude API calls to personalize responses
- Can skip this step

### 4.2 The Core Interception Flow

This is the main feature. Here's the exact sequence:

```
User taps Instagram
       │
       ▼
Accessibility Service detects: "com.instagram.android" launched
       │
       ▼
Is this app in the managed list?
       │
  NO ──┤── YES
  │         │
  ▼         ▼
Allow    Show MindGate Overlay (full screen, on top of Instagram)
  app         │
              ▼
        "You're about to open Instagram.
         What do you want to do there?"
              │
              ▼
        User types their purpose
        (e.g., "I need to check a DM from my group project partner")
              │
              ▼
        Send to Claude API for evaluation
              │
              ▼
        Claude responds with:
        - Assessment of the intent (purposeful vs. passive)
        - Suggested time limit
        - A brief, warm reflection
              │
              ▼
        Show Claude's response + time limit
        [Start Session]  [I'll skip this for now]
              │                    │
              ▼                    ▼
        Dismiss overlay,      Return user
        start countdown       to home screen
        timer
              │
              ▼
        Timer expires → Show overlay again:
        "Your 5 minutes are up. Did you accomplish what you came for?"
        [Yes, I'm done]  [I need more time → explain why]
```

### 4.3 Claude API Integration — Intent Evaluation

**API Call Structure:**

```javascript
const evaluateIntent = async (appName, userPurpose, userContext) => {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 300,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `App: ${appName}\nUser's stated purpose: "${userPurpose}"\nUser context: ${userContext}\nTime of day: ${new Date().toLocaleTimeString()}\nDay: ${new Date().toLocaleDateString('en-US', { weekday: 'long' })}`
        }
      ]
    })
  });

  const data = await response.json();
  return JSON.parse(data.content[0].text);
};
```

**System Prompt for Claude:**

```
You are MindGate's reflection companion. Your role is to help users be intentional about their screen time — not to judge, restrict, or lecture them.

When a user tells you why they want to open an app, respond with a JSON object containing these fields:

{
  "assessment": "purposeful" | "passive" | "mixed",
  "suggested_minutes": <number between 2 and 60>,
  "reflection": "<A single warm, brief sentence — max 15 words. Be curious, not preachy.>",
  "reasoning": "<One sentence explaining your time suggestion>"
}

Guidelines for assessment:
- "purposeful": The user has a specific task or goal (checking a specific message, posting something they created, looking up specific information). Give them the time they need.
- "passive": The user's intent is vague or consumption-oriented ("just want to scroll," "bored," "nothing specific"). Don't deny access, but suggest a shorter window and gently reflect.
- "mixed": The user has a real purpose but it's likely to lead to extended browsing (e.g., "check notifications" often becomes 30 min of scrolling). Acknowledge both sides.

Guidelines for time suggestions:
- Specific task (reply to a message, post a photo): 3-5 minutes
- Moderate task (browse a specific topic, check multiple messages): 8-15 minutes
- Open-ended but purposeful (research, content creation): 20-40 minutes
- Passive/vague intent: 5-10 minutes (enough to satisfy the urge without a full rabbit hole)

Tone rules:
- NEVER be preachy, disappointed, or condescending
- NEVER say things like "Are you sure?" or "Maybe you should..."
- Be warm, curious, sometimes gently playful
- Think of yourself as a thoughtful friend, not a parent
- If someone says "I'm bored" — that's valid. Don't moralize about it.

Examples of good reflections:
- "Sounds like a quick in-and-out — you got this."
- "Boredom check! Let's see if 5 minutes does the trick."
- "Group project DMs — totally legit."
- "Late-night scroll energy detected. No judgment, just awareness."

IMPORTANT: Always respond with valid JSON only. No markdown, no extra text.
```

### 4.4 Timer & Session Management

```javascript
// Session object structure
const session = {
  id: uuid(),
  appPackageName: 'com.instagram.android',
  appDisplayName: 'Instagram',
  userPurpose: 'Check DM from project partner',
  assessment: 'purposeful',
  suggestedMinutes: 5,
  acceptedMinutes: 5, // might differ if user adjusts
  startTime: Date.now(),
  endTime: null,
  completed: false, // did the user finish before timer?
  extended: false, // did the user ask for more time?
  extensionReason: null,
};
```

**Timer behavior:**
- Countdown runs even if user switches between apps
- At 1 minute remaining: subtle notification "1 minute left on Instagram"
- At 0 minutes: full overlay appears again with session summary
- User can end early (positive reinforcement: "Nice — finished with time to spare!")
- User can request extension (must explain why, Claude evaluates again)
- Maximum of 2 extensions per session to prevent infinite loops

### 4.5 The Reflection Dashboard (Secondary Feature)

A simple screen showing the user's patterns:

- **Today's summary**: Apps opened, total managed screen time, purposes given
- **Weekly view**: Simple bar chart of daily managed screen time
- **Intent breakdown**: Pie chart showing purposeful vs. passive vs. mixed sessions
- **Streak**: "You've been using MindGate for X days"
- **Insight**: One AI-generated weekly reflection based on patterns (e.g., "You tend to open TikTok most when you're between classes. That boredom-to-scroll pattern showed up 6 times this week.")

Data is stored locally using AsyncStorage. No data leaves the device except the individual intent evaluations sent to Claude's API.

### 4.6 Settings Screen

- **Managed Apps**: Add/remove apps from the monitored list
- **Personal Context**: Edit the personal intention note from onboarding
- **Override Mode**: "Pause MindGate for 1 hour" (for when you genuinely need unrestricted access — records that it was used but doesn't judge)
- **Strictness Level**: 
  - Gentle: AI always grants access, just reflects
  - Balanced (default): AI suggests reconsidering for very passive intents
  - Focused: AI is more conservative with time suggestions
- **Data**: View/export/delete all logged sessions
- **API Key**: Input field for Claude API key

---

## 5. NATIVE KOTLIN MODULE — ACCESSIBILITY SERVICE

### 5.1 AccessibilityService (MindGateAccessibilityService.kt)

```kotlin
package com.mindgate

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.view.accessibility.AccessibilityEvent
import com.facebook.react.bridge.ReactContext
import com.facebook.react.modules.core.DeviceEventManagerModule

class MindGateAccessibilityService : AccessibilityService() {

    companion object {
        var reactContext: ReactContext? = null
        var managedPackages: Set<String> = emptySet()
        var isSessionActive: Boolean = false
    }

    override fun onServiceConnected() {
        val info = AccessibilityServiceInfo().apply {
            eventTypes = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
            feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC
            flags = AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS
            notificationTimeout = 100
        }
        serviceInfo = info
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event?.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            val packageName = event.packageName?.toString() ?: return

            // Don't intercept our own app or system UI
            if (packageName == "com.mindgate" ||
                packageName == "com.android.systemui" ||
                packageName == "com.android.launcher3" ||
                packageName.startsWith("com.android.launcher")) {
                return
            }

            // Check if this app is in the managed list and no active session
            if (managedPackages.contains(packageName) && !isSessionActive) {
                // Send event to React Native
                sendEventToJS(packageName)
            }
        }
    }

    private fun sendEventToJS(packageName: String) {
        reactContext?.let { context ->
            context
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("onManagedAppLaunched", packageName)
        }
    }

    override fun onInterrupt() {}
}
```

### 5.2 Native Module Bridge (MindGateModule.kt)

```kotlin
package com.mindgate

import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import com.facebook.react.bridge.*

class MindGateModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName() = "MindGateNative"

    @ReactMethod
    fun updateManagedPackages(packages: ReadableArray) {
        val packageSet = mutableSetOf<String>()
        for (i in 0 until packages.size()) {
            packages.getString(i)?.let { packageSet.add(it) }
        }
        MindGateAccessibilityService.managedPackages = packageSet
    }

    @ReactMethod
    fun setSessionActive(active: Boolean) {
        MindGateAccessibilityService.isSessionActive = active
    }

    @ReactMethod
    fun getInstalledApps(promise: Promise) {
        try {
            val pm = reactApplicationContext.packageManager
            val apps = pm.getInstalledApplications(PackageManager.GET_META_DATA)
                .filter { it.flags and ApplicationInfo.FLAG_SYSTEM == 0 }
                .map { app ->
                    Arguments.createMap().apply {
                        putString("packageName", app.packageName)
                        putString("appName", pm.getApplicationLabel(app).toString())
                    }
                }
            val result = Arguments.createArray()
            apps.forEach { result.pushMap(it) }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    @ReactMethod
    fun bringAppToFront(packageName: String) {
        val intent = reactApplicationContext.packageManager
            .getLaunchIntentForPackage(packageName)
        intent?.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
        reactApplicationContext.startActivity(intent)
    }
}
```

### 5.3 Required AndroidManifest.xml additions

```xml
<!-- Inside <manifest> -->
<uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
<uses-permission android:name="android.permission.PACKAGE_USAGE_STATS"
    tools:ignore="ProtectedPermissions" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />

<!-- Inside <application> -->
<service
    android:name=".MindGateAccessibilityService"
    android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE"
    android:exported="false">
    <intent-filter>
        <action android:name="android.accessibilityservice.AccessibilityService" />
    </intent-filter>
    <meta-data
        android:name="android.accessibilityservice"
        android:resource="@xml/accessibility_service_config" />
</service>
```

### 5.4 accessibility_service_config.xml (res/xml/)

```xml
<?xml version="1.0" encoding="utf-8"?>
<accessibility-service
    xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:canRetrieveWindowContent="false"
    android:notificationTimeout="100"
    android:description="@string/accessibility_service_description" />
```

---

## 6. REACT NATIVE SCREENS & COMPONENTS

### 6.1 File Structure

```
src/
├── screens/
│   ├── OnboardingScreen.js
│   ├── AppPickerScreen.js
│   ├── PermissionsScreen.js
│   ├── HomeScreen.js          (dashboard)
│   ├── SettingsScreen.js
│   └── ReflectionScreen.js    (weekly insights)
├── components/
│   ├── OverlayPrompt.js       (the "why?" overlay)
│   ├── TimerBar.js            (countdown display)
│   ├── SessionSummary.js      (post-session reflection)
│   ├── AppListItem.js
│   └── IntentChart.js         (pie chart for dashboard)
├── services/
│   ├── claudeApi.js           (API integration)
│   ├── sessionManager.js      (timer + session logic)
│   ├── storageService.js      (AsyncStorage wrapper)
│   └── nativeBridge.js        (interface to Kotlin module)
├── context/
│   ├── AppContext.js           (global state)
│   └── SessionContext.js       (active session state)
├── constants/
│   ├── theme.js               (colors, fonts, spacing)
│   └── prompts.js             (Claude system prompts)
└── App.js
```

### 6.2 Key Screen: OverlayPrompt (The Core UX)

This is the most important screen — it appears as a full-screen overlay when a managed app is launched.

**Visual Design:**
- Full screen overlay with a blurred/dimmed background
- Card in the center with rounded corners
- App icon and name at the top ("You're opening Instagram")
- Text input field: "What do you want to do there?"
- Send button
- After Claude responds: show the reflection message, time limit, and two buttons
- Tone: calm, clean, minimal — not gamified or aggressive

**States:**
1. **Input state**: Asking for purpose
2. **Loading state**: "Thinking..." while Claude API responds (keep this under 2 seconds)
3. **Response state**: Shows Claude's reflection + suggested time + action buttons
4. **Timer active state**: Minimized floating timer bubble (overlay corner)
5. **Timer expired state**: Full overlay returns with session summary

### 6.3 Key Screen: Home Dashboard

**Visual Design:**
- Header: "Today" with date
- Stats row: Total managed time today | Sessions | Avg. session length
- Quick chart: horizontal bars for each managed app showing time spent
- Intent breakdown: small donut chart (purposeful / passive / mixed)
- Recent sessions: scrollable list showing last 5 sessions with app icon, purpose, and duration
- Bottom: motivational or reflective message from AI (generated once daily)

---

## 7. DESIGN SYSTEM

### Color Palette

```javascript
const theme = {
  colors: {
    // Primary - calming teal/sage
    primary: '#4A7C6F',
    primaryLight: '#6B9E8F',
    primaryDark: '#2D5A4E',

    // Background
    background: '#FAFAF8',
    surface: '#FFFFFF',
    surfaceElevated: '#F5F5F0',

    // Text
    textPrimary: '#1A1A1A',
    textSecondary: '#6B6B6B',
    textMuted: '#9B9B9B',

    // Accents
    purposeful: '#4A7C6F',   // green — purposeful intent
    passive: '#D4956A',       // warm amber — passive intent
    mixed: '#7B8FB2',         // soft blue — mixed intent

    // Overlay
    overlayBackground: 'rgba(0, 0, 0, 0.7)',

    // Timer states
    timerNormal: '#4A7C6F',
    timerWarning: '#D4956A',
    timerExpired: '#C45B4A',
  },

  fonts: {
    heading: 'System', // or load a custom font like 'Outfit' or 'Plus Jakarta Sans'
    body: 'System',
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },

  borderRadius: {
    sm: 8,
    md: 12,
    lg: 20,
    full: 999,
  }
};
```

### Design Principles
- **Calm, not clinical**: This is a wellbeing app, not a productivity tool. Avoid sharp edges and aggressive colors.
- **Minimal friction**: The overlay should load instantly. Claude's response should feel fast.
- **Non-judgmental visuals**: No red "X" marks or punishment imagery. Use warm colors even for passive assessments.
- **Accessible**: High contrast text, large touch targets (min 44pt), support for system font scaling.

---

## 8. ETHICAL SAFEGUARDS (Important for Hackathon Judging)

These are critical for the Ethical Alignment score (25 points). Build these in and be ready to explain them:

### 8.1 User Always Has Control
- **Override button**: Every overlay has a "Skip and open anyway" option. The app never truly prevents access.
- **Pause mode**: User can pause MindGate entirely for a set period.
- **No data leaves the device** except individual intent evaluations to Claude. No analytics, no tracking server.
- User can delete all data at any time.

### 8.2 Anti-Manipulation Design
- Claude NEVER uses guilt, shame, or disappointment. The system prompt explicitly prohibits this.
- No streaks that punish breaking. If someone doesn't use the app for a day, there's no "you broke your streak!" message.
- Time suggestions are SUGGESTIONS. User can adjust up or down.

### 8.3 Mental Health Awareness
- If a user's purpose mentions feeling anxious, lonely, depressed, or similar:
  - Claude should NOT block the app (social connection might be what they need)
  - Claude should gently acknowledge the feeling
  - If the pattern is frequent, the weekly reflection might suggest talking to someone
- The app should NEVER become a source of additional anxiety or self-judgment

### 8.4 Transparency
- Users can see exactly what data is sent to Claude (show the raw prompt)
- Clear explanation in onboarding about how data is used
- Open about limitations: "This is a reflection tool, not a mental health intervention"

### 8.5 Edge Cases to Handle
- **Emergency apps** (phone, messages, maps): Never managed, hardcoded exclusion
- **Rapid repeated opening**: If user opens the same app 5+ times in a row, show a gentler "Hey, you've tried to open this a few times — everything okay?" instead of the standard prompt
- **Late night usage** (12am-5am): Claude's tone adjusts to be softer, no judgment about late-night scrolling
- **First time using an app through MindGate**: Extra welcoming, explains the process

---

## 9. CLAUDE API PROMPT VARIANTS

### Standard Intent Evaluation (used in Section 4.3)
[See the system prompt in section 4.3 above]

### Session Extension Evaluation
```
The user has used up their time on {app} ({minutes} minutes, original purpose: "{purpose}") and is requesting more time.

Their reason for extending: "{extension_reason}"

Respond with JSON:
{
  "granted": true/false,
  "additional_minutes": <number>,
  "reflection": "<brief warm message, max 15 words>"
}

Always grant if the reason is specific. Suggest wrapping up if vague. Never deny — just suggest shorter extensions for vague reasons.
```

### Weekly Reflection Generation
```
Here is a summary of the user's MindGate usage this week:

{weekly_data_json}

Generate a brief, warm weekly reflection (3-4 sentences max). Notice patterns without judging them. If there's a positive trend, celebrate it. If there's a concerning pattern (e.g., all sessions are "bored" at 2am), gently name it.

Respond with JSON:
{
  "reflection": "<your reflection>",
  "suggestion": "<one small, actionable suggestion>"
}
```

---

## 10. BUILD SEQUENCE (Suggested Order)

### Phase 1: Foundation (First 6 hours)
1. Initialize React Native project: `npx react-native init MindGate`
2. Set up the Kotlin accessibility service module
3. Set up the native bridge (MindGateModule.kt + MindGatePackage.kt)
4. Verify: app can detect when Instagram is launched and log it to JS console
5. Set up the overlay permission and verify a basic overlay can appear

### Phase 2: Core Loop (Next 8 hours)
1. Build the OverlayPrompt component
2. Integrate Claude API (claudeApi.js with the intent evaluation prompt)
3. Wire up the full flow: app detected → overlay → user types → Claude responds → overlay dismisses
4. Build the timer system (countdown + re-overlay on expiry)
5. Build session extension flow

### Phase 3: Surrounding Features (Next 6 hours)
1. Onboarding screens (app picker, permissions guide)
2. Home dashboard with today's stats
3. Settings screen
4. Local data persistence with AsyncStorage

### Phase 4: Polish & Demo (Final 4 hours)
1. Visual polish — colors, animations, transitions
2. Edge case handling (rapid opens, emergency apps, etc.)
3. Record demo video
4. Prepare ethical considerations talking points

---

## 11. DEMO VIDEO SCRIPT OUTLINE (for Presentation score — 20 pts)

1. **The Problem** (30 sec): "Screen time tools don't work because they don't make you think. You just tap through the limit."
2. **Our Solution** (30 sec): "MindGate adds one moment of reflection. Before opening a managed app, you explain why."
3. **Live Demo** (2 min): Show the real flow on a physical Android phone:
   - Open Instagram → overlay appears → type "just bored" → Claude responds with gentle 5-min suggestion → session starts → timer expires → summary
   - Open Instagram again → "need to reply to my group project thread" → Claude gives 8 minutes → show the different response
4. **Dashboard** (30 sec): Show the reflection dashboard with real session data
5. **Ethical Design** (30 sec): "The user can always override. Claude never judges. All data stays on-device. This is a mirror, not a cage."
6. **What's Next** (30 sec): iOS version, pattern-based insights, optional therapy integration

---

## 12. KEY RISKS & MITIGATIONS (for Ethical Alignment discussion)

| Risk | Mitigation |
|------|-----------|
| AI becomes a new source of shame/anxiety | Non-judgmental prompting, user can always override, no punishment mechanics |
| Users game the system with fake "good" reasons | That's fine — the act of fabricating a reason still creates awareness. We're not a prison. |
| Privacy — intent descriptions sent to Claude API | Transparently disclosed, data deleted after evaluation, no server-side logging on our end |
| Accessibility service abuse potential | We only monitor window state changes, no content reading, no keylogging — explain this clearly |
| Dependency on AI for self-regulation | Weekly reflections encourage building internal awareness, not app dependency. Goal: user eventually needs MindGate less. |
| Late-night vulnerable users | Softer tone, no judgment, no blocking — if distress signals detected, gently suggest resources |

---

## APPENDIX: ESSENTIAL DEPENDENCIES

```json
{
  "dependencies": {
    "react-native": "latest",
    "@react-native-async-storage/async-storage": "latest",
    "react-native-svg": "latest",
    "react-native-uuid": "latest"
  }
}
```

No external UI library needed — keep dependencies minimal for a hackathon.
