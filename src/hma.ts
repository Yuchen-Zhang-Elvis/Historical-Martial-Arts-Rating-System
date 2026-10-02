
/**
 * The Weapontype is the variables that divid different 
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
 * The result of one competitor in one tournament.
 *
 * INVARIANTS:
 * - opponentsDefeated is a number, opponentsDefeated >= 0
 * - roundsWon is a number, roundsWon >= 0
 * - roundsLost is a number, roundsLost >= 0
 */
export type TournamentResult = {
	eventId: string;
	weapon: WeaponCategory;
	opponentsDefeated: number;
	roundsWon: number;
	roundsLost: number;
};

/**
 * A competitor, tournament results are attached to rate score which effect World Ranking in RatingSystem.
 */
export type Competitor = {
	id: string;
	name: string;
	results: TournamentResult[];
};

/**
 * A rating system containing a number with two decimal places of competitors.
 *
 * INVARIANTS:
 * - every competitor has a unique id
 */
export type RatingSystem = {
	competitors: Competitor[];
};