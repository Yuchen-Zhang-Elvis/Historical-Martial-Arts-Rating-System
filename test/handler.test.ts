import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { dispatch } from "../src/server/framework/router";
import { routes } from "../src/server/routes";
import { type AppService, loadRatingSystem, startService } from "../src/server/service";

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

	test("invalid saved data is rejected", async () => {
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

		await expect(startService(saveFile)).rejects.toThrow();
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