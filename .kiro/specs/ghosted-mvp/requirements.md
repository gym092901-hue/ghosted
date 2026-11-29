# Requirements — GHOSTED MVP

## Introduction

GHOSTED is a single-page to-do list whose interface decays with neglect. The MVP
must be a *working* to-do list first (add, complete, delete, persist) and a
haunted house second (five escalating visual and audio states driven by how
long each task has waited). It ships as a static site with no backend and no
build step, and must be usable by keyboard, screen reader and reduced-motion
users.

Scope is deliberately small: one screen, one device, one user, no accounts.

## Requirements

### Requirement 1: The gateway

**User Story:** As a first-time visitor, I want to enter the house deliberately, so that sudden sound and motion never surprise me.

#### Acceptance Criteria

1. WHEN the page loads THEN THE SYSTEM SHALL show a gateway with the title, a
   tagline, one sentence of premise, and a single primary action ("Light the
   candle").
2. WHEN the visitor presses that action THEN THE SYSTEM SHALL unlock the audio
   context from that user gesture and reveal the ledger.
3. IF audio cannot start (unsupported browser or blocked autoplay) THEN THE
   SYSTEM SHALL show a quiet fallback that lets the visitor enter without sound.
4. WHEN the visitor prefers reduced motion THEN THE SYSTEM SHALL skip the
   transition animation and enter immediately.

### Requirement 2: Adding a task

**User Story:** As a user, I want to write a task in one motion, so that capturing it costs nothing.

#### Acceptance Criteria

1. WHEN the form is submitted with non-empty text THEN THE SYSTEM SHALL create a
   task with a unique id, the text (max 140 characters), and a timestamp.
2. WHEN the text is empty or whitespace THEN THE SYSTEM SHALL refuse, keep focus
   in the field, and say why.
3. WHEN a task is created THEN THE SYSTEM SHALL render it at level 0 (DORMANT)
   and play a paper-rustle one-shot if sound is on.
4. WHEN the field has focus and Escape is pressed THEN THE SYSTEM SHALL clear it.

### Requirement 3: Neglect becomes a level

**User Story:** As a user, I want the interface to show how long I have been avoiding something, so that the guilt is legible at a glance.

#### Acceptance Criteria

1. WHEN a task is rendered THEN THE SYSTEM SHALL compute nights as
   `floor((now - lastTouchedAt) / 24h) + forcedNights`, clamped at zero.
2. WHEN nights are 0 / 1–2 / 3–5 / 6–9 / 10+ THEN THE SYSTEM SHALL assign level
   0 / 1 / 2 / 3 / 4 respectively.
3. WHEN the level is computed THEN THE SYSTEM SHALL be monotonic: a task with
   more nights never has a lower level than one with fewer.
4. WHEN a task's level rises THEN THE SYSTEM SHALL update the card, the house
   level, the haunt meter, the candle and the audio layers without a reload.

### Requirement 4: The card degrades visibly

**User Story:** As a viewer, I want each stage to look distinct, so that the escalation is readable in a screenshot.

#### Acceptance Criteria

1. WHEN a card is at level 1 THEN THE SYSTEM SHALL show a faint cobweb, drifting
   fog inside the paper, and a slow hum.
2. WHEN a card is at level 2 THEN THE SYSTEM SHALL reveal a ghost silhouette
   behind the text and a whisper line under it.
3. WHEN a card is at level 3 THEN THE SYSTEM SHALL show blinking eyes, scratch
   marks, a reddened margin and a breathing border.
4. WHEN a card is at level 4 THEN THE SYSTEM SHALL glitch and tremble, promote
   the whisper to uppercase red, and darken the room.
5. WHEN motion is reduced THEN THE SYSTEM SHALL keep every stage label, whisper
   and age readable while removing movement.

### Requirement 5: Exorcise (complete)

**User Story:** As a user, I want finishing a task to feel like releasing something, so that the app rewards the behaviour it asks for.

#### Acceptance Criteria

1. WHEN the exorcise action is used THEN THE SYSTEM SHALL play a burn animation,
   emit an ash burst at the card, and play a bell-plus-wail one-shot.
2. WHEN the animation settles THEN THE SYSTEM SHALL remove the task and increment
   `souls`.
3. WHEN the removal completes THEN THE SYSTEM SHALL offer an undo for at least
   six seconds that restores the task and the counter.
4. WHEN the ledger becomes empty THEN THE SYSTEM SHALL show the quiet empty state.

### Requirement 6: Bury (delete)

**User Story:** As a user, I still need a way to get rid of something, but it should feel like the wrong answer.

#### Acceptance Criteria

1. WHEN the bury action is used THEN THE SYSTEM SHALL remove the task without
   incrementing `souls`, and increment `burials`.
2. WHEN the task is buried THEN THE SYSTEM SHALL play a low thud and say that it
   will not stay buried.
3. WHEN the user undoes it THEN THE SYSTEM SHALL restore both task and counter.

### Requirement 7: Wind the clock (demo acceleration)

**User Story:** As a demo author, I want to advance time on demand, so that a three-minute video can show ten nights of decay.

#### Acceptance Criteria

1. WHEN the action is used THEN THE SYSTEM SHALL add exactly one night to the
   ledger and to every task, and increment the night counter.
2. WHEN tasks change level as a result THEN THE SYSTEM SHALL report how many
   stirred.
3. WHEN the action is used THEN THE SYSTEM SHALL shudder the house briefly and
   play a nightfall cue.
4. WHEN sound is muted or motion is reduced THEN THE SYSTEM SHALL still perform
   the time change and the report, minus the cue and shudder.

### Requirement 8: Persistence

**User Story:** As a returning user, I want my ledger to survive a reload, so that the app is trustworthy with real tasks.

#### Acceptance Criteria

1. WHEN state changes THEN THE SYSTEM SHALL save tasks, souls, burials, forced
   nights, mute preference and start time under `ghosted.v1`.
2. WHEN the page loads with saved state THEN THE SYSTEM SHALL sanitise it:
   discard malformed tasks, clamp counters, ignore non-numeric fields.
3. IF storage is unavailable or corrupt THEN THE SYSTEM SHALL start empty and
   keep working in memory without throwing.
4. WHEN the page loads THEN THE SYSTEM SHALL recompute levels from real elapsed
   time, so a week away is a week of decay.

### Requirement 9: Sound is optional and synthesised

**User Story:** As a user, I want to silence the house instantly and permanently.

#### Acceptance Criteria

1. WHEN mute is toggled THEN THE SYSTEM SHALL fade to silence within a second,
   persist the choice, and keep every other function working.
2. WHEN muted THEN THE SYSTEM SHALL not schedule random creaks, wails,
   heartbeats or one-shots.
3. WHEN the tab is hidden THEN THE SYSTEM SHALL suspend audio; WHEN visible again
   THEN THE SYSTEM SHALL resume only if it was unlocked and unmuted.
4. WHEN the app ships THEN THE SYSTEM SHALL include no audio files: every sound
   is generated with Web Audio.

### Requirement 10: Accessibility

**User Story:** As a keyboard or screen-reader user, I want the same control and the same information.

#### Acceptance Criteria

1. WHEN navigating by keyboard THEN THE SYSTEM SHALL reach skip link, add field,
   every card action, wind, mute and reset, with a visible focus ring.
2. WHEN a card action is focused THEN THE PHRASE announcing it SHALL name the
   task.
3. WHEN the ledger changes THEN THE SYSTEM SHALL announce a summary through a
   polite live region.
4. WHEN the stylesheet loads THEN THE SYSTEM SHALL expose the haunt meter with an
   accessible name describing the current level.
5. WHEN motion is reduced THEN THE SYSTEM SHALL honour it for every animation.

### Requirement 11: Privacy and offline

**User Story:** As a user, I want my list to stay mine.

#### Acceptance Criteria

1. WHEN the app runs THEN THE SYSTEM SHALL make no network requests other than
   the font stylesheet.
2. WHEN offline after first load THEN THE SYSTEM SHALL remain fully functional
   with fallback fonts.
3. WHEN any task is stored THEN THE SYSTEM SHALL keep it in the browser only.

### Requirement 12: Reset

**User Story:** As a demo author, I want a clean slate without hunting through settings.

#### Acceptance Criteria

1. WHEN reset is pressed once THEN THE SYSTEM SHALL arm, not execute, and say so.
2. WHEN pressed again within four seconds THEN THE SYSTEM SHALL clear storage and
   return to an empty, dormant house.

### Requirement 13: Sample haunts

**User Story:** As a judge or demo author, I want to see the whole ladder in one click.

#### Acceptance Criteria

1. WHEN "summon" is used THEN THE SYSTEM SHALL add three sample tasks at 11, 6
   and 2 nights, skipping any already present.
2. WHEN the samples exist THEN THE SYSTEM SHALL show levels 4, 3 and 1 together.

### Requirement 14: The Kiro artifacts ship with the project

**User Story:** As a Kiroween judge, I want to see how the project was specified and guarded, not just the result.

#### Acceptance Criteria

1. WHEN the repository is inspected THEN THE SYSTEM SHALL contain `.kiro/specs`,
   `.kiro/hooks` and `.kiro/steering` at the root.
2. WHEN a source file is saved in Kiro THEN THE SYSTEM SHALL run the parity and
   wiring checks through hooks.
3. WHEN `.gitignore` is read THEN THE SYSTEM SHALL not exclude `.kiro`.
