import { type Result } from "./result";

/**
 * The weapon category in which a player competes
 */
export type WeaponCategory =
	| "longsword"
	| "longblade"
	| "rapier"
	| "rapier-dagger"
	| "single-hand-sword"
	| "single-hand-blade"
	| "sword-buckler";

/**
 * Player position in a weapon ranking.
 */
export type RankingEntry = {
	playerId: string;
	name: string;
	rating: number;
};

/**
 * Player profile
 */
export type PlayerProfile = {
    id: string;
    name: string;
    registeredTime: string;
    weaponRatings: { weapon: WeaponCategory; rating: number }[];
    results: {
        eventId: string;
        weapon: WeaponCategory;
        opponentsDefeated: number;
        roundsWon: number;
        roundsLost: number;
        eventScore: number;
    }[];
    totalRoundsWon: number;
    totalRoundsLost: number;
};


/**
 * The result of one player in one tournament.
 *
 * A tournament result stores one player's performance in one event.
 * Tournament count values are validated before the result is added
 * to a player's result collection.
 */
export class TournamentResult {
	private eventId: string;
	private weapon: WeaponCategory;
	private opponentsDefeated: number;
	private roundsWon: number;
	private roundsLost: number;

	/**
	 * Creates one tournament result.
	 *
	 * @param event tournament id
	 * @param w weapon category
	 * @param n number of opponents defeated
	 * @param rw number of rounds won
	 * @param rl number of rounds lost
	 */
	public constructor(event: string, w: WeaponCategory, n: number, rw: number, rl: number) {
		this.eventId = event;
		this.weapon = w;
		this.opponentsDefeated = n;
		this.roundsWon = rw;
		this.roundsLost = rl;
	}

	/**
	 * @returns {string} tournament event id
	 */
	public getEventId(): string {
		return this.eventId;
	}

	/**
	 * @returns {WeaponCategory} weapon category
	 */
	public getWeapon(): WeaponCategory {
		return this.weapon;
	}

	/**
	 * @returns {number} number of opponents defeated
	 */
	public getOpponentsDefeated(): number {
		return this.opponentsDefeated;
	}

	/**
	 * @returns {number} number of rounds won
	 */
	public getRoundsWon(): number {
		return this.roundsWon;
	}

	/**
	 * @returns {number} number of rounds lost
	 */
	public getRoundsLost(): number {
		return this.roundsLost;
	}

	/**
	 * Calculates the score earned from this tournament result.
	 *
	 * @returns {number} score earned from this tournament
	 */
	public calculateEventScore(): number {
		const baseScore = 5 * (this.opponentsDefeated + 1);
		const totalRounds = this.roundsWon + this.roundsLost;

		if (totalRounds === 0) {
			return 0;
		}

		const netRoundRate = (this.roundsWon - this.roundsLost) / totalRounds;
		const roundMultiplier = 1 + 2 * netRoundRate;

		return baseScore * roundMultiplier - 5;
	}
}

/**
 * A player whose tournament results are tracked by the rating system.
 *
 * INVARIANTS:
 * - every stored tournament result has non-negative whole-number
 *   opponentsDefeated, roundsWon, and roundsLost values
 */
export class Player {
	private id: string;
	private name: string;
	private registeredTime: string;
	private results: TournamentResult[];

	/**
	 * Creates a new player with an empty tournament result collection.
	 *
	 * @param id the player's unique id
	 * @param name the player's name
	 * @param registeredTime when the player registered
	 */
	public constructor(id: string, name: string, registeredTime: string) {
		this.id = id;
		this.name = name;
		this.registeredTime = registeredTime;
		this.results = [];
	}

	/**
	 * Returns the player's unique id.
	 *
	 * @returns {string} the player's id
	 */
	public getId(): string {
		return this.id;
	}

	/**
	 * Returns the player's name.
	 *
	 * @returns {string} the player's name
	 */
	public getName(): string {
		return this.name;
	}

	/**
	 * Returns when the player registered.
	 *
	 * @returns {string} the player's registration time
	 */
	public getRegisteredTime(): string {
		return this.registeredTime;
	}

	/**
	 * Returns the player's tournament results.
	 *
	 * @returns {TournamentResult[]} a copy of the player's tournament results
	 */
	public getResults(): TournamentResult[] {
		return this.results.slice();
	}

	/**
	 * helper that check weather the result is valid int
	 *
	 * @param value number to check
	 * @returns {boolean} true if the value is a whole number greater than or equal to 0
	 */
	private static validTournamentCount(value: number): boolean {
		return Number.isInteger(value) && value >= 0;
	}

	/**
	 * Adds a tournament result to this player.
	 *
	 * @param result tournament result to add
	 * @returns {Result<TournamentResult, string>} the added result, or an error when any tournament count is negative or not a whole number
	 */
	public addResult(result: TournamentResult): Result<TournamentResult, string> {
		if (
			!Player.validTournamentCount(result.getOpponentsDefeated()) ||
			!Player.validTournamentCount(result.getRoundsWon()) ||
			!Player.validTournamentCount(result.getRoundsLost())
		) {
			return {
				ok: false,
				error: "tournament values must be whole numbers greater than or equal to 0",
			};
		}

		this.results.push(result);

		return {
			ok: true,
			value: result,
		};
	}

	/**
	 * Calculates this player's accumulated rating for one weapon category.
	 *
	 * @param weapon requested weapon category
	 * @returns {number} accumulated rating for the weapon
	 */
	public getWeaponRating(weapon: WeaponCategory): number {
		return this.results
			.filter((result) => result.getWeapon() === weapon)
			.reduce((total, result) => total + result.calculateEventScore(), 0);
	}


	/**
	 * Returns the player's total rating across all weapon categories.
	 */
	public getTotalRating(): number {
		return this.getResults().reduce(
			(total, result) => total + result.calculateEventScore(),
			0
		);
	}


	/**
	 * Returns the player's competitive profile.
	 *
	 * @returns {PlayerProfile} the player's tournament history,
	 * weapon ratings and total rounds
	 */
	public getCompetitiveProfile(): PlayerProfile {
		const results = this.getResults();

		const weapons = [
			...new Set(results.map((result) => result.getWeapon())),
		];

		return {
			id: this.getId(),
			name: this.getName(),
			registeredTime: this.getRegisteredTime(),

			weaponRatings: weapons.map((weapon) => ({
				weapon: weapon,
				rating: this.getWeaponRating(weapon),
			})),

			results: results.map((result) => ({
				eventId: result.getEventId(),
				weapon: result.getWeapon(),
				opponentsDefeated: result.getOpponentsDefeated(),
				roundsWon: result.getRoundsWon(),
				roundsLost: result.getRoundsLost(),
				eventScore: result.calculateEventScore(),
			})),

			totalRoundsWon: results.reduce(
				(total, result) => total + result.getRoundsWon(), 0
			),

			totalRoundsLost: results.reduce(
				(total, result) => total + result.getRoundsLost(), 0
			),
		};
	}
}

/**
 * A rating system that contains registered players.
 *
 * INVARIANTS:
 * - every player has a unique id
 * - every club has a unique id
 * - a player can belong to at most one club
 */
export class RatingSystem {
	private players: Player[];
	private clubs: Club[];

	/**
	 * create rating system
	 */
	public constructor() {
		this.players = [];
		this.clubs = [];
	}

	/**
	 * return playerslist
	 *
	 * @returns {Player[]} all player that registed
	 */
	public getPlayersList(): Player[] {
		return this.players.slice();
	}

	/**
	 *
	 * @param id player id
	 * @returns {Result<Player, string>} the player that asked, not in the list than return false
	 */
	public getPlayer(id: string): Result<Player, string> {
		const p = this.players.find((a) => a.getId() === id);

		if (p === undefined) {
			return { ok: false, error: "player dosn't exist" };
		} else {
			return { ok: true, value: p };
		}
	}

	/**
	 *
	 * @param player
	 * @returns {Result<Player, string>} added player, or error if the id already exists in same id
	 */
	public addPlayer(player: Player): Result<Player, string> {
		if (this.players.some((p) => p.getId() === player.getId())) {
			return {
				ok: false,
				error: "player id already exists",
			};
		}

		this.players.push(player);

		return {
			ok: true,
			value: player,
		};
	}

	/**
	 * Adds a tournament result to a registered player.
	 *
	 * @param id id of the player
	 * @param result tournament result to add
	 * @returns {Result<TournamentResult, string>} the added result,
	 *  or an error when the player does not exist or the tournament result has invalid counts
	 */
	public addTournamentResult(id: string, result: TournamentResult): Result<TournamentResult, string> {
		const playerResult = this.getPlayer(id);

		if (!playerResult.ok) {
			return {
				ok: false,
				error: playerResult.error,
			};
		}

		return playerResult.value.addResult(result);
	}

	/**
	 * Returns the long-term ranking for one weapon category.
	 *
	 * @param weapon requested weapon category
	 * @returns {Result<RankingEntry[], string>} ranking from highest rating to lowest,
	 *  or an error when no player has results for the requested weapon
	 */
	public getWeaponRanking(weapon: WeaponCategory): Result<RankingEntry[], string> {
		const playersWithResults = this.players.filter((player) =>
			player.getResults().some((result) => result.getWeapon() === weapon),
		);

		if (playersWithResults.length === 0) {
			return {
				ok: false,
				error: "no ranking data for this weapon",
			};
		}

		const ranking: RankingEntry[] = playersWithResults
			.map((player) => {
				return {
					playerId: player.getId(),
					name: player.getName(),
					rating: player.getWeaponRating(weapon),
				};
			})
			.sort((a, b) => b.rating - a.rating);

		return {
			ok: true,
			value: ranking,
		};
	}


	/**
	 * Returns all registered clubs.
	 *
	 * @returns {Club[]} a copy of the club list
	 */
	public getClubsList(): Club[] {
		return this.clubs.slice();
	}

	/**
	 * Finds a club by id.
	 *
	 * @param id the requested club id
	 * @returns {Result<Club, string>} the club or an error
	 */
	public getClub(id: string): Result<Club, string> {
		const club = this.clubs.find((c) => c.getId() === id);

		if (club === undefined) {
			return { ok: false, error: "club doesn't exist" };
		}

		return { ok: true, value: club };
	}

	/**
	 * Registers a new club.
	 * Intended for maintainer-side management.
	 *
	 * @param club the club to register
	 * @returns {Result<Club, string>} the added club or an error
	 */
	public addClub(club: Club): Result<Club, string> {
		if (this.clubs.some((c) => c.getId() === club.getId())) {
			return { ok: false, error: "club id already exists" };
		}

		if (club.getMembers().length !== 0) {
			return { ok: false, error: "new club must have no members" };
		}

		this.clubs.push(club);
		return { ok: true, value: club };
	}

	/**
	 * Deletes a club.
	 * Intended for maintainer-side management.
	 *
	 * @param clubId the club id
	 * @returns {Result<Club, string>} the removed club or an error
	 */
	public removeClub(clubId: string): Result<Club, string> {
		const club = this.getClub(clubId);

		if (!club.ok) {
			return { ok: false, error: club.error };
		}

		this.clubs = this.clubs.filter((c) => c.getId() !== clubId);
		return { ok: true, value: club.value };
	}

	/**
	 * Adds a registered player to a club.
	 * A player can only belong to one club at a time.
	 *
	 * @param clubId the club id
	 * @param playerId the player id
	 * @returns {Result<Player, string>} the member or an error
	 */
	public joinClub(clubId: string, playerId: string): Result<Player, string> {
		const club = this.getClub(clubId);
		if (!club.ok) {
			return { ok: false, error: club.error };
		}

		const player = this.getPlayer(playerId);
		if (!player.ok) {
			return { ok: false, error: player.error };
		}

		const alreadyJoined = this.clubs.some((c) =>
			c.getMembers().some((p) => p.getId() === playerId)
		);

		if (alreadyJoined) {
			return { ok: false, error: "player already belongs to a club" };
		}

		return club.value.addMember(player.value);
	}

	/**
	 * Removes a player from their club.
	 *
	 * @param clubId the club id
	 * @param playerId the player id
	 * @returns {Result<Player, string>} the removed player or an error
	 */
	public leaveClub(clubId: string, playerId: string): Result<Player, string> {
		const club = this.getClub(clubId);

		if (!club.ok) {
			return { ok: false, error: club.error };
		}

		return club.value.removeMember(playerId);
	}

	/**
	 * Calculates one club's rating for a weapon.
	 *
	 * @param clubId the club id
	 * @param weapon the weapon category
	 * @returns {Result<number, string>} club rating or an error
	 */
	public getClubWeaponRating(
		clubId: string,
		weapon: WeaponCategory,
	): Result<number, string> {
		const club = this.getClub(clubId);

		if (!club.ok) {
			return { ok: false, error: club.error };
		}

		return club.value.getWeaponRating(weapon);
	}

	/**
	 * Returns clubs ordered by their total rating, highest first.
	 * Tied clubs are ordered alphabetically.
	 */
	public getClubsRankedByTotalRating(): Club[] {
		return this.getClubsList().sort((a, b) => {
			const difference = b.getTotalRating() - a.getTotalRating();

			if (difference !== 0) {
				return difference;
			}

			return a.getName().localeCompare(b.getName());
		});
	}
}

/**
 * A club containing registered players.
 *
 * INVARIANTS:
 * - every member has a unique player id
 */
export class Club {
	private id: string;
	private name: string;
	private members: Player[];

	/**
	 * Creates a club with no members.
	 *
	 * @param id the club id
	 * @param name the club name
	 */
	public constructor(id: string, name: string) {
		this.id = id;
		this.name = name;
		this.members = [];
	}

	/**
	 * @returns {string} the club id
	 */
	public getId(): string {
		return this.id;
	}

	/**
	 * @returns {string} the club name
	 */
	public getName(): string {
		return this.name;
	}

	/**
	 * @returns {Player[]} a copy of the member list
	 */
	public getMembers(): Player[] {
		return this.members.slice();
	}

	/**
	 * Adds a player to this club.
	 *
	 * @param player the player to add
	 * @returns {Result<Player, string>} the added player or an error
	 */
	public addMember(player: Player): Result<Player, string> {
		if (this.members.some((p) => p.getId() === player.getId())) {
			return { ok: false, error: "player already in club" };
		}

		this.members.push(player);
		return { ok: true, value: player };
	}

	/**
	 * Removes a member from this club.
	 *
	 * @param playerId the player id
	 * @returns {Result<Player, string>} the removed player or an error
	 */
	public removeMember(playerId: string): Result<Player, string> {
		const player = this.members.find((p) => p.getId() === playerId);

		if (player === undefined) {
			return { ok: false, error: "player is not a member of this club" };
		}

		this.members = this.members.filter((p) => p.getId() !== playerId);
		return { ok: true, value: player };
	}

	/**
	 * Calculates the club's accumulated rating for one weapon.
	 *
	 * @param weapon the weapon category
	 * @returns {Result<number, string>} club rating or an error
	 */
	public getWeaponRating(weapon: WeaponCategory): Result<number, string> {
		const eligible = this.members.filter((player) =>
			player.getResults().some((result) => result.getWeapon() === weapon)
		);

		if (eligible.length === 0) {
			return { ok: false, error: "no club rating data for this weapon" };
		}

		const rating = eligible.reduce(
			(total, player) => total + player.getWeaponRating(weapon),
			0
		);

		return { ok: true, value: rating };
	}
	
	/**
	 * Returns the total rating of all club members.
	 */
	public getTotalRating(): number {
		return this.getMembers().reduce(
			(total, player) => total + player.getTotalRating(),
			0
		);
	}
}

//----------------------------------------------------------------------------------------------// old below

/* export type TournamentResult = {
	eventId: string;
	weapon: WeaponCategory;
	opponentsDefeated: number;
	roundsWon: number;
	roundsLost: number;
}; */

/* export type Player = {
	id: string;
	name: string;
	registeredTime: string;
	results: TournamentResult[];
}; */

/* export type RatingSystem = {
	players: Player[];
}; /**list of player */

/**
 * Story 1 Function
 */

/* export function makePlayer(id: string, name: string, registeredTime: string): Player {
	return {
		id: id,
		name: name,
		registeredTime: registeredTime,
		results: [],
	};
} */

/* export function makeRatingSystem(): RatingSystem {
	return {
		players: [],
	};
} */

/* export function getPlayersList(system: RatingSystem): Player[] {
	return system.players.slice();
} */

/* export function getPlayer(system: RatingSystem, id: string): Result<Player, string> {
	const p = system.players.find((a) => a.id === id);

	if (p === undefined) {
		return { ok: false, error: "player dosn't exist" };
	} else {
		return { ok: true, value: p };
	}
} */

/**
 * Story 2 Fuction
 */

/* export function addPlayer(system: RatingSystem, player: Player): Result<Player, string> {
	if (system.players.some((p) => p.id === player.id)) {
		return {
			ok: false,
			error: "player id already exists",
		};
	}

	system.players.push(player);

	return {
		ok: true,
		value: player,
	};
} */

/**
 * Story 3 Function
 */

/* export function makeTournamentResult(
	event: string,
	w: WeaponCategory,
	n: number,
	rw: number,
	rl: number,
): Result<TournamentResult, string> {
	if (!validTournamentCount(n) || !validTournamentCount(rw) || !validTournamentCount(rl)) {
		return { ok: false, error: "tournament values must be whole numbers greater than or equal to 0" };
	}

	return { ok: true, value: { eventId: event, weapon: w, opponentsDefeated: n, roundsWon: rw, roundsLost: rl } };
} */

/* export function addTournamentResult(
	system: RatingSystem,
	Id: string,
	result: TournamentResult,
): Result<TournamentResult, string> {
	if (
		!validTournamentCount(result.opponentsDefeated) ||
		!validTournamentCount(result.roundsWon) ||
		!validTournamentCount(result.roundsLost)
	) {
		return { ok: false, error: "tournament values must be whole numbers greater than or equal to 0" };
	}

	const player = system.players.find((a) => a.id === Id);

	if (player === undefined) {
		return { ok: false, error: "player dosn't exist" };
	}

	player.results.push(result);

	return { ok: true, value: result };
} */

/**
 * Story 4 Function
 */

/* export function calculateEventScore(result: TournamentResult): number {
	const baseScore = 5 * (result.opponentsDefeated + 1);
	const totalRounds = result.roundsWon + result.roundsLost;
	const netRoundRate = (result.roundsWon - result.roundsLost) / totalRounds;
	const roundMultiplier = 1 + 2 * netRoundRate;

	return baseScore * roundMultiplier - 5;
} */

/* export function getWeaponRating(player: Player, weapon: WeaponCategory): number {
	return player.results
		.filter((result) => result.weapon === weapon)
		.reduce((total, result) => total + calculateEventScore(result), 0);
} */

/* export function getWeaponRanking(system: RatingSystem, weapon: WeaponCategory): Result<RankingEntry[], string> {
	const playersWithResults = system.players.filter((player) =>
		player.results.some((result) => result.weapon === weapon),
	);

	if (playersWithResults.length === 0) {
		return { ok: false, error: "no ranking data for this weapon" };
	}

	const ranking: RankingEntry[] = playersWithResults
		.map((player) => {
			return { playerId: player.id, name: player.name, rating: getWeaponRating(player, weapon) };
		})
		.sort((a, b) => b.rating - a.rating);

	return { ok: true, value: ranking };
} */
