# HMA Rating
## World wide player ranking base on rating system

HMA Rating is an application for tracking each players longterm competitive performance for historical fencing (historical martial arts) players. The system records each tournament results in a fix set of weapon kinds, such as longswords(defined as 120cm-140cm with to edge), etc. 

For each tournament result, the application records how many opponents a player defeated and the total number of rounds they won and lost (which effect more). These results are used to calculate a score that is added to the player's rating for that weapon category.

The code should work for historical martial arts players, clubs, and tournament organizers who want to compare competitive performance over multiple events instead of judging a player from a single tournament. Because players may join in more than one weapon, the system tracks ratings separately for each category and can use those accumulated ratings to produce world rankings.

Firstly, I set the weigthed algorithm as

       ` 5*[defeated opponent] + 2.5*[won round] - 2.5*[lost round] `

though interview (T3) it might change.
      
The current rating formula is:

      ` 5*[defeated opponent + 1] * (1 + 2*[won round - lost round] / [won round + lost round]) -5 `

If a tournament result has 0 rounds won and 0 rounds lost, its event score is 0, because there is no round performance to use in the multiplier.

## User Interview
I interviewed a historical martial artist Sihong who is familiar
with tournament competition. The interview help to decide how tournament
performance count in rating

1. Sihong think that round performance (winround - loseround/totalround) should have a strong influence on rating because martial arts care both hitting an opponent and avoiding being hit. 
   
   net round performance should act as a multiplier on the score gained from defeating opponents.

2. Tournament score should be negative if a bad performance happen. Otherwise, player who have race for a longer time will take advantage by having more recorded tournaments.

3. Also need to see accumulated rounds won and accumulated rounds lost. dispite of total rating


## User Stories

### Story 1: View registered player

#### Statement

As a HMA player or organizer, I want to view the players registered in the rating system and their basic registration information, so that I can see who is currently being tracked.

#### Success Criteria

1. Given a rating system containing registered players, once view the player list, then I get exactly those players.
2. Given a registered player, I can see their basic information like registered time
3. Given an empty rating system, when I view the player list, then I get an empty collection.

#### Error Criteria

1. Given a rating system that does not contain a requested player id, when I request that player, then the operation reports an error outcome.

### Story 2: Add a player

#### Statement

As a tournament organizer, I want to add a new player to the rating system,so that their tournament performance can be tracked over time.

#### Success Criteria

1. Given an empty rating system, when I add a player with a new id, then that player appears in the collection.
2. Given a rating system with existing players, when adding a player with a different id, then the new player is added without removing any existing players.
3. Given a newly added player, Once view their tournament results, then their result collection is initially empty.

#### Error Criteria

1. Given a rating system that already contains a player with a certain id, when I try to add another player with the same id, then the operation reports an error outcome and the collection is unchanged.

### Story 3: Record a tournament result

#### Statement

As a tournament organizer, I want to record a player's tournament result, so that the result will contribute to their long-term rating. 

#### Success Criteria

Given a registered player, when I add a valid tournament result for that player, then the result is added to the player's tournament history. 

Given a tournament result, when it is successfully recorded, then the result stores the event id, weapon category, opponents defeated, rounds won, and rounds lost.

Given a tournament result belonging to a weapon category, when the result is successfully added, then it is recorded under the same weapon category. 

#### Error Criteria

Given a tournament result with a negative or non-whole number of opponents defeated, rounds won, or rounds lost, when I try to add the result to a player, then the operation reports an error outcome and the result is not added. 
Given a player id that is not registered, when I try to record a tournament result for that player, then the operation reports an error outcome. 


### Story 4: View a weapon ranking

#### Statement

As a HMA player, I want to view the long-term ranking for a weapon category, so that I can compare competitors using their accumulated results.

#### Success Criteria

1. Given players with tournament results in one weapon category, when ask about a specific weapon's ranking, then players are ordered from the highest accumulated rating to the lowest.
2. Given a player with results in multiple weapon categories, when I request the ranking for one category, then only results from that category contribute to that player's rating.
3. Given a poor tournament performance, when its event score is calculated, then the score may be negative and reduce the player's long-term rating.
4. Given a tournament result with no rounds won and no rounds lost, when its event score is calculated, then the event score is 0.

#### Error Criteria

1. Given a weapon category with no recorded tournament results, it should returns an error outcome because there is no ranking data for that category.

### Story 5: Save rating system state

#### Statement

As a tournament organizer, I want the rating system to save its current state, so that player and tournament information will not be lost when the application stops.

#### Success Criteria

1. Given a rating system containing registered players, when the system state changes successfully, then the updated player information is saved.
2. Given a player with tournament results, when a new tournament result is successfully added, then the updated tournament history is saved.
3. Given saved rating system data, when the application stops, then the saved data remains available for a later restart.

#### Error Criteria

1. Given that the save file cannot be written, when the system tries to save a successful change, then the operation reports an error outcome.


### Story 6: Load and restore rating system state

#### Statement

As a tournament organizer, I want the rating system to load previously saved data when it starts, so that I can continue using the players and tournament results recorded before.

#### Success Criteria

1. Given a valid saved rating system, when the application starts, then the previously registered players are restored.
2. Given saved tournament results for a player, when the application starts, then those tournament results are restored with the player.
3. Given that no save file exists, when the application starts, then the rating system starts with an empty player collection.

#### Error Criteria

1. Given a save file that is not valid or contains data that would break the rating system's collection invariant, when the application tries to load it, then the operation reports an error outcome and the invalid data is not restored.

### Story 7: View player competitive profile

#### Statement

As a HMA player or organizer, I want to view a player's long-term competitive performance for each weapon category, so that I can understand their performance beyond individual tournament results.

#### Success Criteria

1. Given a player with tournament results in one or more weapon categories, when I view their competitive profile, then I can see which weapon categories they have competed in.
2. Given a player with tournament results in a weapon category, when I view that weapon's performance, then I can see the player's accumulated rating for that weapon.
3. Given a player with multiple tournament results in a weapon category, when I view their competitive profile, then I can see the tournament results that contribute to that weapon's rating.
4. Given a player with tournament results, when I view their competitive profile, then I can see their accumulated rounds won and accumulated rounds lost.

#### Error Criteria

1. Given a player id that is not registered, when I request that player's competitive profile, then the operation reports an error outcome.



### Story 8: Club Management and Rating

#### Statement

As an HMA user, I want to create, join, leave, and delete clubs, and view the overall club rankings, so that I can participate in a club and compare its members' long-term competitive performance with other clubs.

A player can only belong to one club at a time. Individual weapon ratings are calculated from the accumulated ratings of club members for that weapon. The overall club rating includes tournament results from all weapon categories.

#### Success Criteria

1. Given a valid club ID and name, when I create a club, then the club is registered and appears in the club list.

2. Given an existing club, when I delete it, then the club is removed without deleting its players or tournament results.

3. Given a registered player who does not belong to a club, when the player joins an existing club, then the player becomes a member of that club.

4. Given a player who belongs to a club, when the player leaves that club, then the player is removed from its member list and can join another club.

5. Given a club containing members with tournament results, when I request the club rating for a weapon category, then the rating is calculated as the sum of its members' accumulated ratings for that weapon.

6. Given that a club member records new tournament results, when the club rating is viewed again, then the updated player rating contributes to the club rating.

7. Given players with results in different weapon categories, when I request a club rating for one weapon, then only results from that weapon category contribute.

8. Given existing clubs, when I view the overall club rankings, then the total rating of each club is calculated from all tournament results of its members across all weapon categories.

9. Given clubs with different total ratings, when I view the overall club rankings, then clubs are displayed from highest total rating to lowest. Clubs with equal ratings are ordered alphabetically by club name.

10. Given a club without tournament results, when I view the overall rankings, then the club is displayed with a total rating of 0.

11. Given a club in the overall rankings, when I select that club, then its registered members are displayed.

12. Given a change in club membership or a new tournament result, when I view the club rankings again, then the total ratings reflect the current data.

13. Given saved club membership and tournament results, when the service restarts, then the restored data is used to calculate the overall club rankings.

#### Error Criteria

1. Given an existing club ID, when I try to create another club with the same ID, then the operation reports an error and no duplicate club is created.

2. Given a club ID that does not exist, when I try to delete that club, then the operation reports an error and no club is removed.

3. Given a player ID or club ID that does not exist, when I try to join a club, then the operation reports an error and club membership is unchanged.

4. Given a player who already belongs to a club, when the player attempts to join another club without leaving the current one, then the operation reports an error.

5. Given a player who is not a member of the requested club, when the player attempts to leave, then the operation reports an error and membership is unchanged.

6. Given a club with no members having tournament results for the requested weapon, when I request its individual weapon rating, then the operation reports an error.

7. Given an invalid weapon category, when I request a club rating for that weapon, then the operation reports an error.


## Final Design

### Classes and Dependencies

The HMA Rating System uses four main domain classes:

- `TournamentResult` stores tournament data and calculates event scores.
- `Player` manages an athlete's results and accumulated ratings.
- `Club` manages members and calculates club ratings.
- `RatingSystem` manages players, clubs, membership, and rankings.

The main dependencies are:

```text
RatingSystem → Player → TournamentResult
             → Club → Player

HmaPage → HmaApi → Server Handlers → RatingSystem
```

The browser frontend uses two classes. `HmaPage` handles user interactions and updates the webpage. `HmaApi` uses one generic `request()` method to send HTTP requests, validate JSON responses, and report errors.

The server handlers connect API requests to the domain model, while `AppService` manages persistence.

### Design Strengths

**1. Reusing rating calculations**

`TournamentResult` calculates individual event scores. `Player` and `Club` reuse these calculations through their rating methods instead of implementing the scoring formula again.

This avoids duplicated calculations and makes the rating rules easier to change.

**2. Centralized membership management**

`RatingSystem` manages club membership and prevents players from joining multiple clubs at the same time.

The rule is enforced by the model instead of being repeated in the frontend or individual API handlers.

### Design Weaknesses
**1. Limited Webpage Design**

The current webpage has a simple layout and limited visual design. Although it supports the required functions, the interface could be more attractive and easier to navigate.

In the future, I could improve the CSS, add better visual elements, and make the navigation between pages more intuitive.

**2. Too Many Responsibilities in HmaPage**

The current browser.ts contains most of the frontend logic, and HmaPage handles many different pages and user interactions. This makes the file relatively large, and changing the webpage design may also require changes to the TypeScript code.

In the future, I could separate the frontend into smaller modules for player management, club management, and page navigation. This would make the code easier to update and maintain.

## Demo Video

[Watch the HMA Rating System Demo](https://youtu.be/kMPJMP7ieHY)

### Project Specification

The project specifications can be found in [ELMS](https://elms.ltic.ubc.ca/#/2026w1/cpsc-210/project).

### Repository Mechanics

The mechanics of working with this repository can be found in [DEV.md](DEV.md).

For Phase 1 you will mainly edit this file and add new model files to your `src/` directory and test files in your `test/` directory.Most of the provided files will be used in Phase 2 and Phase 3 (specifically the Framework files, described in [FRAMEWORK.md](FRAMEWORK.md)). 

