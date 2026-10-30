import {
	Player,
	RatingSystem,
	TournamentResult,
	type WeaponCategory,
} from "../hma";
import type { Result } from "../result";
import { readJsonFile, writeJsonFile } from "./persistence";

/**
 * The state shared by all handlers.
 *
 * `system` is the current rating system.
 * `saveFile` is the JSON file used for persistence.
 */
export type AppService = {
	name: string;
	system: RatingSystem;
	saveFile: string;
};

/**
 * Checks whether a value is a plain object.
 *
 * @param value the value to check
 * @returns true when the value is a non-null object and not an array
 */
function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Checks whether a value is a valid weapon category.
 *
 * @param value the value to check
 * @returns true when the value is one of the supported weapon categories
 */
function isWeaponCategory(value: unknown): value is WeaponCategory {
	return (
		value === "longsword" ||
		value === "longblade" ||
		value === "rapier" ||
		value === "rapier-dagger" ||
		value === "single-hand-sword" ||
		value === "single-hand-blade" ||
		value === "sword-buckler"
	);
}

/**
 * Converts one saved value into a TournamentResult.
 *
 * @param value untrusted JSON data
 * @returns the reconstructed result, or an error when the data is malformed
 */
function loadTournamentResult(
	value: unknown,
): Result<TournamentResult, string> {
	if (!isObject(value)) {
		return { ok: false, error: "tournament result must be an object" };
	}

	if (typeof value.eventId !== "string") {
		return { ok: false, error: "tournament eventId must be a string" };
	}

	if (!isWeaponCategory(value.weapon)) {
		return { ok: false, error: "invalid tournament weapon category" };
	}

	if (
		typeof value.opponentsDefeated !== "number" ||
		typeof value.roundsWon !== "number" ||
		typeof value.roundsLost !== "number"
	) {
		return {
			ok: false,
			error: "tournament counts must be numbers",
		};
	}

	const result = new TournamentResult(
		value.eventId,
		value.weapon,
		value.opponentsDefeated,
		value.roundsWon,
		value.roundsLost,
	);

	return { ok: true, value: result };
}

/**
 * Converts one saved value into a Player.
 *
 * Tournament results are restored through Player.addResult so the player's
 * invariant is checked while loading.
 *
 * @param value untrusted JSON data
 * @returns the reconstructed player, or an error when the data is invalid
 */
function loadPlayer(value: unknown): Result<Player, string> {
	if (!isObject(value)) {
		return { ok: false, error: "player must be an object" };
	}

	if (
		typeof value.id !== "string" ||
		typeof value.name !== "string" ||
		typeof value.registeredTime !== "string"
	) {
		return {
			ok: false,
			error: "player information is invalid",
		};
	}

	if (!Array.isArray(value.results)) {
		return {
			ok: false,
			error: "player results must be an array",
		};
	}

	const player = new Player(
		value.id,
		value.name,
		value.registeredTime,
	);

	for (const savedResult of value.results) {
		const loaded = loadTournamentResult(savedResult);

		if (!loaded.ok) {
			return loaded;
		}

		const added = player.addResult(loaded.value);

		if (!added.ok) {
			return { ok: false, error: added.error };
		}
	}

	return { ok: true, value: player };
}

/**
 * Rebuilds a RatingSystem from untrusted saved JSON data.
 *
 * Players and tournament results are restored through the model's constructors
 * and operations so saved data cannot bypass model invariants.
 *
 * @param value untrusted JSON data
 * @returns the reconstructed rating system, or an error when the saved data
 *   is malformed or would break a model invariant
 */
export function loadRatingSystem(
	value: unknown,
): Result<RatingSystem, string> {
	if (!isObject(value) || !Array.isArray(value.players)) {
		return {
			ok: false,
			error: "saved rating system must contain a players array",
		};
	}

	const system = new RatingSystem();

	for (const savedPlayer of value.players) {
		const loaded = loadPlayer(savedPlayer);

		if (!loaded.ok) {
			return loaded;
		}

		const added = system.addPlayer(loaded.value);

		if (!added.ok) {
			return { ok: false, error: added.error };
		}
	}

	return { ok: true, value: system };
}

/**
 * Converts the current model into plain data that can be written as JSON.
 *
 * @param system the rating system to save
 * @returns plain JSON-compatible data
 */
function savedData(system: RatingSystem): unknown {
	return {
		players: system.getPlayersList().map((player) => ({
			id: player.getId(),
			name: player.getName(),
			registeredTime: player.getRegisteredTime(),
			results: player.getResults().map((result) => ({
				eventId: result.getEventId(),
				weapon: result.getWeapon(),
				opponentsDefeated: result.getOpponentsDefeated(),
				roundsWon: result.getRoundsWon(),
				roundsLost: result.getRoundsLost(),
			})),
		})),
	};
}

/**
 * Saves the complete rating system to the service's JSON file.
 *
 * @param service the application service
 * @returns ok after the file is written, or an error when saving fails
 */
export function saveService(
	service: AppService,
): Promise<Result<void, string>> {
	return writeJsonFile(
		service.saveFile,
		savedData(service.system),
	);
}

/**
 * Builds the service and restores saved state from disk.
 *
 * A missing save file starts with an empty RatingSystem.
 *
 * @param saveFile path of the JSON persistence file
 * @returns the service handlers will be given
 */
export async function startService(
	saveFile: string = "data/hma-rating.json",
): Promise<AppService> {
	const read = await readJsonFile(saveFile);

	if (!read.ok) {
		throw new Error(read.error);
	}

	if (read.value === undefined) {
		return {
			name: "Yuchen HMA SYSTEM",
			system: new RatingSystem(),
			saveFile: saveFile,
		};
	}

	const loaded = loadRatingSystem(read.value);

	if (!loaded.ok) {
		throw new Error(loaded.error);
	}

	return {
		name: "Yuchen HMA SYSTEM",
		system: loaded.value,
		saveFile: saveFile,
	};
}
