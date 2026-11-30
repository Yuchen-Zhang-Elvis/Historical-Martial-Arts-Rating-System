import { Club, Player, TournamentResult, type WeaponCategory } from "../hma";
import { fail, type HttpRequest, type HttpResponse, respond } from "./framework/router";
import { type AppService, saveService } from "./service";

/**
 * Checks whether an unknown value is a non-null object and not an array.
 *
 * @param value the value to check
 * @returns true when the value is an object that can contain named fields
 */
function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Checks whether a value is one of the weapon categories supported by
 * the rating system.
 *
 * @param value the value to check
 * @returns true when the value is a valid weapon category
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
 * Converts a Player object into plain data that can be returned as JSON.
 *
 * @param player the player to convert
 * @returns the player's basic information and tournament results
 */
function playerData(player: Player): object {
	return {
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
	};
}

/** ==================== Story 1: View registered player ==================== */

/**
 * GET /players
 *
 * Returns all players currently registered in the rating system.
 *
 * @param _request the HTTP request
 * @param service the application service containing the rating system
 * @returns 200 with all registered players
 */
export function listPlayers(_request: HttpRequest, service: AppService): HttpResponse {
	const players = service.system.getPlayersList().map((player) => playerData(player));

	return respond(200, players);
}

/**
 * GET /players/:id
 *
 * Returns one registered player.
 *
 * @param request params.id contains the requested player id
 * @param service the application service containing the rating system
 * @returns 200 with the player, or 404 when the player does not exist
 */
export function getPlayer(request: HttpRequest, service: AppService): HttpResponse {
	const result = service.system.getPlayer(request.params.id);

	if (!result.ok) {
		return fail(404, result.error);
	}

	return respond(200, playerData(result.value));
}

/** ==================== Story 2: Add a player ==================== */

/**
 * POST /players
 *
 * Adds one new player to the rating system and saves the updated system.
 *
 * @param request body contains id, name, and registeredTime
 * @param service the application service containing the rating system
 * @returns 201 with the added player; 400 for a malformed body;
 *   409 for a duplicate player id; 500 when the updated system cannot be saved
 */
export async function addPlayer(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	if (!isObject(request.body)) {
		return fail(400, "player body must be an object");
	}

	if (
		typeof request.body.id !== "string" ||
		typeof request.body.name !== "string" ||
		typeof request.body.registeredTime !== "string"
	) {
		return fail(400, "player information is invalid");
	}

	const player = new Player(request.body.id, request.body.name, request.body.registeredTime);

	const added = service.system.addPlayer(player);

	if (!added.ok) {
		return fail(409, added.error);
	}

	const saved = await saveService(service);

	if (!saved.ok) {
		return fail(500, saved.error);
	}

	return respond(201, playerData(player));
}

/** ==================== Story 3: Record a tournament result ==================== */

/**
 * POST /players/:id/results
 *
 * Records one tournament result for a registered player and saves the
 * updated rating system.
 *
 * @param request params.id contains the player id and body contains the
 *   tournament result
 * @param service the application service containing the rating system
 * @returns 201 with the recorded result; 400 for malformed or invalid
 *   tournament data; 404 for an unknown player; 500 when saving fails
 */
export async function addTournamentResult(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	if (!isObject(request.body)) {
		return fail(400, "tournament result body must be an object");
	}

	if (
		typeof request.body.eventId !== "string" ||
		!isWeaponCategory(request.body.weapon) ||
		typeof request.body.opponentsDefeated !== "number" ||
		typeof request.body.roundsWon !== "number" ||
		typeof request.body.roundsLost !== "number"
	) {
		return fail(400, "tournament result information is invalid");
	}

	const result = new TournamentResult(
		request.body.eventId,
		request.body.weapon,
		request.body.opponentsDefeated,
		request.body.roundsWon,
		request.body.roundsLost,
	);

	const added = service.system.addTournamentResult(request.params.id, result);

	if (!added.ok) {
		if (added.error === "player dosn't exist") {
			return fail(404, added.error);
		}

		return fail(400, added.error);
	}

	const saved = await saveService(service);

	if (!saved.ok) {
		return fail(500, saved.error);
	}

	return respond(201, {
		eventId: result.getEventId(),
		weapon: result.getWeapon(),
		opponentsDefeated: result.getOpponentsDefeated(),
		roundsWon: result.getRoundsWon(),
		roundsLost: result.getRoundsLost(),
	});
}

/** ==================== Story 4: View a weapon ranking ==================== */

/**
 * GET /rankings/:weapon
 *
 * Returns the accumulated ranking for one weapon category.
 *
 * @param request params.weapon contains the requested weapon category
 * @param service the application service containing the rating system
 * @returns 200 with the ranking; 400 for an unsupported weapon category;
 *   404 when there is no ranking data for the requested weapon
 */
export function getWeaponRanking(request: HttpRequest, service: AppService): HttpResponse {
	const weapon = request.params.weapon;

	if (!isWeaponCategory(weapon)) {
		return fail(400, "invalid weapon category");
	}

	const ranking = service.system.getWeaponRanking(weapon);

	if (!ranking.ok) {
		return fail(404, ranking.error);
	}

	return respond(200, ranking.value);
}

/** ==================== Story 7: View player profiles ==================== */
export function getPlayerProfile(
    request: HttpRequest,
    service: AppService,
): HttpResponse {
    const playerResult = service.system.getPlayer(request.params.id);

    if (!playerResult.ok) {
        return fail(404, playerResult.error);
    }

    const profile = playerResult.value.getCompetitiveProfile();

    return respond(200, profile);
}

/** ==================== Story 8: Club ==================== */
/**
 * GET /clubs
 *
 * Returns all existing clubs and their members.
 *
 * @param _request the HTTP request
 * @param service the application service
 * @returns 200 with all clubs
 */
export function listClubs(_request: HttpRequest, service: AppService): HttpResponse {
	const clubs = service.system.getClubsRankedByTotalRating().map((club) => {
		return {
			id: club.getId(),
			name: club.getName(),
			memberIds: club.getMembers().map((player) => player.getId()),
			totalRating: club.getTotalRating()
		};
	});

	return respond(200, clubs);
}

/**
 * POST /clubs/:id/members
 *
 * Adds a registered player to an existing club.
 *
 * @param request params.id contains the club id and body contains playerId
 * @param service the application service
 * @returns 201 when joined; 400 for invalid body; 404 for unknown ids;
 *   409 when already in a club; 500 when saving fails
 */
export async function joinClub(request: HttpRequest, service: AppService): Promise<HttpResponse> {
    if (!isObject(request.body) || typeof request.body.playerId !== "string") {
        return fail(400, "playerId must be a string");
    }

    const joined = service.system.joinClub(request.params.id, request.body.playerId);

    if (!joined.ok) {
        if (joined.error === "club doesn't exist" || joined.error === "player dosn't exist") {
            return fail(404, joined.error);
        }

        return fail(409, joined.error);
    }

    const saved = await saveService(service);

    if (!saved.ok) {
        return fail(500, saved.error);
    }

    return respond(201, {
        clubId: request.params.id,
        playerId: joined.value.getId(),
    });
}

/**
 * DELETE /clubs/:id/members/:playerId
 *
 * Removes a player from a club.
 *
 * @param request params.id contains club id and params.playerId contains player id
 * @param service the application service
 * @returns 200 when removed; 404 for unknown club or non-member;
 *   500 when saving fails
 */
export async function leaveClub(request: HttpRequest, service: AppService): Promise<HttpResponse> {
    const removed = service.system.leaveClub(request.params.id, request.params.playerId);

    if (!removed.ok) {
        return fail(404, removed.error);
    }

    const saved = await saveService(service);

    if (!saved.ok) {
        return fail(500, saved.error);
    }

    return respond(200, {
        clubId: request.params.id,
        playerId: removed.value.getId(),
    });
}

/**
 * GET /clubs/:id/ratings/:weapon
 *
 * Returns the accumulated club rating for one weapon category.
 *
 * @param request params.id contains club id and params.weapon contains weapon
 * @param service the application service
 * @returns 200 with club rating; 400 for invalid weapon;
 *   404 for unknown club or missing rating data
 */
export function getClubRating(request: HttpRequest, service: AppService): HttpResponse {
    const weapon = request.params.weapon;

    if (!isWeaponCategory(weapon)) {
        return fail(400, "invalid weapon category");
    }

    const rating = service.system.getClubWeaponRating(request.params.id, weapon);

    if (!rating.ok) {
        return fail(404, rating.error);
    }

    return respond(200, {
        clubId: request.params.id,
        weapon: weapon,
        rating: rating.value,
    });
}


/**
 * POST /clubs
 *
 * Creates a new club and saves the updated system.
 *
 * @param request body contains id and name
 * @param service the application service
 * @returns 201 when created; 400 for invalid data;
 *   409 for duplicate id; 500 when saving fails
 */
export async function addClub(request: HttpRequest, service: AppService): Promise<HttpResponse> {
    if (
        !isObject(request.body) ||
        typeof request.body.id !== "string" ||
        typeof request.body.name !== "string"
    ) {
        return fail(400, "club information is invalid");
    }

    const club = new Club(request.body.id, request.body.name);

    const added = service.system.addClub(club);

    if (!added.ok) {
        return fail(409, added.error);
    }

    const saved = await saveService(service);

    if (!saved.ok) {
        return fail(500, saved.error);
    }

    return respond(201, {
        id: club.getId(),
        name: club.getName(),
        memberIds: [],
    });
}

/**
 * DELETE /clubs/:id
 *
 * Deletes an existing club and saves the updated system.
 *
 * @param request params.id contains the club id
 * @param service the application service
 * @returns 200 when deleted; 404 for unknown club;
 *   500 when saving fails
 */
export async function removeClub(request: HttpRequest, service: AppService): Promise<HttpResponse> {
    const removed = service.system.removeClub(request.params.id);

    if (!removed.ok) {
        return fail(404, removed.error);
    }

    const saved = await saveService(service);

    if (!saved.ok) {
        return fail(500, saved.error);
    }

    return respond(200, {
        id: removed.value.getId(),
        name: removed.value.getName(),
    });
}
