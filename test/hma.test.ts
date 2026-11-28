import { describe, expect, test } from "vitest";
import { Player, RatingSystem, TournamentResult, Club} from "../src/hma";

describe("Story 1 View registered player", () => {
	test("New rating with emptylist", () => {
		const system = new RatingSystem();

		expect(system.getPlayersList()).toEqual([]);
	});

	test("returns player list", () => {
		const system = new RatingSystem();
		const player1 = new Player("p1", "Alice", "1999-01-01");
		const player2 = new Player("p2", "Bob", "2026-10-02");

		system.addPlayer(player1);
		system.addPlayer(player2);

		expect(system.getPlayersList()).toEqual([player1, player2]);
	});

	test("player basic inform", () => {
		const system = new RatingSystem();
		const player = new Player("p1", "Alice", "1999-01-01");

		system.addPlayer(player);

		const result = system.getPlayer("p1");

		expect(result.ok).toBe(true);

		if (result.ok) {
			expect(result.value.getId()).toBe("p1");
			expect(result.value.getName()).toBe("Alice");
			expect(result.value.getRegisteredTime()).toBe("1999-01-01");
			expect(result.value.getResults()).toEqual([]);
		}
	});

	test("return player", () => {
		const system = new RatingSystem();
		const player1 = new Player("p1", "Alice", "1999-01-01");
		const player2 = new Player("p2", "Bob", "2026-10-03");

		system.addPlayer(player1);
		system.addPlayer(player2);

		expect(system.getPlayer("p2")).toEqual({
			ok: true,
			value: player2,
		});
	});

	test("returns error player not exist", () => {
		const system = new RatingSystem();

		expect(system.getPlayer("p999")).toEqual({
			ok: false,
			error: "player dosn't exist",
		});
	});
});

describe("Story 2 Add a player", () => {
	test("add new player with empty", () => {
		const system = new RatingSystem();
		const player = new Player("p1", "Alice", "1999-01-01");

		const r = system.addPlayer(player);

		expect(r).toEqual({
			ok: true,
			value: player,
		});

		expect(system.getPlayersList()).toEqual([player]);
	});

	test("add new player without remove pre", () => {
		const system = new RatingSystem();
		const player1 = new Player("p1", "Alice", "1999-01-01");
		const player2 = new Player("p2", "Bob", "2000-01-01");

		system.addPlayer(player1);
		system.addPlayer(player2);

		expect(system.getPlayersList()).toEqual([player1, player2]);
	});

	test("new player had empty result", () => {
		const system = new RatingSystem();
		const player = new Player("p1", "Alice", "1999-01-01");

		system.addPlayer(player);

		expect(player.getResults()).toEqual([]);
	});

	test("exist id reject, list not change", () => {
		const system = new RatingSystem();
		const player1 = new Player("p1", "Alice", "1999-01-01");
		const playerX = new Player("p1", "A", "2000-01-01");

		system.addPlayer(player1);

		const r = system.addPlayer(playerX);

		expect(r).toEqual({
			ok: false,
			error: "player id already exists",
		});

		expect(system.getPlayersList()).toEqual([player1]);
	});
});

describe("Story 3 Record tournament result", () => {
	test("creates t result", () => {
		const result = new TournamentResult("event1", "longsword", 3, 6, 2);

		expect(result.getEventId()).toBe("event1");
		expect(result.getWeapon()).toBe("longsword");
		expect(result.getOpponentsDefeated()).toBe(3);
		expect(result.getRoundsWon()).toBe(6);
		expect(result.getRoundsLost()).toBe(2);
	});

	test("add t result to player", () => {
		const system = new RatingSystem();
		const player = new Player("p1", "Alice", "1999-01-01");
		const tournament = new TournamentResult("event1", "longsword", 3, 6, 2);

		system.addPlayer(player);

		const result = system.addTournamentResult("p1", tournament);

		expect(result).toEqual({
			ok: true,
			value: tournament,
		});

		expect(player.getResults()).toEqual([tournament]);
	});

	test("stores the tournament result under the same weapon category", () => {
		const system = new RatingSystem();
		const player = new Player("p1", "Alice", "1999-01-01");
		const tournament = new TournamentResult("event2", "rapier", 2, 4, 2);

		system.addPlayer(player);
		system.addTournamentResult("p1", tournament);

		expect(player.getResults()[0].getWeapon()).toBe("rapier");
	});

	test("negative tournament values return error and result is not added", () => {
		const system = new RatingSystem();
		const player = new Player("p1", "Alice", "1999-01-01");
		const tournament = new TournamentResult("event3", "longsword", -1, 4, 2);

		system.addPlayer(player);

		const result = system.addTournamentResult("p1", tournament);

		expect(result).toEqual({
			ok: false,
			error: "tournament values must be whole numbers greater than or equal to 0",
		});

		expect(player.getResults()).toEqual([]);
	});

	test("non-whole tournament values return error", () => {
		const system = new RatingSystem();
		const player = new Player("p1", "Alice", "1999-01-01");
		const tournament = new TournamentResult("event4", "longsword", 1, 2.5, 1);

		system.addPlayer(player);

		const result = system.addTournamentResult("p1", tournament);

		expect(result).toEqual({
			ok: false,
			error: "tournament values must be whole numbers greater than or equal to 0",
		});

		expect(player.getResults()).toEqual([]);
	});

	test("unknown player returns error", () => {
		const system = new RatingSystem();
		const tournament = new TournamentResult("event5", "longsword", 1, 2, 1);

		expect(system.addTournamentResult("missing", tournament)).toEqual({
			ok: false,
			error: "player dosn't exist",
		});
	});
});

describe("Story 4 getrate and ranking", () => {
	test("orders weapon ranking from highest rating to lowest", () => {
		const system = new RatingSystem();
		const alice = new Player("p1", "Alice", "1999-01-01");
		const bob = new Player("p2", "Bob", "2000-01-01");

		const aliceResult = new TournamentResult("event1", "longsword", 2, 6, 2);

		const bobResult = new TournamentResult("event2", "longsword", 1, 3, 1);

		alice.addResult(aliceResult);
		bob.addResult(bobResult);

		system.addPlayer(alice);
		system.addPlayer(bob);

		expect(system.getWeaponRanking("longsword")).toEqual({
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
		const player = new Player("p1", "Alice", "1999-01-01");

		const goodResult = new TournamentResult("good-event", "longsword", 2, 6, 2);

		const badResult = new TournamentResult("bad-event", "longsword", 1, 0, 2);

		player.addResult(goodResult);
		player.addResult(badResult);

		expect(player.getWeaponRating("longsword")).toBe(10);
	});

	test("returns error when weapon has no ranking data", () => {
		const system = new RatingSystem();
		const player = new Player("p1", "Alice", "1999-01-01");

		system.addPlayer(player);

		expect(system.getWeaponRanking("rapier")).toEqual({
			ok: false,
			error: "no ranking data for this weapon",
		});
	});

	test("event with no rounds has score 0", () => {
		const result = new TournamentResult("event0", "longsword", 0, 0, 0);

		expect(result.calculateEventScore()).toBe(0);
	});
});

describe("Story 7: Player competitive profile", () => {
	test("returns correct profile with multiple weapon categories", () => {
		const system = new RatingSystem();
		const player = new Player("p1", "Alice", "2026-11-27");

		system.addPlayer(player);

		system.addTournamentResult(
			"p1",
			new TournamentResult("event1", "longsword", 2, 6, 2)
		);

		system.addTournamentResult(
			"p1",
			new TournamentResult("event2", "longsword", 1, 2, 0)
		);

		system.addTournamentResult(
			"p1",
			new TournamentResult("event3", "rapier", 1, 3, 1)
		);

		const result = system.getPlayer("p1");

		expect(result.ok).to.equal(true);
		if (!result.ok) {
			return;
		}

		const profile = result.value.getCompetitiveProfile();

		expect(profile).to.deep.equal({
			id: "p1",
			name: "Alice",
			registeredTime: "2026-11-27",
			weaponRatings: [
				{ weapon: "longsword", rating: 50 },
				{ weapon: "rapier", rating: 15 },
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
				{
					eventId: "event2",
					weapon: "longsword",
					opponentsDefeated: 1,
					roundsWon: 2,
					roundsLost: 0,
					eventScore: 25,
				},
				{
					eventId: "event3",
					weapon: "rapier",
					opponentsDefeated: 1,
					roundsWon: 3,
					roundsLost: 1,
					eventScore: 15,
				},
			],
			totalRoundsWon: 11,
			totalRoundsLost: 3,
		});
	});

	test("returns an empty profile for a player with no results", () => {
		const player = new Player("p2", "Bob", "2026-11-27");

		const profile = player.getCompetitiveProfile();

		expect(profile.weaponRatings).to.deep.equal([]);
		expect(profile.results).to.deep.equal([]);
		expect(profile.totalRoundsWon).to.equal(0);
		expect(profile.totalRoundsLost).to.equal(0);
	});
});

describe("Story 8: Club membership and rating", () => {
    test("can create and remove a club", () => {
        const system = new RatingSystem();
        const club = new Club("c1", "Vancouver HEMA");

        expect(system.addClub(club).ok).toBe(true);
        expect(system.getClubsList()).toHaveLength(1);

        expect(system.removeClub("c1").ok).toBe(true);
        expect(system.getClubsList()).toHaveLength(0);
    });

    test("player can join and leave a club", () => {
        const system = new RatingSystem();
        system.addPlayer(new Player("p1", "Alice", "2026-11-28"));
        system.addClub(new Club("c1", "Club A"));

        expect(system.joinClub("c1", "p1").ok).toBe(true);

        const club = system.getClub("c1");
        expect(club.ok).toBe(true);

        if (club.ok) {
            expect(club.value.getMembers()).toHaveLength(1);
            expect(club.value.getMembers()[0]?.getId()).toBe("p1");
        }

        expect(system.leaveClub("c1", "p1").ok).toBe(true);

        if (club.ok) {
            expect(club.value.getMembers()).toHaveLength(0);
        }
    });

    test("player cannot join two clubs at the same time", () => {
        const system = new RatingSystem();
        system.addPlayer(new Player("p1", "Alice", "2026-11-28"));
        system.addClub(new Club("c1", "Club A"));
        system.addClub(new Club("c2", "Club B"));

        expect(system.joinClub("c1", "p1").ok).toBe(true);

        const result = system.joinClub("c2", "p1");

        expect(result).toEqual({
            ok: false,
            error: "player already belongs to a club",
        });

        const clubB = system.getClub("c2");

        if (clubB.ok) {
            expect(clubB.value.getMembers()).toHaveLength(0);
        }

        expect(system.leaveClub("c1", "p1").ok).toBe(true);
        expect(system.joinClub("c2", "p1").ok).toBe(true);
    });

    test("joining with an invalid player or club ID fails", () => {
        const system = new RatingSystem();
        system.addPlayer(new Player("p1", "Alice", "2026-11-28"));
        system.addClub(new Club("c1", "Club A"));

        expect(system.joinClub("missing", "p1").ok).toBe(false);
        expect(system.joinClub("c1", "missing").ok).toBe(false);

        const club = system.getClub("c1");

        if (club.ok) {
            expect(club.value.getMembers()).toHaveLength(0);
        }
    });

    test("player cannot leave a club they do not belong to", () => {
        const system = new RatingSystem();
        system.addPlayer(new Player("p1", "Alice", "2026-11-28"));
        system.addClub(new Club("c1", "Club A"));
        system.addClub(new Club("c2", "Club B"));

        system.joinClub("c1", "p1");

        const result = system.leaveClub("c2", "p1");

        expect(result).toEqual({
            ok: false,
            error: "player is not a member of this club",
        });

        const club = system.getClub("c1");

        if (club.ok) {
            expect(club.value.getMembers()).toHaveLength(1);
        }
    });

    test("club rating sums members' ratings for the selected weapon", () => {
        const system = new RatingSystem();

        system.addPlayer(new Player("p1", "Alice", "2026-11-28"));
        system.addPlayer(new Player("p2", "Bob", "2026-11-28"));
        system.addPlayer(new Player("p3", "Charlie", "2026-11-28"));

        system.addClub(new Club("c1", "Club A"));

        system.joinClub("c1", "p1");
        system.joinClub("c1", "p2");
        system.joinClub("c1", "p3");

        system.addTournamentResult(
            "p1",
            new TournamentResult("e1", "longsword", 2, 6, 2)
        );

        system.addTournamentResult(
            "p2",
            new TournamentResult("e2", "longsword", 1, 3, 1)
        );

        system.addTournamentResult(
            "p3",
            new TournamentResult("e3", "rapier", 1, 2, 0)
        );

        expect(system.getClubWeaponRating("c1", "longsword")).toEqual({
            ok: true,
            value: 40,
        });

        expect(system.getClubWeaponRating("c1", "rapier")).toEqual({
            ok: true,
            value: 25,
        });

        system.addTournamentResult(
            "p1",
            new TournamentResult("e4", "longsword", 1, 2, 0)
        );

        expect(system.getClubWeaponRating("c1", "longsword")).toEqual({
            ok: true,
            value: 65,
        });

        expect(system.getClubWeaponRating("c1", "rapier")).toEqual({
            ok: true,
            value: 25,
        });
    });

    test("club rating fails when no member has results for the weapon", () => {
        const system = new RatingSystem();

        system.addPlayer(new Player("p1", "Alice", "2026-11-28"));
        system.addClub(new Club("c1", "Club A"));
        system.joinClub("c1", "p1");

        const result = system.getClubWeaponRating("c1", "longsword");

        expect(result).toEqual({
            ok: false,
            error: "no club rating data for this weapon",
        });

        expect(system.getClubWeaponRating("missing", "longsword").ok).toBe(false);
    });
});