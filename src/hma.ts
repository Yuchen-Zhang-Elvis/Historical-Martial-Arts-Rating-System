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
 * The result of one player in one tournament.
 *
 * INVARIANTS:
 * - opponentsDefeated is a whole number, opponentsDefeated >= 0
 * - roundsWon is a whole number, roundsWon >= 0
 * - roundsLost is a whole number, roundsLost >= 0
 */
export type TournamentResult = {
	eventId: string;
	weapon: WeaponCategory;
	opponentsDefeated: number;
	roundsWon: number;
	roundsLost: number;
};

/**
 * A player whose tournament results are tracked by the rating system.
 */
export type Player = {
	id: string;
	name: string;
	registeredTime: string;
	results: TournamentResult[];
};

/**
 * A rating system that contains registered players.
 *
 * INVARIANTS:
 * - every player has a unique id
 */
export type RatingSystem = {
	players: Player[];
};

/**
 * Story 1 Function
 */

/**
 * create player
 *
 * @param id the players unique id
 * @param name just name
 * @param registeredTime when do the player set up
 * @returns {Player} a new player with an empty tournament result
 */
export function makePlayer(id: string, name: string, registeredTime: string): Player {
	return {
		id: id,
		name: name,
		registeredTime: registeredTime,
		results: [],
	};
}

/**
 * create rating system
 *
 * @returns {RatingSystem}
 */
export function makeRatingSystem(): RatingSystem {
	return {
		players: [],
	};
}

/**
 * return playerslist
 *
 * @param system
 * @returns {Player[]} all player that registed
 */
export function getPlayersList(system: RatingSystem): Player[] {
	return system.players.slice();
}

/**
 *
 * @param system rating system
 * @param id player id
 * @returns {Result<Player, string>} the player that asked, not in the list than return false
 */
export function getPlayer(system: RatingSystem, id: string): Result<Player, string> {
	const p = system.players.find((a) => a.id === id);

	if (p === undefined) {
		return { ok: false, error: "player dosn't exist" };
	} else {
		return { ok: true, value: p };
	}
}

/**
 * Story 2 Fuction
 */

/**
 *
 * @param system
 * @param player
 * @returns {Result<Player, string>} added player, or error if the id already exists
 */
export function addPlayer(system: RatingSystem, player: Player): Result<Player, string> {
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
}

/**
 * Story 3 Function
 */

/**
 * helper that check weather the result is valid int
 *
 * @param value number to check
 * @returns {boolean} true if the value is a whole number greater than or equal to 0
 */
function validTournamentCount(value: number): boolean {
	return Number.isInteger(value) && value >= 0;
}

/**
 * Creates one tournament result.
 *
 * @param event tournament id
 * @param w weapon category
 * @param n number of opponents taht the player defeated
 * @param rw number of rounds won
 * @param rl number of rounds lost
 * @returns {Result<TournamentResult, string>} tournament result or an error
 */
export function makeTournamentResult(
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
}

/**
 * Adds a tournament result to a registered player.
 *
 * @param system rating system
 * @param Id id of the player
 * @param result tournament result to add
 * @returns {Result<TournamentResult, string>} added result or return erro info
 */
export function addTournamentResult(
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
}

/**
 * Story 4 Function
 */

/**
 * Player position in a weapon ranking.
 */
export type RankingEntry = {
	playerId: string;
	name: string;
	rating: number;
};

/**
 *
 * Calculates the score earned from one tournament result
 *
 * baseScore = 5 × (opponentsDefeated + 1)
 * netRoundRate = (roundsWon - roundsLost) / (roundsWon + roundsLost)
 * eventScore = baseScore × 1*2(netRoundRate) - 5
 *
 * @param result tournament result
 * @returns {number} score earned from this tournament
 */
export function calculateEventScore(result: TournamentResult): number {
	const baseScore = 5 * (result.opponentsDefeated + 1);
	const totalRounds = result.roundsWon + result.roundsLost;
	const netRoundRate = (result.roundsWon - result.roundsLost) / totalRounds;
	const roundMultiplier = 1 + 2 * netRoundRate;

	return baseScore * roundMultiplier - 5;
}

/**
 * Calculates one player's accumulated rating for one weapon category.
 *
 * @param player player whose rating is calculated
 * @param weapon requested weapon category
 * @returns {number} accumulated rating for the weapon
 */
export function getWeaponRating(player: Player, weapon: WeaponCategory): number {
	return player.results
		.filter((result) => result.weapon === weapon)
		.reduce((total, result) => total + calculateEventScore(result), 0);
}

/**
 * Returns the long-term ranking for one weapon category.
 *
 * @param system rating system
 * @param weapon requested weapon category
 * @returns {Result<RankingEntry[], string>} ranking from highest rating to lowest
 */
export function getWeaponRanking(system: RatingSystem, weapon: WeaponCategory): Result<RankingEntry[], string> {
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
}
