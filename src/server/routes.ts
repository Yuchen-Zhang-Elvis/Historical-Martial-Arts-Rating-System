import { type HttpRequest, type HttpResponse, type Route, respond } from "./framework/router";
import { 
	addPlayer, 
	addTournamentResult, 
	getPlayer, 
	getWeaponRanking, 
	listPlayers, 
	getPlayerProfile, 
	listClubs,
    joinClub,
    leaveClub,
    getClubRating,
	addClub,
	removeClub,
} from "./handlers";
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
	//Story 7: player profiles
	{
		method: "GET",
		pattern: "/players/:id/profile",
		handler: getPlayerProfile,
	},
	// Story 8: Club membership and rating
    {
        method: "GET",
        pattern: "/clubs",
        handler: listClubs,
    },
    {
        method: "POST",
        pattern: "/clubs/:id/members",
        handler: joinClub,
    },
    {
        method: "DELETE",
        pattern: "/clubs/:id/members/:playerId",
        handler: leaveClub,
    },
    {
        method: "GET",
        pattern: "/clubs/:id/ratings/:weapon",
        handler: getClubRating,
    },
	{ 
		method: "POST", 
		pattern: "/clubs", 
		handler: addClub 
	},
	{ 
		method: "DELETE", 
		pattern: "/clubs/:id", 
		handler: removeClub 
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
