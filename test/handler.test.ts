
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { dispatch } from "../src/server/framework/router";
import { routes } from "../src/server/routes";
import { type AppService, loadRatingSystem, startService } from "../src/server/service";
import { Club } from "../src/hma";

let tempDir: string;
let saveFile: string;
let service: AppService;

beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "hma-test-"));
    saveFile = join(tempDir, "hma.json");
    service = await startService(saveFile);
});

afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
});

describe("Story 1: View registered player", () => {
    test("GET /players returns the registered players", async () => {
        const response = await dispatch(routes, service, "GET", "/players", undefined);

        expect(response.status).toBe(200);
        expect(response.body).toEqual([]);
    });

    test("GET /players/:id returns 404 for unknown player", async () => {
        const response = await dispatch(routes, service, "GET", "/players/missing", undefined);

        expect(response.status).toBe(404);
        expect(response.body).toEqual({
            error: "player dosn't exist",
        });
    });
});

describe("Story 2: Add a player", () => {
    test("POST /players adds a player", async () => {
        const response = await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-10-30",
        });

        expect(response.status).toBe(201);

        const players = service.system.getPlayersList();
        expect(players).toHaveLength(1);
        expect(players[0]?.getId()).toBe("p1");
    });

    test("POST /players returns 409 for duplicate id", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-10-30",
        });

        const response = await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Bob",
            registeredTime: "2026-10-30",
        });

        expect(response.status).toBe(409);
        expect(response.body).toEqual({
            error: "player id already exists",
        });
    });
});

describe("Story 3: Record tournament result", () => {
    test("POST /players/:id/results records a result", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-10-30",
        });

        const response = await dispatch(routes, service, "POST", "/players/p1/results", {
            eventId: "event1",
            weapon: "longsword",
            opponentsDefeated: 2,
            roundsWon: 6,
            roundsLost: 2,
        });

        expect(response.status).toBe(201);

        const player = service.system.getPlayer("p1");

        expect(player.ok).toBe(true);

        if (player.ok) {
            expect(player.value.getResults()).toHaveLength(1);
        }
    });

    test("POST result returns 400 for invalid tournament values", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-10-30",
        });

        const response = await dispatch(routes, service, "POST", "/players/p1/results", {
            eventId: "event1",
            weapon: "longsword",
            opponentsDefeated: -1,
            roundsWon: 6,
            roundsLost: 2,
        });

        expect(response.status).toBe(400);
        expect(response.body).toEqual({
            error: "tournament values must be whole numbers greater than or equal to 0",
        });
    });
});

describe("Story 4: View a weapon ranking", () => {
    test("GET /rankings/:weapon returns ranking", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-10-30",
        });

        await dispatch(routes, service, "POST", "/players/p1/results", {
            eventId: "event1",
            weapon: "longsword",
            opponentsDefeated: 2,
            roundsWon: 6,
            roundsLost: 2,
        });

        const response = await dispatch(routes, service, "GET", "/rankings/longsword", undefined);

        expect(response.status).toBe(200);
        expect(response.body).toEqual([
            {
                playerId: "p1",
                name: "Alice",
                rating: 25,
            },
        ]);
    });

    test("GET ranking returns 404 when there is no ranking data", async () => {
        const response = await dispatch(routes, service, "GET", "/rankings/longsword", undefined);

        expect(response.status).toBe(404);
        expect(response.body).toEqual({
            error: "no ranking data for this weapon",
        });
    });
});

describe("Story 5: Save rating system state", () => {
    test("successful change is saved to disk", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-10-30",
        });

        const restarted = await startService(saveFile);

        const response = await dispatch(routes, restarted, "GET", "/players/p1", undefined);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            id: "p1",
            name: "Alice",
            registeredTime: "2026-10-30",
            results: [],
        });
    });

    test("save failure returns 500", async () => {
        const badFile = join(tempDir, "cannot-write.json");

        await mkdir(badFile);

        service = await startService(join(tempDir, "normal.json"));
        service.saveFile = badFile;

        const response = await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-10-30",
        });

        expect(response.status).toBe(500);
    });
});

describe("Story 6: Load and restore rating system state", () => {
    test("missing save file starts with an empty system", async () => {
        const freshFile = join(tempDir, "missing.json");

        const freshService = await startService(freshFile);

        const response = await dispatch(routes, freshService, "GET", "/players", undefined);

        expect(response.status).toBe(200);
        expect(response.body).toEqual([]);
    });

    test("invalid tournament data is skipped while the service continues", async () => {
        await writeFile(
            saveFile,
            JSON.stringify({
                players: [
                    {
                        id: "p1",
                        name: "Alice",
                        registeredTime: "2026-10-30",
                        results: [
                            {
                                eventId: "event1",
                                weapon: "longsword",
                                opponentsDefeated: -10,
                                roundsWon: 2,
                                roundsLost: 1,
                            },
                        ],
                    },
                ],
            }),
        );

        const restarted = await startService(saveFile);

        const player = restarted.system.getPlayer("p1");

        expect(player.ok).toBe(true);

        if (player.ok) {
            expect(player.value.getName()).toBe("Alice");
            expect(player.value.getResults()).toHaveLength(0);
        }
    });
});

describe("Story 7: View player competitive profile", () => {
    test("GET /players/:id/profile returns the player profile", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-10-30",
        });

        await dispatch(routes, service, "POST", "/players/p1/results", {
            eventId: "event1",
            weapon: "longsword",
            opponentsDefeated: 2,
            roundsWon: 6,
            roundsLost: 2,
        });

        const response = await dispatch(
            routes,
            service,
            "GET",
            "/players/p1/profile",
            undefined,
        );

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            id: "p1",
            name: "Alice",
            registeredTime: "2026-10-30",
            weaponRatings: [
                {
                    weapon: "longsword",
                    rating: 25,
                },
            ],
            results: [
                {
                    eventId: "event1",
                    weapon: "longsword",
                    opponentsDefeated: 2,
                    roundsWon: 6,
                    roundsLost: 2,
                    eventScore: 25,
                },
            ],
            totalRoundsWon: 6,
            totalRoundsLost: 2,
        });
    });

    test("GET profile returns 404 for unknown player", async () => {
        const response = await dispatch(
            routes,
            service,
            "GET",
            "/players/missing/profile",
            undefined,
        );

        expect(response.status).toBe(404);
        expect(response.body).toEqual({
            error: "player dosn't exist",
        });
    });
});

describe("Story 8: Club membership and rating", () => {
    beforeEach(() => {
        service.system.addClub(new Club("c1", "Club A"));
        service.system.addClub(new Club("c2", "Club B"));
    });

    test("GET /clubs returns all clubs", async () => {
        const response = await dispatch(routes, service, "GET", "/clubs", undefined);

        expect(response.status).toBe(200);
        expect(response.body).toEqual([
            { id: "c1", name: "Club A", memberIds: [], totalRating: 0 },
            { id: "c2", name: "Club B", memberIds: [], totalRating: 0 },
        ]);
    });

    test("POST /clubs/:id/members adds a player to a club", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-11-28",
        });

        const response = await dispatch(routes, service, "POST", "/clubs/c1/members", {
            playerId: "p1",
        });

        expect(response.status).toBe(201);
        expect(response.body).toEqual({
            clubId: "c1",
            playerId: "p1",
        });

        const club = service.system.getClub("c1");

        if (club.ok) {
            expect(club.value.getMembers()).toHaveLength(1);
            expect(club.value.getMembers()[0]?.getId()).toBe("p1");
        }
    });

    test("POST join returns 400 for invalid request body", async () => {
        const response = await dispatch(routes, service, "POST", "/clubs/c1/members", {
            playerId: 123,
        });

        expect(response.status).toBe(400);
        expect(response.body).toEqual({
            error: "playerId must be a string",
        });
    });

    test("POST join returns 404 for unknown player or club", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-11-28",
        });

        const missingPlayer = await dispatch(routes, service, "POST", "/clubs/c1/members", {
            playerId: "missing",
        });

        expect(missingPlayer.status).toBe(404);
        expect(missingPlayer.body).toEqual({
            error: "player dosn't exist",
        });

        const missingClub = await dispatch(routes, service, "POST", "/clubs/missing/members", {
            playerId: "p1",
        });

        expect(missingClub.status).toBe(404);
        expect(missingClub.body).toEqual({
            error: "club doesn't exist",
        });

        const club = service.system.getClub("c1");

        if (club.ok) {
            expect(club.value.getMembers()).toHaveLength(0);
        }
    });

    test("POST join returns 409 when player already belongs to a club", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-11-28",
        });

        await dispatch(routes, service, "POST", "/clubs/c1/members", {
            playerId: "p1",
        });

        const response = await dispatch(routes, service, "POST", "/clubs/c2/members", {
            playerId: "p1",
        });

        expect(response.status).toBe(409);
        expect(response.body).toEqual({
            error: "player already belongs to a club",
        });

        const club = service.system.getClub("c2");

        if (club.ok) {
            expect(club.value.getMembers()).toHaveLength(0);
        }
    });

    test("DELETE member removes a player and allows joining another club", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-11-28",
        });

        await dispatch(routes, service, "POST", "/clubs/c1/members", {
            playerId: "p1",
        });

        const response = await dispatch(
            routes,
            service,
            "DELETE",
            "/clubs/c1/members/p1",
            undefined,
        );

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            clubId: "c1",
            playerId: "p1",
        });

        const joined = await dispatch(routes, service, "POST", "/clubs/c2/members", {
            playerId: "p1",
        });

        expect(joined.status).toBe(201);
    });

    test("DELETE member returns 404 when player is not in that club", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-11-28",
        });

        await dispatch(routes, service, "POST", "/clubs/c1/members", {
            playerId: "p1",
        });

        const response = await dispatch(
            routes,
            service,
            "DELETE",
            "/clubs/c2/members/p1",
            undefined,
        );

        expect(response.status).toBe(404);
        expect(response.body).toEqual({
            error: "player is not a member of this club",
        });

        const club = service.system.getClub("c1");

        if (club.ok) {
            expect(club.value.getMembers()).toHaveLength(1);
        }
    });

    test("GET club rating sums members' results and updates automatically", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-11-28",
        });

        await dispatch(routes, service, "POST", "/players", {
            id: "p2",
            name: "Bob",
            registeredTime: "2026-11-28",
        });

        await dispatch(routes, service, "POST", "/clubs/c1/members", {
            playerId: "p1",
        });

        await dispatch(routes, service, "POST", "/clubs/c1/members", {
            playerId: "p2",
        });

        await dispatch(routes, service, "POST", "/players/p1/results", {
            eventId: "e1",
            weapon: "longsword",
            opponentsDefeated: 2,
            roundsWon: 6,
            roundsLost: 2,
        });

        await dispatch(routes, service, "POST", "/players/p2/results", {
            eventId: "e2",
            weapon: "longsword",
            opponentsDefeated: 1,
            roundsWon: 3,
            roundsLost: 1,
        });

        await dispatch(routes, service, "POST", "/players/p2/results", {
            eventId: "e3",
            weapon: "rapier",
            opponentsDefeated: 1,
            roundsWon: 2,
            roundsLost: 0,
        });

        const first = await dispatch(
            routes, service, "GET", "/clubs/c1/ratings/longsword", undefined
        );

        expect(first.status).toBe(200);
        expect(first.body).toEqual({
            clubId: "c1",
            weapon: "longsword",
            rating: 40,
        });

        const rapier = await dispatch(
            routes, service, "GET", "/clubs/c1/ratings/rapier", undefined
        );

        expect(rapier.status).toBe(200);
        expect(rapier.body).toEqual({
            clubId: "c1",
            weapon: "rapier",
            rating: 25,
        });

        await dispatch(routes, service, "POST", "/players/p1/results", {
            eventId: "e4",
            weapon: "longsword",
            opponentsDefeated: 1,
            roundsWon: 2,
            roundsLost: 0,
        });

        const updated = await dispatch(
            routes, service, "GET", "/clubs/c1/ratings/longsword", undefined
        );

        expect(updated.status).toBe(200);
        expect(updated.body).toEqual({
            clubId: "c1",
            weapon: "longsword",
            rating: 65,
        });
    });

    test("GET club rating returns 404 for missing rating data or club", async () => {
        const noResults = await dispatch(
            routes, service, "GET", "/clubs/c1/ratings/longsword", undefined
        );

        expect(noResults.status).toBe(404);
        expect(noResults.body).toEqual({
            error: "no club rating data for this weapon",
        });

        const missingClub = await dispatch(
            routes, service, "GET", "/clubs/missing/ratings/longsword", undefined
        );

        expect(missingClub.status).toBe(404);
        expect(missingClub.body).toEqual({
            error: "club doesn't exist",
        });
    });

    test("GET club rating returns 400 for invalid weapon", async () => {
        const response = await dispatch(
            routes, service, "GET", "/clubs/c1/ratings/invalid", undefined
        );

        expect(response.status).toBe(400);
        expect(response.body).toEqual({
            error: "invalid weapon category",
        });
    });

    test("club membership persists across restart and leaving is saved", async () => {
        await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-11-28",
        });

        await dispatch(routes, service, "POST", "/clubs/c1/members", {
            playerId: "p1",
        });

        const restarted = await startService(saveFile);

        const clubs = await dispatch(
            routes, restarted, "GET", "/clubs", undefined
        );

        expect(clubs.status).toBe(200);
        expect(clubs.body).toEqual([
            { id: "c1", name: "Club A", memberIds: ["p1"], totalRating: 0 },
            { id: "c2", name: "Club B", memberIds: [], totalRating: 0 },
        ]);

        const left = await dispatch(
            routes, restarted, "DELETE", "/clubs/c1/members/p1", undefined
        );

        expect(left.status).toBe(200);

        const restartedAgain = await startService(saveFile);

        const afterLeaving = await dispatch(
            routes, restartedAgain, "GET", "/clubs", undefined
        );

        expect(afterLeaving.status).toBe(200);
        expect(afterLeaving.body).toEqual([
            { id: "c1", name: "Club A", memberIds: [], totalRating: 0 },
            { id: "c2", name: "Club B", memberIds: [], totalRating: 0 },
        ]);
    });

    test("POST /clubs creates a new club", async () => {
        const response = await dispatch(routes, service, "POST", "/clubs", {
            id: "c3",
            name: "Club C",
        });

        expect(response.status).toBe(201);
        expect(response.body).toEqual({
            id: "c3",
            name: "Club C",
            memberIds: [],
        });

        const club = service.system.getClub("c3");

        expect(club.ok).toBe(true);

        const restarted = await startService(saveFile);
        expect(restarted.system.getClub("c3").ok).toBe(true);
    });

    test("POST /clubs returns 409 for duplicate club id", async () => {
        const response = await dispatch(routes, service, "POST", "/clubs", {
            id: "c1",
            name: "Another Club",
        });

        expect(response.status).toBe(409);
        expect(response.body).toEqual({
            error: "club id already exists",
        });

        expect(service.system.getClubsList()).toHaveLength(2);
    });

    test("POST /clubs returns 400 for invalid body", async () => {
        const response = await dispatch(routes, service, "POST", "/clubs", {
            id: 123,
            name: "Club C",
        });

        expect(response.status).toBe(400);
        expect(response.body).toEqual({
            error: "club information is invalid",
        });
    });

    test("DELETE /clubs/:id removes a club and saves the change", async () => {
        const response = await dispatch(
            routes, service, "DELETE", "/clubs/c1", undefined
        );

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            id: "c1",
            name: "Club A",
        });

        expect(service.system.getClub("c1").ok).toBe(false);

        const restarted = await startService(saveFile);

        expect(restarted.system.getClub("c1").ok).toBe(false);
        expect(restarted.system.getClub("c2").ok).toBe(true);
    });

    test("DELETE /clubs/:id returns 404 for unknown club", async () => {
        const response = await dispatch(
            routes, service, "DELETE", "/clubs/missing", undefined
        );

        expect(response.status).toBe(404);
        expect(response.body).toEqual({
            error: "club doesn't exist",
        });

        expect(service.system.getClubsList()).toHaveLength(2);
    });

    test("GET /clubs ranks clubs by total rating across all weapons", async () => {

        const clubC = await dispatch(routes, service, "POST", "/clubs", {
            id: "c3",
            name: "Club C",
        });

        expect(clubC.status).toBe(201);

        const player1 = await dispatch(routes, service, "POST", "/players", {
            id: "p1",
            name: "Alice",
            registeredTime: "2026-11-29",
        });

        const player2 = await dispatch(routes, service, "POST", "/players", {
            id: "p2",
            name: "Bob",
            registeredTime: "2026-11-29",
        });

        expect(player1.status).toBe(201);
        expect(player2.status).toBe(201);

        const joinA = await dispatch(
            routes,
            service,
            "POST",
            "/clubs/c1/members",
            { playerId: "p1" }
        );

        const joinB = await dispatch(
            routes,
            service,
            "POST",
            "/clubs/c2/members",
            { playerId: "p2" }
        );

        expect(joinA.status).toBe(201);
        expect(joinB.status).toBe(201);

        const longsword = await dispatch(
            routes,
            service,
            "POST",
            "/players/p1/results",
            {
                eventId: "event1",
                weapon: "longsword",
                opponentsDefeated: 2,
                roundsWon: 2,
                roundsLost: 2,
            }
        );

        const rapier = await dispatch(
            routes,
            service,
            "POST",
            "/players/p1/results",
            {
                eventId: "event2",
                weapon: "rapier",
                opponentsDefeated: 3,
                roundsWon: 2,
                roundsLost: 2,
            }
        );

        const longblade = await dispatch(
            routes,
            service,
            "POST",
            "/players/p2/results",
            {
                eventId: "event3",
                weapon: "longblade",
                opponentsDefeated: 6,
                roundsWon: 2,
                roundsLost: 2,
            }
        );

        expect(longsword.status).toBe(201);
        expect(rapier.status).toBe(201);
        expect(longblade.status).toBe(201);

        const response = await dispatch(
            routes,
            service,
            "GET",
            "/clubs",
            undefined
        );

        expect(response.status).toBe(200);

        // Club B: 30
        // Club A: 10 + 15 = 25
        // Club C: 0 (no members or results)
        expect(response.body).toEqual([
            {
                id: "c2",
                name: "Club B",
                memberIds: ["p2"],
                totalRating: 30,
            },
            {
                id: "c1",
                name: "Club A",
                memberIds: ["p1"],
                totalRating: 25,
            },
            {
                id: "c3",
                name: "Club C",
                memberIds: [],
                totalRating: 0,
            },
        ]);
    });
});
