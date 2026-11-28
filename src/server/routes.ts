import { type HttpRequest, type HttpResponse, type Route, respond } from "./framework/router";
import { addPlayer, addTournamentResult, getPlayer, getWeaponRanking, listPlayers, getPlayerProfile} from "./handlers";
import type { AppService } from "./service";

/**
 * The route table mapping HTTP methods and paths to handlers.
 *
 * Routes are tried in order and the first matching route is used.
 */
export const routes: Route<AppService>[] = [
	{ method: "GET", pattern: "/health", handler: getHealth },

	{ method: "GET", pattern: "/players", handler: listPlayers },
	{ method: "GET", pattern: "/players/:id", handler: getPlayer },
	{ method: "POST", pattern: "/players", handler: addPlayer },
	{
		method: "POST",
		pattern: "/players/:id/results",
		handler: addTournamentResult,
	},
	{
		method: "GET",
		pattern: "/rankings/:weapon",
		handler: getWeaponRanking,
	},
	{
		method: "GET",
		pattern: "/players/:id/profile",
		handler: getPlayerProfile,
	},
];

/**
 * GET /health
 *
 * Reports that the backend service is running.
 *
 * @param _request the HTTP request
 * @param service the application service
 * @returns 200 with the service name
 */
export function getHealth(_request: HttpRequest, service: AppService): HttpResponse {
	return respond(200, {
		ok: true,
		service: service.name,
	});
}
