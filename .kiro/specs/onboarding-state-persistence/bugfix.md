# Bugfix Requirements Document

## Introduction

The onboarding flow stores progress exclusively in React component state (`useState`). This means any page refresh, accidental navigation, or browser close destroys the user's position in the multi-step wizard. Users who skip onboarding have no saved checkpoint to return to. The dashboard's onboarding checklist is driven by a heuristic (`profileComplete < 20`) rather than an explicit `onboardingCompleted` flag, so it can show the wrong view even for users who finished the wizard. Additionally, AI embedding generation is coupled only to the final step (step 4), which means early exits never trigger it.

These four related gaps cause new users — both job seekers and employers — to lose onboarding progress and land on an incorrect dashboard state.

---

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a user navigates away or refreshes the browser during onboarding THEN the system loses the current step and restarts from step 0 on return

1.2 WHEN a user clicks "Skip setup" on the onboarding page THEN the system redirects to the dashboard without saving any step progress to the database

1.3 WHEN a user returns to `/onboarding` after a previous session THEN the system renders step 0 instead of the step the user last reached

1.4 WHEN a user completes all onboarding steps THEN the system does not persist an `onboardingCompleted = true` flag alongside the redirect to the dashboard

1.5 WHEN the dashboard loads for a job seeker THEN the system determines whether to show the onboarding checklist using `profileComplete < 20` rather than a dedicated `onboardingCompleted` flag, producing incorrect view selection for users whose profile completeness and onboarding status diverge

1.6 WHEN a job seeker exits onboarding on any step earlier than step 4 (the final "AI Processing" step) THEN the system does not trigger AI embedding generation for that user's profile data saved up to that point

### Expected Behavior (Correct)

2.1 WHEN a user navigates away or refreshes during onboarding THEN the system SHALL persist the current step number to the database via `POST /api/onboarding` so the step survives the page unload

2.2 WHEN a user clicks "Skip setup" THEN the system SHALL save the current step value to the database before redirecting to the dashboard

2.3 WHEN a user returns to `/onboarding` THEN the system SHALL fetch the persisted `onboardingStep` from `GET /api/onboarding` and resume the wizard from the last saved step

2.4 WHEN a user completes all onboarding steps THEN the system SHALL persist `onboardingCompleted = true` to the database and the redirect to the dashboard SHALL occur only after the flag is confirmed saved

2.5 WHEN the dashboard loads for a job seeker THEN the system SHALL determine whether to show the onboarding checklist by reading `onboardingCompleted` from the user record (via `/api/user/stats` or `/api/onboarding`), independently of `profileComplete`

2.6 WHEN a job seeker saves profile or skill data on any onboarding step and then exits before step 4 THEN the system SHALL trigger AI embedding generation for the data collected up to that point so partial profiles benefit from AI matching

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a user completes all onboarding steps normally and is redirected to the dashboard THEN the system SHALL CONTINUE TO show the full job seeker dashboard (recommendations, stats, quick actions)

3.2 WHEN a user's `onboardingCompleted` flag is true THEN the system SHALL CONTINUE TO hide the onboarding checklist on the dashboard

3.3 WHEN an employer completes their onboarding flow THEN the system SHALL CONTINUE TO redirect to `/employer/jobs` as the final destination

3.4 WHEN the onboarding API (`GET /api/onboarding`) is called for a user whose `onboardingStep` and `onboardingCompleted` columns do not yet exist in the database THEN the system SHALL CONTINUE TO return default values (`onboardingStep: 0`, `onboardingCompleted: false`) without throwing an error

3.5 WHEN a user advances through onboarding steps normally and saves profile data THEN the system SHALL CONTINUE TO persist bio, location, phone, skills, and job preference data to the database on each step as before

3.6 WHEN a job seeker reaches step 4 and triggers "Generate AI Profile" THEN the system SHALL CONTINUE TO execute the full embedding and matching score pipeline as currently implemented

---

## Bug Condition Pseudocode

**Bug Condition Function** — identifies sessions that trigger the state-loss bugs:

```pascal
FUNCTION isBugCondition(X)
  INPUT: X of type OnboardingSession
  OUTPUT: boolean

  // True when the step is stored only in React state (not persisted to DB)
  // OR when onboardingCompleted is never written on wizard completion
  // OR when the dashboard view selector ignores the onboardingCompleted flag
  RETURN (X.stepPersistedToDb = false)
      OR (X.completedFlagWritten = false AND X.allStepsDone = true)
      OR (X.dashboardUsesCompletedFlag = false)
END FUNCTION
```

**Property: Fix Checking**

```pascal
FOR ALL X WHERE isBugCondition(X) DO
  result ← onboardingFlow'(X)
  ASSERT result.stepInDb = X.currentStep
     AND (X.allStepsDone → result.onboardingCompleted = true)
     AND result.dashboardView = IF result.onboardingCompleted THEN fullDashboard ELSE checklist
END FOR
```

**Property: Preservation Checking**

```pascal
FOR ALL X WHERE NOT isBugCondition(X) DO
  ASSERT onboardingFlow(X) = onboardingFlow'(X)
END FOR
```

(`F` = current flow before fix, `F'` = fixed flow after implementation)
