import { describe, expect, test } from "vitest";
import {
	addPlayer,
	addTournamentResult,
	getPlayer,
	getPlayersList,
	getWeaponRanking,
	getWeaponRating,
	makePlayer,
	makeRatingSystem,
	makeTournamentResult,
	type Player,
	type RatingSystem,
	type TournamentResult,
} from "../src/hma";

describe("Story 1 View registered player", () => {
	test("New rating with emptylist", () => {
		const system = makeRatingSystem();

		expect(getPlayersList(system)).to.deep.equal([]);
	});

	test("returns player list", () => {
		const system: RatingSystem = makeRatingSystem();
		const player1: Player = makePlayer("p1", "Alice", "1999-01-01");
		const player2: Player = makePlayer("p2", "Bob", "2026-10-02");

		system.players.push(player1);
		system.players.push(player2);

		expect(getPlayersList(system)).to.deep.equal([player1, player2]);
	});

	test("player basic inform", () => {
		const system: RatingSystem = makeRatingSystem();
		const player = makePlayer("p1", "Alice", "1999-01-01");

		system.players.push(player);

		const result = getPlayer(system, "p1");

		expect(result).to.deep.equal({
			ok: true,
			value: {
				id: "p1",
				name: "Alice",
				registeredTime: "1999-01-01",
				results: [],
			},
		});
	});

	test("return player", () => {
		const system: RatingSystem = makeRatingSystem();
		const player1 = makePlayer("p1", "Alice", "1999-01-01");
		const player2 = makePlayer("p2", "Bob", "2026-10-03");

		system.players.push(player1);
		system.players.push(player2);

		expect(getPlayer(system, "p2")).to.deep.equal({
			ok: true,
			value: player2,
		});
	});

	test("returns error player not exist", () => {
		const system = makeRatingSystem();

		expect(getPlayer(system, "p999")).to.deep.equal({
			ok: false,
			error: "player dosn't exist",
		});
	});
});

describe("Story 2 Add a player", () => {
	test("add new player with empty", () => {
		const system = makeRatingSystem();
		const player = makePlayer("p1", "Alice", "1999-01-01");
		const r = addPlayer(system, player);

		expect(r).to.deep.equal({ ok: true, value: player });
		expect(getPlayersList(system)).to.deep.equal([player]);
	});

	test("add new player without remove pre", () => {
		const system = makeRatingSystem();
		const player1 = makePlayer("p1", "Alice", "1999-01-01");
		const player2 = makePlayer("p2", "Bob", "2000-01-01");

		addPlayer(system, player1);
		addPlayer(system, player2);

		expect(getPlayersList(system)).to.deep.equal([player1, player2]);
	});

	test("new player had empty result", () => {
		const system = makeRatingSystem();
		const player = makePlayer("p1", "Alice", "1999-01-01");

		addPlayer(system, player);

		expect(player.results).to.deep.equal([]);
	});

	test("exist id reject, list not change", () => {
		const system = makeRatingSystem();
		const player1 = makePlayer("p1", "Alice", "1999-01-01");
		const playerX = makePlayer("p1", "A", "2000-01-01");

		addPlayer(system, player1);

		const r = addPlayer(system, playerX);

		expect(r).to.deep.equal({ ok: false, error: "player id already exists" });
		expect(getPlayersList(system)).to.deep.equal([player1]);
	});
});

describe("Story 3 Record tournament result", () => {
	test("creates t result", () => {
		const result = makeTournamentResult("event1", "longsword", 3, 6, 2);

		expect(result).to.deep.equal({
			ok: true,
			value: { eventId: "event1", weapon: "longsword", opponentsDefeated: 3, roundsWon: 6, roundsLost: 2 },
		});
	});

	test("add t result to player", () => {
		const system = makeRatingSystem();
		const player = makePlayer("p1", "Alice", "1999-01-01");
		const tournament: TournamentResult = {
			eventId: "event1",
			weapon: "longsword",
			opponentsDefeated: 3,
			roundsWon: 6,
			roundsLost: 2,
		};

		addPlayer(system, player);

		const result = addTournamentResult(system, "p1", tournament);

		expect(result).to.deep.equal({ ok: true, value: tournament });
		expect(player.results).to.deep.equal([tournament]);
	});

	test("stores the tournament result under the same weapon category", () => {
		const system = makeRatingSystem();
		const player = makePlayer("p1", "Alice", "1999-01-01");
		const tournament: TournamentResult = {
			eventId: "event2",
			weapon: "rapier",
			opponentsDefeated: 2,
			roundsWon: 4,
			roundsLost: 2,
		};

		addPlayer(system, player);
		addTournamentResult(system, "p1", tournament);

		expect(player.results[0].weapon).to.equal("rapier");
	});

	test("negative tournament values return error and result is not added", () => {
		const system = makeRatingSystem();
		const player = makePlayer("p1", "Alice", "1999-01-01");
		const tournament: TournamentResult = {
			eventId: "event3",
			weapon: "longsword",
			opponentsDefeated: -1,
			roundsWon: 4,
			roundsLost: 2,
		};

		addPlayer(system, player);

		const result = addTournamentResult(system, "p1", tournament);

		expect(result).to.deep.equal({
			ok: false,
			error: "tournament values must be whole numbers greater than or equal to 0",
		});
		expect(player.results).to.deep.equal([]);
	});

	test("non-whole tournament values return error", () => {
		const result = makeTournamentResult("event4", "longsword", 1, 2.5, 1);

		expect(result).to.deep.equal({
			ok: false,
			error: "tournament values must be whole numbers greater than or equal to 0",
		});
	});
});

describe("Story 4 getrate and ranking", () => {
	test("orders weapon ranking from highest rating to lowest", () => {
		const system = makeRatingSystem();
		const alice = makePlayer("p1", "Alice", "1999-01-01");
		const bob = makePlayer("p2", "Bob", "2000-01-01");

		alice.results.push({
			eventId: "event1",
			weapon: "longsword",
			opponentsDefeated: 2,
			roundsWon: 6,
			roundsLost: 2,
		});

		bob.results.push({
			eventId: "event2",
			weapon: "longsword",
			opponentsDefeated: 1,
			roundsWon: 3,
			roundsLost: 1,
		});

		addPlayer(system, alice);
		addPlayer(system, bob);

		expect(getWeaponRanking(system, "longsword")).to.deep.equal({
			ok: true,
			value: [
				{
					playerId: "p1",
					name: "Alice",
					rating: 25,
				},
				{
					playerId: "p2",
					name: "Bob",
					rating: 15,
				},
			],
		});
	});

	test("negative event score reduces long-term rating", () => {
		const player = makePlayer("p1", "Alice", "1999-01-01");

		player.results.push({
			eventId: "good-event",
			weapon: "longsword",
			opponentsDefeated: 2,
			roundsWon: 6,
			roundsLost: 2,
		});

		player.results.push({
			eventId: "bad-event",
			weapon: "longsword",
			opponentsDefeated: 1,
			roundsWon: 0,
			roundsLost: 2,
		});

		expect(getWeaponRating(player, "longsword")).to.equal(10);
	});
});
