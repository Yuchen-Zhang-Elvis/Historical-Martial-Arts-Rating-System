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
