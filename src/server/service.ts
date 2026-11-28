import { Club, Player, RatingSystem, TournamentResult, type WeaponCategory } from "../hma";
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
function loadTournamentResult(value: unknown): Result<TournamentResult, string> {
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

	if (typeof value.id !== "string" || typeof value.name !== "string" || typeof value.registeredTime !== "string") {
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

	const player = new Player(value.id, value.name, value.registeredTime);
    /*
	for (const savedResult of value.results) {
		const loaded = loadTournamentResult(savedResult);

		if (!loaded.ok) {
			return loaded;
		}

		const added = player.addResult(loaded.value);

		if (!added.ok) {
			return { ok: false, error: added.error };
		}
	}*/

	for (const savedResult of value.results) {
    const loaded = loadTournamentResult(savedResult);

    if (!loaded.ok) {
        console.warn("Skipping invalid tournament result:", loaded.error);
        continue;
    }

    const added = player.addResult(loaded.value);

    if (!added.ok) {
        console.warn("Skipping invalid tournament result:", added.error);
        continue;
    }
}

	return { ok: true, value: player };
}


/**
 * Rebuilds a RatingSystem from saved JSON data.
 *
 * Invalid players, results, clubs, and memberships are skipped
 * and reported without stopping the loading process.
 *
 * @param value untrusted JSON data
 * @returns the reconstructed system or an error for invalid structure
 */
export function loadRatingSystem(value: unknown): Result<RatingSystem, string> {
	if (!isObject(value) || !Array.isArray(value.players)) {
		return {
			ok: false,
			error: "saved rating system must contain a players array",
		};
	}

	const system = new RatingSystem();

	// Restore players.
	for (const savedPlayer of value.players) {
		const loaded = loadPlayer(savedPlayer);

		if (!loaded.ok) {
			console.warn("Skipping invalid player:", loaded.error);
			continue;
		}

		const added = system.addPlayer(loaded.value);

		if (!added.ok) {
			console.warn("Skipping invalid player:", added.error);
			continue;
		}
	}

	// Restore clubs.
	// Older save files may not contain a clubs field.
	if (value.clubs !== undefined && !Array.isArray(value.clubs)) {
		console.warn("Skipping invalid clubs data: clubs must be an array");
	}

	if (Array.isArray(value.clubs)) {
		for (const savedClub of value.clubs) {
			if (
				!isObject(savedClub) ||
				typeof savedClub.id !== "string" ||
				typeof savedClub.name !== "string" ||
				!Array.isArray(savedClub.memberIds)
			) {
				console.warn("Skipping invalid club");
				continue;
			}

			const club = new Club(savedClub.id, savedClub.name);
			const added = system.addClub(club);

			if (!added.ok) {
				console.warn("Skipping invalid club:", added.error);
				continue;
			}

			// Restore memberships using RatingSystem.joinClub().
			for (const memberId of savedClub.memberIds) {
				if (typeof memberId !== "string") {
					console.warn("Skipping invalid member ID");
					continue;
				}

				const joined = system.joinClub(savedClub.id, memberId);

				if (!joined.ok) {
					console.warn("Skipping invalid membership:", joined.error);
					continue;
				}
			}
		}
	}

	return { ok: true, value: system };
}
/*
export function loadRatingSystem(value: unknown): Result<RatingSystem, string> {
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
}*/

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

        clubs: system.getClubsList().map((club) => ({
            id: club.getId(),
            name: club.getName(),
            memberIds: club.getMembers().map((player) => player.getId()),
        })),
    };
}
/*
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
}*/

/**
 * Saves the complete rating system to the service's JSON file.
 *
 * @param service the application service
 * @returns ok after the file is written, or an error when saving fails
 */
export function saveService(service: AppService): Promise<Result<void, string>> {
	return writeJsonFile(service.saveFile, savedData(service.system));
}


/**
 * Builds the service and restores saved state from disk.
 *
 * Invalid or unreadable save files are reported.
 * The service starts with an empty system if recovery fails.
 *
 * @param saveFile path of the JSON persistence file
 * @returns the service handlers will be given
 */
export async function startService(saveFile: string = "data/hma-rating.json"): Promise<AppService> {
    const read = await readJsonFile(saveFile);

    if (!read.ok) {
        console.error("Could not load saved data:", read.error);

        return {
            name: "Yuchen HMA SYSTEM",
            system: new RatingSystem(),
            saveFile: saveFile,
        };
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
        console.error("Invalid saved rating system:", loaded.error);

        return {
            name: "Yuchen HMA SYSTEM",
            system: new RatingSystem(),
            saveFile: saveFile,
        };
    }

    return {
        name: "Yuchen HMA SYSTEM",
        system: loaded.value,
        saveFile: saveFile,
    };
}
/*
export async function startService(saveFile: string = "data/hma-rating.json"): Promise<AppService> {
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
*/
