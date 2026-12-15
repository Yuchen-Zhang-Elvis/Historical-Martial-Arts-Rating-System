# HMA Rating System

### Competitive Rating and Performance Analysis for Historical Martial Arts

**Developer: Yuchen Zhang**

TypeScript | Node.js | REST API | Chart.js | Zod | Vitest

## 1. Project Overview

HMA Rating System is a full-stack web application designed to track the long-term competitive performance of historical martial arts players.

As a historical martial arts practitioner, I wanted to develop a rating system that evaluates competitive performance across multiple tournaments instead of judging a player based on a single event.

The system records tournament results, calculates individual ratings for different weapon categories, and generates player and club rankings. It also provides competitive profiles that allow players to review their tournament history and performance.

The application is designed for martial arts practitioners, clubs, and tournament organizers.

## 2. Features

### Player Management

- Register new players with unique IDs.
- View registered players and their basic information.
- Record tournament results.
- View individual competitive profiles.
- Track accumulated rounds won and lost.
- Visualize competitive performance.

### Weapon Rankings

The system calculates individual ratings separately for seven weapon categories:

- Longsword
- Longblade
- Rapier
- Rapier and Dagger
- Single-Hand Sword
- Single-Hand Blade
- Sword and Buckler

Players can participate in multiple weapon categories without their individual weapon ratings affecting each other.

### Club Management

- Create and delete clubs.
- Add and remove club members.
- View registered club members.
- Calculate club ratings based on members' competitive performance.
- Generate overall club rankings across all weapon categories.

Each player can only belong to one club at a time.

### Data Persistence

Player information, tournament results, clubs, and club membership are saved locally in JSON format.

The application automatically restores saved data when the server starts and recalculates player and club ratings based on the restored records.

## 3. Rating Algorithm

### Initial Design

My initial rating algorithm was based on a weighted combination of defeated opponents, rounds won, and rounds lost:

```
Event Score = 5D + 2.5W - 2.5L
```

Where:

- D = Number of opponents defeated
- W = Number of rounds won
- L = Number of rounds lost

However, this approach did not fully reflect the relationship between tournament achievements and round performance.

### User Feedback

During development, I interviewed a historical martial arts practitioner with tournament experience.

Three important suggestions were identified:

1. Round performance should have a strong influence on ratings, because martial arts require both hitting an opponent and avoiding being hit.
2. Poor tournament performance should be able to reduce a player's accumulated rating.
3. Total rounds won and lost should be available alongside the overall rating.

Based on this feedback, I redesigned the rating algorithm.

### Current Rating Formula

```
Event Score = 5(D + 1) × [1 + 2(W - L)/(W + L)] - 5
```

The formula uses net round performance as a multiplier on the score associated with defeated opponents.

If both rounds won and rounds lost are zero, the event score is defined as zero.

An event score can be positive, zero, or negative, depending on the player's tournament performance.

A player's rating for a specific weapon is calculated as the sum of all event scores in that weapon category.

A club's overall rating is calculated as the sum of its members' event scores across all weapon categories.

## 4. Functional Specifications

### Feature 1: View Registered Players

#### Description

This feature allows HMA players and tournament organizers to view registered players and their basic registration information.

#### Expected Behavior

1. When the rating system contains registered players, the player list displays exactly those players.
2. The system displays basic registration information for each player, including their registration time.
3. When the rating system is empty, the player list returns an empty collection.

#### Error Handling

1. If the requested player ID does not exist, the system reports an error outcome.


### Feature 2: Player Registration

#### Description

This feature allows tournament organizers to register new players in the rating system so that their competitive performance can be tracked over time.

#### Expected Behavior

1. When a player with a new ID is registered in an empty rating system, the player appears in the player collection.
2. When a player with a different ID is registered, the new player is added without removing any existing players.
3. A newly registered player initially has an empty tournament result collection.

#### Error Handling

1. If a player with the same ID already exists, the system reports an error outcome and the player collection remains unchanged.


### Feature 3: Tournament Result Recording

#### Description

This feature allows tournament organizers to record a player's tournament performance. Each recorded result contributes to the player's long-term rating for the corresponding weapon category.

#### Expected Behavior

1. When a valid tournament result is recorded for a registered player, the result is added to the player's tournament history.
2. Each tournament result stores the event ID, weapon category, number of opponents defeated, rounds won, and rounds lost.
3. Each tournament result is recorded under its corresponding weapon category.

#### Error Handling

1. If the number of opponents defeated, rounds won, or rounds lost is negative or is not a whole number, the system reports an error outcome and the result is not added.
2. If the specified player ID does not exist, the system reports an error outcome.


### Feature 4: Weapon Rankings

#### Description

This feature provides long-term player rankings for individual weapon categories, allowing HMA practitioners to compare competitive performance based on accumulated tournament results.

#### Expected Behavior

1. Players with tournament results in the requested weapon category are ranked from the highest accumulated rating to the lowest.
2. If a player has tournament results in multiple weapon categories, only results from the requested category contribute to the player's rating for that category.
3. Poor tournament performance may produce a negative event score and reduce the player's long-term rating.
4. If a tournament result contains zero rounds won and zero rounds lost, its event score is defined as zero.

#### Error Handling

1. If no tournament results have been recorded for the requested weapon category, the system reports an error outcome because no ranking data is available.


### Feature 5: Data Persistence

#### Description

This feature saves the current state of the rating system to local storage so that player information and tournament results remain available after the application stops.

#### Expected Behavior

1. When the rating system state changes successfully, updated player information is saved.
2. When a new tournament result is successfully recorded, the updated tournament history is saved.
3. Saved rating system data remains available after the application stops and can be restored when the application starts again.

#### Error Handling

1. If the save file cannot be written, the system reports an error outcome.


### Feature 6: Data Restoration

#### Description

This feature restores previously saved rating system data when the application starts, allowing users to continue working with existing player information and tournament results.

#### Expected Behavior

1. When a valid save file exists, previously registered players are restored during application startup.
2. Previously saved tournament results are restored together with their corresponding players.
3. If no save file exists, the application starts with an empty player collection.

#### Error Handling

1. If the save file cannot be read or has an invalid top-level structure, the application starts with an empty rating system.
2. Invalid individual records are skipped, while valid records can still be restored.


### Feature 7: Player Performance Profile

#### Description

This feature provides an individual competitive profile for each registered player. It allows players and tournament organizers to review long-term performance across different weapon categories rather than focusing only on individual tournament results.

#### Expected Behavior

1. The competitive profile displays all weapon categories in which the player has recorded tournament results.
2. The profile displays the player's accumulated rating for each weapon category.
3. The profile displays the tournament results that contribute to the player's rating for each weapon category.
4. The profile displays the player's accumulated rounds won and accumulated rounds lost.

#### Error Handling

1. If the requested player ID does not exist, the system reports an error outcome.


### Feature 8: Club Management and Rankings

#### Description

This feature allows users to create, join, leave, and delete clubs, as well as view club members and competitive rankings.

Each player can only belong to one club at a time.

Individual club weapon ratings are calculated from the accumulated ratings of club members in the corresponding weapon category. The overall club rating includes tournament results earned by its members across all weapon categories.

#### Expected Behavior

1. When a club is created with a valid ID and name, the club is registered and appears in the club list.

2. When an existing club is deleted, the club is removed without deleting its registered players or their tournament results.

3. A registered player who does not currently belong to a club can join an existing club and become one of its members.

4. When a player leaves their current club, the player is removed from the club's member list and becomes available to join another club.

5. When a club's rating is requested for a specific weapon category, the rating is calculated as the sum of its members' accumulated ratings for that weapon.

6. When a club member records new tournament results, the player's updated rating contributes to the club's rating.

7. When club members have tournament results in different weapon categories, only results from the requested category contribute to an individual club weapon rating.

8. The overall rating of each club is calculated from all tournament results earned by its current members across all weapon categories.

9. Clubs are ranked from the highest overall rating to the lowest. Clubs with equal ratings are ordered alphabetically by club name.

10. A club without tournament results remains visible in the overall rankings with a total rating of zero.

11. When a club is selected from the overall rankings, its registered members are displayed.

12. Changes in club membership or tournament results are reflected in the club rankings when they are viewed again.

13. After the application restarts, restored club membership and tournament results are used to recalculate the overall club rankings.

#### Error Handling

1. If a club with the same ID already exists, the system reports an error outcome and no duplicate club is created.

2. If the specified club ID does not exist when attempting to delete a club, the system reports an error outcome and no club is removed.

3. If either the player ID or club ID does not exist when attempting to join a club, the system reports an error outcome and club membership remains unchanged.

4. If a player already belongs to a club and attempts to join another club without leaving the current one, the system reports an error outcome.

5. If a player attempts to leave a club that they do not belong to, the system reports an error outcome and club membership remains unchanged.

6. If a club has no members with tournament results in the requested weapon category, the system reports an error outcome when its individual weapon rating is requested.

7. If an invalid weapon category is provided when requesting a club rating, the system reports an error outcome.


## 5. System Architecture

The application is divided into four main layers:

```
Frontend
    |
    v
API Communication
    |
    v
Backend and REST Handlers
    |
    v
Domain Model
    |
    v
JSON Data Persistence
```

### Domain Model

| Class | Responsibility |
|---|---|
| TournamentResult | Stores tournament results and calculates event scores. |
| Player | Manages individual tournament history and accumulated ratings. |
| Club | Manages club members and calculates club ratings. |
| RatingSystem | Manages players, clubs, membership, and rankings. |

### Class Dependencies

```
RatingSystem
    ├── Player
    │     └── TournamentResult
    └── Club
          └── Player
```

### Frontend and Backend Communication

```
HmaPage
    ↓
HmaApi
    ↓
REST API
    ↓
Server Handlers
    ↓
RatingSystem
```

The browser frontend uses two main classes:

- `HmaPage` manages user interactions, page navigation, and webpage updates.
- `HmaApi` manages HTTP requests, response validation, and error handling through a reusable request method.

The backend handlers connect API requests to the domain model, while `AppService` manages application state and persistence.

## 6. Technical Stack

| Technology | Purpose |
|---|---|
| TypeScript | Frontend and backend development |
| HTML and CSS | Web interface |
| Node.js | Backend runtime |
| REST API | Frontend and backend communication |
| Chart.js | Data visualization |
| Zod | Data validation |
| JSON | Local data persistence |
| esbuild | Frontend bundling |
| Vitest | Automated software testing |
| Biome | Code quality and formatting |
| pnpm | Dependency management |

## 7. Design Strengths

### Reusable Rating Calculations

Individual event scores are calculated by `TournamentResult`.

The `Player` and `Club` classes reuse these calculations instead of implementing the rating formula independently. This reduces code duplication and makes future changes to the rating algorithm easier.

### Centralized Membership Management

Club membership rules are managed by `RatingSystem`.

The model prevents players from joining multiple clubs at the same time, rather than repeating this rule across frontend components and API handlers.

### Separation of Responsibilities

The frontend, API handlers, domain model, and persistence logic are separated into different components. This allows individual parts of the application to be tested and maintained independently.

## 8. Project Structure

```
HMA-Rating-System/
├── src/
│   ├── browser.ts
│   ├── hma.ts
│   ├── result.ts
│   ├── start.ts
│   └── server/
│       ├── framework/
│       ├── handlers.ts
│       ├── routes.ts
│       ├── service.ts
│       └── persistence.ts
├── public/
│   ├── index.html
│   └── images/
├── test/
├── API.md
├── DEV.md
├── FRAMEWORK.md
├── package.json
├── pnpm-lock.yaml
└── README.md
```

## 9. Installation and Usage

### Requirements

- Node.js 24.x
- pnpm 10.x
- Git

### Install Dependencies

Open a terminal in the project directory and run:

```
pnpm install --frozen-lockfile
```

### Start the Application

```
pnpm start
```

Open the following address in a web browser:

http://localhost:3000

The server automatically builds and serves the frontend.

If no saved data is available, the application starts with an empty rating system.

### Run Tests

```
pnpm test
```

### Generate a Test Coverage Report

```
pnpm test:cover
```

### Type Checking

```
pnpm build
```

## 10. Technical Documentation

- [API Documentation](API.md) — API endpoints, request and response formats, and error handling.
- [Development Guide](DEV.md) — Development environment, project commands, and project attribution.
- [REST Framework Documentation](FRAMEWORK.md) — HTTP server, routing, and request handling.

## 11. Demo Video

[Watch the HMA Rating System Demo on YouTube](https://youtu.be/kMPJMP7ieHY) (might be hidden since privacy)

## 12. Current Limitations

HMA Rating System is currently a functional prototype.

The current rating algorithm evaluates accumulated tournament performance, but does not yet account for differences in opponent strength or tournament difficulty.

The web interface supports the main application features, but its visual design and frontend organization can still be improved.

The application currently uses local JSON files for data persistence.

I plan to continue developing this project, with future improvements focusing on rating accuracy, frontend design, software architecture, and data management.

## 13. Project Status

The current version demonstrates the core functionality of the HMA Rating System.

This project combines my interests in historical martial arts, applied mathematics, and software development. The long-term goal is to develop a practical platform for tracking and evaluating competitive martial arts performance.