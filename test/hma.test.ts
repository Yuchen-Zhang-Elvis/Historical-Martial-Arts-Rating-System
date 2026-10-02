import { describe, expect, test } from "vitest";
import { getPlayer, getPlayersList, makePlayer, makeRatingSystem, type Player, type RatingSystem } from "../src/hma";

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
