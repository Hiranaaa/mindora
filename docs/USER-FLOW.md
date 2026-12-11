# MINDORA — User Flows & Interaction Architecture

> **Project:** MINDORA — Multiplayer Brain & Gaming Platform  
> **Phase:** 1 — Audit & Information Architecture  
> **Scope:** End-to-end Guest-First journeys, multiplayer room orchestration, cognitive progression, and focus-first gameplay state transitions.

---

## 1. First-Time Guest Onboarding & Local Persistence Flow

MINDORA removes all authentication friction. Visitors land directly in a ready-to-play state while keeping profile edits and local storage warnings transparent.

```mermaid
flowchart TD
    Visit["User opens MINDORA (#/)"] --> CheckStore{"Guest profile exists in localStorage?"}
    CheckStore -- "No (First visit)" --> GenGuest["Auto-generate Guest Session (e.g. Player-4821)"]
    GenGuest --> AssignAvatar["Assign geometric SVG avatar and Level 1 (0 XP)"]
    AssignAvatar --> SaveInit["Persist to localStorage (mindora_guest_profile)"]
    SaveInit --> RenderHome["Render Home Hub with Guest Pill in header"]

    CheckStore -- "Yes (Returning)" --> Hydrate["Hydrate Guest profile, stats, streak, and settings"]
    Hydrate --> RenderHome

    RenderHome --> WantEdit{"User clicks Guest Pill or Profile?"}
    WantEdit -- "Yes" --> OpenProfile["Navigate to Profile (#/profile)"]
    OpenProfile --> ShowNotice["Display subtle local-storage notice (no cross-device sync)"]
    ShowNotice --> EditAction{"Edit username or avatar?"}
    EditAction -- "Username" --> ValidateName{"2 to 18 valid chars?"}
    ValidateName -- "Invalid" --> NameError["Show inline validation message"]
    ValidateName -- "Valid" --> SaveProfile["Update localStorage and show Toast"]
    EditAction -- "SVG Avatar" --> PickAvatar["Select geometric SVG emblem"]
    PickAvatar --> SaveProfile

    WantEdit -- "No" --> DirectPlay["Click Play Now or Explore Games"]
```

### Edge Cases & Guards
- **Disabled / Full `localStorage`:** Wrap reads/writes in `try/catch` inside `services/storage.js`; fall back cleanly to an in-memory session object and surface a non-blocking warning toast.
- **Corrupted JSON in Storage:** Safely reset only the malformed key to default schema without crashing `main.js`.

---

## 2. Game Discovery, Search, Filter & Launch Flow

Users can jump straight into featured games from Home or browse all 21 titles in the Games Library with instant client-side filtering and zero dead links.

```mermaid
flowchart TD
    Entry["Entry Point: Home (#/) or Games Library (#/games)"] --> Source{"Where does user browse?"}

    Source -- "Home Hero / Bento / Curated Row" --> CardClick["Click Featured Game Card or Daily Showcase"]
    Source -- "Games Library" --> ApplyFilters["Type search query or toggle Category, Difficulty, Mode pills"]

    ApplyFilters --> MatchCount{"Matching games >= 1?"}
    MatchCount -- "No (0 results)" --> EmptyState["Show Empty State illustration and Reset Filters CTA"]
    EmptyState --> ResetClick["Click Reset Filters"] --> ApplyFilters

    MatchCount -- "Yes" --> RenderGrid["Render Game Cards with custom geometric SVG art"]
    RenderGrid --> CardAction{"User action on card?"}

    CardAction -- "Click Info icon (?)" --> OpenRulesModal["Open Game Instructions & Mode Modal"]
    OpenRulesModal --> ModalChoice{"Click Play or Close?"}
    ModalChoice -- "Close" --> RenderGrid
    ModalChoice -- "Play" --> EnterPlayShell

    CardClick --> EnterPlayShell
    CardAction -- "Click Play" --> EnterPlayShell["Switch to Focus-First Gameplay Shell (#/play/:slug)"]
    EnterPlayShell --> LoadModule["Mount game engine, compact top bar, and timer"]
```

---

## 3. Brain Training & Daily Challenge Progression Loop

Every completed solo or brain-training session feeds into XP, Level progression, Daily Streak tracking, and Achievements.

```mermaid
flowchart TD
    BrainHub["Brain Training Hub (#/brain-training)"] --> PickModule{"Choose Daily Challenge or Cognitive Module"}
    PickModule -- "Daily Brain Challenge" --> DailyDetail["View Daily Challenge Detail (#/daily-challenge) or launch directly"]
    PickModule -- "Module (Math, IQ/Logic, Memory, Attention, Reaction)" --> LaunchDrill["Enter Focus-First Gameplay Shell"]
    DailyDetail --> LaunchDrill

    LaunchDrill --> ActiveDrill["Complete timed rounds or puzzle"]
    ActiveDrill --> CalcScore["Calculate Score, Accuracy (%), and Speed bonus"]
    CalcScore --> AwardXP["Compute XP and check Level Up threshold"]
    AwardXP --> UpdateStreak{"Is today already counted in Daily Streak?"}
    UpdateStreak -- "No (and Daily/Brain completed)" --> IncStreak["Increment Daily Streak and mark today on 7-day calendar"]
    UpdateStreak -- "Yes" --> KeepStreak["Keep current streak count"]

    IncStreak --> CheckAch{"New Achievement criteria met?"}
    KeepStreak --> CheckAch
    CheckAch -- "Yes" --> UnlockAch["Save badge in localStorage and trigger Achievement Toast"]
    CheckAch -- "No" --> SaveMatch["Append record to Game History"]
    UnlockAch --> SaveMatch
    SaveMatch --> ShowSummary["Render Completion Card with XP bar, Play Again, and Hub links"]
```

---

## 4. Multiplayer Hub: Online Matchmaking, Private Room & Join Flow

The Multiplayer Hub offers three explicit entry points backed by a clean `supabase.js` simulation layer (honestly labeled as simulated multiplayer until live Supabase Realtime channels are wired).

```mermaid
flowchart TD
    MHub["Multiplayer Hub (#/multiplayer)"] --> ModeChoice{"Select Multiplayer Path"}

    ModeChoice -- "1. Play Online (Quick Match)" --> PickQuickGame["Select game (Quiz Battle, UNO 2v2, Chess, Ludo)"]
    PickQuickGame --> QueueState["Enter Matchmaking Queue (Searching animation + Cancel button)"]
    QueueState --> CancelOrFound{"User cancels or match found?"}
    CancelOrFound -- "Cancel" --> MHub
    CancelOrFound -- "Match Found (simulated players joined)" --> Lobby

    ModeChoice -- "2. Play with Friends (Create Room)" --> ConfigRoom["Select game, team/mode, and visibility"]
    ConfigRoom --> GenCode["Generate 6-char room code (e.g. MND482)"]
    GenCode --> Lobby["Multiplayer Lobby (#/multiplayer/lobby/:code)"]

    ModeChoice -- "3. Join Room" --> EnterCode["Input 6-char room code (tabular-nums uppercase)"]
    EnterCode --> ValidateCode{"Code format valid & room exists?"}
    ValidateCode -- "No" --> CodeErr["Show inline error state & Error Toast"]
    CodeErr --> EnterCode
    ValidateCode -- "Yes" --> Lobby

    Lobby --> LobbyActions["Copy Room Code (Toast) / Toggle Ready / Add Simulated Player"]
    LobbyActions --> AllReady{"Host clicks Start Game (all seats ready)?"}
    AllReady -- "No (Leave Room)" --> ConfirmLeave["Confirm exit if host or active"] --> MHub
    AllReady -- "Yes" --> StartMatch["Launch Multiplayer Match (#/play/:slug?room=:code)"]

    StartMatch --> EndMatch["Match concludes"] --> Results["Match Results Screen (#/multiplayer/results/:id)"]
    Results --> PostMatch{"Rematch or Back to Hub?"}
    PostMatch -- "Rematch" --> Lobby
    PostMatch -- "Back to Hub" --> MHub
```

### Multiplayer Sequence Diagram (Create Room -> Invite -> Play -> Results)

```mermaid
sequenceDiagram
    actor Host as "Guest Host (Player-4821)"
    participant UI as "Multiplayer UI"
    participant Service as "Room Service (supabase.js mock)"
    participant Store as "localStorage"

    Host->>UI: Click "Create Private Room" and pick UNO 2v2
    UI->>Service: createRoom({ gameId: "uno-2v2", hostProfile })
    Service->>Store: Save active simulated room with 6-char code
    Service-->>UI: Return room state (status: waiting)
    UI-->>Host: Render Lobby with large Room Code card
    Host->>UI: Click "Copy Room Code"
    UI-->>Host: Clipboard updated + Toast "Room code copied"
    Host->>UI: Click "Simulate Players" or toggle "Ready"
    Service-->>UI: Update 4 seats (Team A & Team B) to Ready
    Host->>UI: Click "Start Game"
    UI-->>Host: Transition to Focus-First UNO 2v2 Board
    Host->>UI: Complete match (Team A wins)
    UI->>Store: Persist XP, Win stats, and Match History
    UI-->>Host: Render Match Results Screen (Rematch / Back to Hub)
```

---

## 5. Focus-First Gameplay State Machine & Game Controls

All gameplay interfaces share a disciplined lifecycle so Pause, Rules, Back navigation, and Completion states behave predictably across Chess, UNO 2v2, Sudoku, Ludo, Math Challenge, and Quiz Battle.

```mermaid
stateDiagram-v2
    [*] --> SetupOrReady: Load #/play/:slug
    SetupOrReady --> Playing: Start or first move
    Playing --> Paused: Click Pause or open Rules/Settings modal
    Paused --> Playing: Resume game
    Paused --> ConfirmExit: Click Back or Restart
    Playing --> ConfirmExit: Click Back in top bar
    ConfirmExit --> Playing: Cancel exit
    ConfirmExit --> [*]: Confirm leave (return to source hub)

    Playing --> SpecialModal: UNO Wild Card / Pawn Promotion / Hint
    SpecialModal --> Playing: Selection applied

    Playing --> Completed: Win / Loss / Draw / Timer zero
    Completed --> SetupOrReady: Rematch / Play Again / New Difficulty
    Completed --> [*]: Back to Hub
```

### Per-Game Core Interaction Loops (Flagship 6)
1. **Chess (`#/play/chess`)**: Select piece -> Highlight legal target squares -> Execute move (with capture & check validation) -> Record algebraic move in history & update captured tray -> Toggle active player clock -> Offer Draw / Resign / Checkmate -> Results overlay.
2. **UNO 2v2 (`#/play/uno-2v2`)**: View Team A & Team B seats -> Highlight playable cards in player's bottom hand -> Play card (or Draw from center deck) -> If Wild/Wild+4, open **Color Picker Modal** -> When 2 cards remain, highlight prominent **UNO** callout button -> First player to 0 cards scores team victory -> Match Results.
3. **Sudoku (`#/play/sudoku`)**: Pick difficulty (`Easy`, `Medium`, `Hard`) -> Select cell (highlights row, column, 3x3 block, and matching digits) -> Toggle `Notes` pencil marks or enter digit via 1–9 keypad / keyboard -> `Undo`, `Redo`, `Erase`, `Hint`, `Pause` -> Track mistakes (`tabular-nums`) -> Grid valid & full -> Completion screen with time & XP.
4. **Ludo (`#/play/ludo`)**: Active turn highlight on player quadrant -> Roll interactive dice -> Highlight eligible tokens (6 unlocks home base) -> Move token along geometric track (capture opponent back to base) -> Reach home center -> Finish ranking screen.
5. **Math Challenge (`#/play/math-challenge`)**: Countdown bar starts -> Render high-contrast equation -> Tap 1 of 4 tactile answer buttons (or press keys `1`–`4`) -> Immediate crisp visual feedback (`Correct` teal / `Wrong` red border) -> Update streak multiplier & accuracy -> Timer ends -> Summary card.
6. **Quiz Battle (`#/play/quiz-battle`)**: Round prompt + 10s countdown -> Select 1 of 4 options -> Lock answer and reveal simulated opponent picks -> Update live scoreboard & temporary rank -> After final round -> Winner podium & XP screen.

---

## 6. Profile, Leaderboard & Data Reset Flow

```mermaid
flowchart TD
    NavAction["Header / Bottom Nav"] --> Dest{"Destination"}

    Dest -- "Leaderboard (#/leaderboard)" --> LBFilter["Switch Global / Weekly / Daily tab or Game dropdown"]
    LBFilter --> RenderLB["Show Top 3 Podium + Ranked list with pinned Guest row"]

    Dest -- "Profile (#/profile)" --> ViewStats["Inspect Level, XP bar, Win Rate, History, Achievements"]
    ViewStats --> OpenSettings["Navigate to Settings (#/settings)"]
    OpenSettings --> PrefToggle["Toggle Sound, Reduced Motion, or High-Contrast Boards"]
    PrefToggle --> SavePref["Persist immediately to localStorage"]
    OpenSettings --> ClickReset["Click Reset Local Progress"]
    ClickReset --> ConfirmModal{"Confirm destructive reset modal?"}
    ConfirmModal -- "Cancel" --> OpenSettings
    ConfirmModal -- "Confirm Reset" --> WipeStore["Clear stats, history, achievements; regenerate fresh Guest session"]
    WipeStore --> ToastReset["Show confirmation Toast and return to Home (#/)"]
```
