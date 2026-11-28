# HMA Rating API

Every response body is JSON. Every failure response has the body `{ "error": "<message>" }`.

This document describes the contract of the HMA Rating backend: what a client sends, what the service returns, and how a request can fail.

## `GET /health`

Reports whether the backend service is running.

| | |
|---|---|
| Method | `GET` |
| Path | `/health` |
| Parameters | none |
| Success | `200` with `{ "ok": true, "service": string }`. |
| Failures | none |

## `GET /players`

Lists every player registered in the rating system.

| | |
|---|---|
| Method | `GET` |
| Path | `/players` |
| Parameters | none |
| Success | `200` with a JSON array of player objects `{ "id": string, "name": string, "registeredTime": string, "results": result[] }`. An empty rating system returns an empty array. |
| Failures | none |

## `GET /players/:id`

Returns one registered player.

| | |
|---|---|
| Method | `GET` |
| Path | `/players/:id`, where `:id` is the requested player id |
| Parameters | none |
| Success | `200` with `{ "id": string, "name": string, "registeredTime": string, "results": result[] }`. |
| Failures | `404` when no player has the requested id. |

## `POST /players`

Adds a new player to the rating system.

| | |
|---|---|
| Method | `POST` |
| Path | `/players` |
| Body | `{ "id": string, "name": string, "registeredTime": string }`. All three fields must be strings. |
| Success | `201` with the added player `{ "id": string, "name": string, "registeredTime": string, "results": [] }`. |
| Failures | `400` when the body is not an object or required fields are missing or have the wrong type. `409` when another player already has the same id. `500` when the player was added but the updated rating system could not be saved to disk. |

## `POST /players/:id/results`

Records one tournament result for a player.

| | |
|---|---|
| Method | `POST` |
| Path | `/players/:id/results`, where `:id` is the player receiving the result |
| Body | `{ "eventId": string, "weapon": string, "opponentsDefeated": number, "roundsWon": number, "roundsLost": number }`. `weapon` must be a supported weapon category. The three tournament counts must be non-negative whole numbers. |
| Success | `201` with the recorded tournament result. |
| Failures | `404` when the player does not exist. `400` when the body is malformed, the weapon category is invalid, or a tournament count is negative or not a whole number. `500` when the result was recorded but the updated rating system could not be saved to disk. |

Supported weapon categories are `longsword`, `longblade`, `rapier`, `rapier-dagger`, `single-hand-sword`, `single-hand-blade`, and `sword-buckler`.

## `GET /rankings/:weapon`

Returns the long-term ranking for one weapon category.

| | |
|---|---|
| Method | `GET` |
| Path | `/rankings/:weapon` |
| Parameters | `weapon` (path): one supported weapon category. |
| Success | `200` with a JSON array of `{ "playerId": string, "name": string, "rating": number }`, ordered from highest rating to lowest. |
| Failures | `400` when the weapon category is not supported. `404` when no tournament results have been recorded for that weapon category. |

## `GET /players/:id/profile`

Returns one registered player's competitive profile, including tournament results, weapon ratings, and total rounds won and lost.

| | |
|---|---|
| Method | `GET` |
| Path | `/players/:id/profile` |
| Parameters | `id` (path): the requested player id. |
| Success | `200` with `{ "id": string, "name": string, "registeredTime": string, "weaponRatings": { "weapon": string, "rating": number }[], "results": result[], "totalRoundsWon": number, "totalRoundsLost": number }`. Each result also includes `eventScore`. |
| Failures | `404` when the player does not exist. |

## `GET /clubs`

Lists all existing clubs and their members.

| | |
|---|---|
| Method | `GET` |
| Path | `/clubs` |
| Parameters | none |
| Success | `200` with a JSON array of `{ "id": string, "name": string, "memberIds": string[] }`. An empty system returns an empty array. |
| Failures | none |

## `POST /clubs/:id/members`

Adds a registered player to an existing club. A player can only belong to one club at a time.

| | |
|---|---|
| Method | `POST` |
| Path | `/clubs/:id/members`, where `:id` is the club id |
| Body | `{ "playerId": string }`. |
| Success | `201` with `{ "clubId": string, "playerId": string }`. The updated membership is saved to disk. |
| Failures | `400` when the body is invalid or playerId is not a string. `404` when the player or club does not exist. `409` when the player already belongs to a club. `500` when saving fails. |

## `DELETE /clubs/:id/members/:playerId`

Removes a player from their current club.

| | |
|---|---|
| Method | `DELETE` |
| Path | `/clubs/:id/members/:playerId` |
| Parameters | `id` (path): the club id. `playerId` (path): the player id. |
| Success | `200` with `{ "clubId": string, "playerId": string }`. The updated membership is saved to disk. |
| Failures | `404` when the club does not exist or the player is not a member of that club. `500` when saving fails. |

## `GET /clubs/:id/ratings/:weapon`

Returns the accumulated club rating for one weapon category, calculated from its members' ratings.

| | |
|---|---|
| Method | `GET` |
| Path | `/clubs/:id/ratings/:weapon` |
| Parameters | `id` (path): the club id. `weapon` (path): one supported weapon category. |
| Success | `200` with `{ "clubId": string, "weapon": string, "rating": number }`. The rating is the sum of members' accumulated ratings for that weapon. |
| Failures | `400` when the weapon category is invalid. `404` when the club does not exist or no members have tournament results for that weapon. |


## `POST /clubs`

Creates a new club in the rating system.

| | |
|---|---|
| Method | `POST` |
| Path | `/clubs` |
| Body | `{ "id": string, "name": string }`. Both fields must be strings. |
| Success | `201` with `{ "id": string, "name": string, "memberIds": [] }`. The new club is saved to disk. |
| Failures | `400` when the body is invalid. `409` when the club id already exists. `500` when saving fails. |

## `DELETE /clubs/:id`

Deletes an existing club without deleting its players or tournament results.

| | |
|---|---|
| Method | `DELETE` |
| Path | `/clubs/:id`, where `:id` is the requested club id |
| Parameters | `id` (path): the club id. |
| Success | `200` with `{ "id": string, "name": string }`. The deletion is saved to disk. |
| Failures | `404` when the club does not exist. `500` when saving fails. |

## Persistence

The complete rating system is saved after a successful `POST /players` or `POST /players/:id/results`.

When the service starts, it loads the saved JSON file. If no save file exists, the service starts with an empty rating system.

A saved file that is malformed or contains data that would break the model's invariants is rejected instead of being restored.