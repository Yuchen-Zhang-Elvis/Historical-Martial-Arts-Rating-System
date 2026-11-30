import type { Result } from "./result";
import type { Player as ModelPlayer, RankingEntry } from "./hma";

type Identity = { id: string; name: string };

type EventData = {
    eventId: string;
    weapon: string;
    opponentsDefeated: number;
    roundsWon: number;
    roundsLost: number;
};

type Athlete = Identity & {
    registeredTime: string;
    results: EventData[];
};

type Profile = ReturnType<ModelPlayer["getCompetitiveProfile"]>;

type ClubData = Identity & {
    memberIds: string[];
    totalRating: number;
};

type Membership = {
    clubId: string;
    playerId: string;
};

type Guard<T> = (data: unknown) => data is T;

// ==================== JSON VALIDATION ====================

function isObject(data: unknown): data is Record<string, unknown> {
    return typeof data === "object" && data !== null && !Array.isArray(data);
}

function isIdentity(data: unknown): data is Identity {
    return isObject(data)
        && typeof data.id === "string"
        && typeof data.name === "string";
}

function isEvent(data: unknown): data is EventData {
    return isObject(data)
        && typeof data.eventId === "string"
        && typeof data.weapon === "string"
        && typeof data.opponentsDefeated === "number"
        && typeof data.roundsWon === "number"
        && typeof data.roundsLost === "number";
}

function isAthlete(data: unknown): data is Athlete {
    return isIdentity(data)
        && "registeredTime" in data
        && typeof data.registeredTime === "string"
        && "results" in data
        && Array.isArray(data.results)
        && data.results.every(isEvent);
}

function isProfile(data: unknown): data is Profile {
    return isIdentity(data)
        && "registeredTime" in data
        && typeof data.registeredTime === "string"
        && "totalRoundsWon" in data
        && typeof data.totalRoundsWon === "number"
        && "totalRoundsLost" in data
        && typeof data.totalRoundsLost === "number"
        && "weaponRatings" in data
        && Array.isArray(data.weaponRatings)
        && data.weaponRatings.every((rating: unknown) =>
            isObject(rating)
            && typeof rating.weapon === "string"
            && typeof rating.rating === "number"
        )
        && "results" in data
        && Array.isArray(data.results)
        && data.results.every((result: unknown) =>
            isEvent(result)
            && "eventScore" in result
            && typeof result.eventScore === "number"
        );
}

function isClub(data: unknown): data is ClubData {
    return isIdentity(data)
        && "totalRating" in data
        && typeof data.totalRating === "number"
        && "memberIds" in data
        && Array.isArray(data.memberIds)
        && data.memberIds.every((id: unknown) => typeof id === "string");
}

function isMembership(data: unknown): data is Membership {
    return isObject(data)
        && typeof data.clubId === "string"
        && typeof data.playerId === "string";
}

function isRanking(data: unknown): data is RankingEntry {
    return isObject(data)
        && typeof data.playerId === "string"
        && typeof data.name === "string"
        && typeof data.rating === "number";
}

function arrayOf<T>(check: Guard<T>): Guard<T[]> {
    return (data): data is T[] => Array.isArray(data) && data.every(check);
}

// ==================== API CLIENT ====================

/**
 * Sends HTTP requests and validates JSON responses.
 * Does not perform rating calculations or modify HTML.
 */
class HmaApi {
    public async request<T>(
        method: "GET" | "POST" | "DELETE",
        path: string,
        check: Guard<T>,
        body?: unknown,
    ): Promise<Result<T, string>> {
        try {
            const response = await fetch(path, {
                method,
                headers: body === undefined
                    ? undefined
                    : { "Content-Type": "application/json" },
                body: body === undefined
                    ? undefined
                    : JSON.stringify(body),
            });

            const data: unknown = await response.json();

            if (!response.ok) {
                return {
                    ok: false,
                    error: isObject(data) && typeof data.error === "string"
                        ? data.error
                        : `Request failed: ${response.status}`,
                };
            }

            return check(data)
                ? { ok: true, value: data }
                : { ok: false, error: "Invalid server response" };
        } catch {
            return {
                ok: false,
                error: "Could not reach or read the server",
            };
        }
    }
}

// ==================== DOM HELPERS ====================

function el(id: string): HTMLElement {
    const found = document.getElementById(id);

    if (found === null) {
        throw new Error(`Missing HTML element: ${id}`);
    }

    return found;
}

function value(id: string): string {
    return (el(id) as HTMLInputElement).value.trim();
}

function selectedLabel(id: string): string {
    const choice = el(id) as HTMLSelectElement;
    return choice.selectedOptions[0]?.textContent ?? choice.value;
}

function status(
    id: string,
    text: string,
    error = false,
    success = false,
): void {
    el(id).textContent = text;
    el(id).className = error
        ? "status error"
        : success ? "status success" : "status";
}

function button(label: string, action: () => void): HTMLButtonElement {
    const result = document.createElement("button");
    result.type = "button";
    result.className = "small";
    result.textContent = label;
    result.addEventListener("click", action);
    return result;
}

type Cell = string | number | HTMLElement;

function table(columns: string[], rows: Cell[][]): HTMLTableElement {
    const result = document.createElement("table");
    const header = document.createElement("tr");

    for (const title of columns) {
        const th = document.createElement("th");
        th.textContent = title;
        header.append(th);
    }

    result.append(header);

    for (const values of rows) {
        const tr = document.createElement("tr");

        for (const item of values) {
            const td = document.createElement("td");

            if (typeof item === "string" || typeof item === "number") {
                td.textContent = String(item);
            } else {
                td.append(item);
            }

            tr.append(td);
        }

        result.append(tr);
    }

    return result;
}

function on(
    id: string,
    event: "click" | "submit",
    action: () => void,
): void {
    el(id).addEventListener(event, (e) => {
        if (event === "submit") {
            e.preventDefault();
        }

        action();
    });
}

// ==================== PAGE CONTROLLER ====================

/**
 * Connects user actions with the API and updates HTML.
 * The backend is responsible for rankings and rating rules.
 */
class HmaPage {
    private readonly api = new HmaApi();

    public constructor() {
        on("refresh-player-rankings", "click", () => void this.playerRankings());
        on("refresh-players", "click", () => void this.players());
        on("refresh-club-rankings", "click", () => void this.clubRankings());

        on("quick-profile-form", "submit", () => {
            void this.openProfile(value("quick-player-id"), "#rankings");
        });

        on("player-profile-form", "submit", () => {
            void this.showProfile(value("profile-player-id"));
        });

        on("register-player-form", "submit", () => void this.register());
        on("record-result-form", "submit", () => void this.recordResult());
        on("create-club-form", "submit", () => void this.createClub());
        on("delete-club-form", "submit", () => void this.deleteClub());
        on("join-club-form", "submit", () => void this.joinClub());
        on("leave-club-form", "submit", () => void this.leaveClub());
    }

    private async load<T>(
        path: string,
        check: Guard<T>,
        statusId: string,
    ): Promise<T | undefined> {
        status(statusId, "Loading...");

        const result = await this.api.request("GET", path, check);
        status(statusId, result.ok ? "" : result.error, !result.ok);

        return result.ok ? result.value : undefined;
    }

    private async submit<T>(
        method: "POST" | "DELETE",
        path: string,
        check: Guard<T>,
        statusId: string,
        success: (data: T) => string,
        body?: unknown,
    ): Promise<boolean> {
        status(statusId, "Submitting...");

        const result = await this.api.request(method, path, check, body);

        status(
            statusId,
            result.ok ? success(result.value) : result.error,
            !result.ok,
            result.ok,
        );

        return result.ok;
    }

    // ==================== PLAYER RANKINGS ====================

    private async playerRankings(): Promise<void> {
        const weapon = value("player-ranking-weapon");

        el("ranking-result-weapon").textContent =
            `Weapon: ${selectedLabel("player-ranking-weapon")}`;

        el("player-ranking-list").replaceChildren();
        window.location.hash = "#ranking-results";

        const entries = await this.load(
            `rankings/${encodeURIComponent(weapon)}`,
            arrayOf(isRanking),
            "player-ranking-status"
        );

        if (entries === undefined) {
            return;
        }

        // Player rankings are already sorted by the backend.
        el("player-ranking-list").replaceChildren(table(
            ["Rank", "Athlete", "Rating", "Profile"],
            entries.map((player, index) => [
                index + 1,
                player.name,
                player.rating,
                button("View Profile", () => {
                    void this.openProfile(player.playerId, "#ranking-results");
                }),
            ]),
        ));
    }

    // ==================== REGISTERED PLAYERS ====================

    private async players(): Promise<void> {
        const container = el("player-list");
        container.replaceChildren();

        const athletes = await this.load(
            "players",
            arrayOf(isAthlete),
            "player-list-status"
        );

        if (athletes === undefined) {
            return;
        }

        if (athletes.length === 0) {
            status("player-list-status", "No registered athletes yet.");
            return;
        }

        container.append(table(
            ["Player ID", "Athlete", "Profile"],
            athletes.map((player) => [
                player.id,
                player.name,
                button("View Profile", () => {
                    void this.openProfile(player.id, "#rankings");
                }),
            ]),
        ));
    }

    // ==================== PLAYER PROFILE ====================

    private async openProfile(id: string, back: string): Promise<void> {
        (el("profile-player-id") as HTMLInputElement).value = id;
        (el("profile-back-link") as HTMLAnchorElement).href = back;

        window.location.hash = "#athlete-profile";
        await this.showProfile(id);
    }

    private async showProfile(id: string): Promise<void> {
        const container = el("player-profile-result");
        container.replaceChildren();

        if (id === "") {
            status("player-profile-status", "Please enter a Player ID.", true);
            return;
        }

        const profile = await this.load(
            `players/${encodeURIComponent(id)}/profile`,
            isProfile,
            "player-profile-status"
        );

        if (profile === undefined) {
            return;
        }

        const heading = document.createElement("h3");
        heading.textContent = profile.name;

        const info = document.createElement("p");
        info.textContent =
            `Player ID: ${profile.id} | Registered: ${profile.registeredTime}`;

        const totals = document.createElement("p");
        totals.textContent =
            `Rounds Won: ${profile.totalRoundsWon} | Rounds Lost: ${profile.totalRoundsLost}`;

        const ratingsTitle = document.createElement("h3");
        ratingsTitle.textContent = "Weapon Ratings";

        const historyTitle = document.createElement("h3");
        historyTitle.textContent = "Tournament History";

        container.append(
            heading,
            info,
            totals,
            ratingsTitle,
            table(
                ["Weapon", "Rating"],
                profile.weaponRatings.map((r) => [r.weapon, r.rating]),
            ),
            historyTitle,
            table(
                ["Event", "Weapon", "Defeated", "Won", "Lost", "Event Score"],
                profile.results.map((r) => [
                    r.eventId,
                    r.weapon,
                    r.opponentsDefeated,
                    r.roundsWon,
                    r.roundsLost,
                    r.eventScore,
                ]),
            ),
        );
    }

    // ==================== REGISTER PLAYER ====================

    private async register(): Promise<void> {
        await this.submit(
            "POST",
            "players",
            isAthlete,
            "register-player-status",
            (player) => `Athlete registered: ${player.name} (${player.id})`,
            {
                id: value("new-player-id"),
                name: value("new-player-name"),
                registeredTime: value("new-player-time"),
            },
        );
    }

    // ==================== TOURNAMENT RESULT ====================

    private async recordResult(): Promise<void> {
        const id = value("result-player-id");

        const succeeded = await this.submit(
            "POST",
            `players/${encodeURIComponent(id)}/results`,
            isEvent,
            "record-result-status",
            () => `Result recorded for ${id}. You can submit another event.`,
            {
                eventId: value("result-event-id"),
                weapon: value("result-weapon"),
                opponentsDefeated: Number(value("result-opponents")),
                roundsWon: Number(value("result-won")),
                roundsLost: Number(value("result-lost")),
            },
        );

        if (succeeded) {
            for (const field of [
                "result-event-id",
                "result-opponents",
                "result-won",
                "result-lost",
            ]) {
                (el(field) as HTMLInputElement).value = "";
            }
        }
    }

    // ==================== CLUB RANKINGS ====================

    private async clubRankings(): Promise<void> {
        const container = el("club-ranking-list");
        container.replaceChildren();

        window.location.hash = "#club-ranking-results";

        // All club ratings and sorting are handled by RatingSystem.
        const clubs = await this.load(
            "clubs",
            arrayOf(isClub),
            "club-ranking-status"
        );

        if (clubs === undefined) {
            return;
        }

        if (clubs.length === 0) {
            status("club-ranking-status", "No clubs have been registered yet.");
            return;
        }

        container.append(table(
            ["Rank", "Club", "Total Rating", "Details"],
            clubs.map((club, index) => [
                index + 1,
                club.name,
                club.totalRating,
                button("View Members", () => {
                    void this.clubDetails(club.id);
                }),
            ]),
        ));
    }

    // ==================== CLUB DETAILS ====================

    private async clubDetails(id: string): Promise<void> {
        const container = el("club-members");
        container.replaceChildren();

        window.location.hash = "#club-details";

        const clubs = await this.load(
            "clubs",
            arrayOf(isClub),
            "club-details-status"
        );

        if (clubs === undefined) {
            return;
        }

        const selected = clubs.find((club) => club.id === id);

        if (selected === undefined) {
            status("club-details-status", "Club doesn't exist.", true);
            return;
        }

        el("club-details-name").textContent = selected.name;
        el("club-details-weapon").textContent =
            `Total Rating: ${selected.totalRating}`;

        if (selected.memberIds.length === 0) {
            status("club-details-status", "This club has no members yet.");
            return;
        }

        const members = await Promise.all(
            selected.memberIds.map(async (playerId) => ({
                playerId,
                answer: await this.api.request(
                    "GET",
                    `players/${encodeURIComponent(playerId)}/profile`,
                    isProfile,
                ),
            }))
        );

        container.append(table(
            ["Player ID", "Athlete", "Profile"],
            members.map(({ playerId, answer }) => {
                if (!answer.ok) {
                    return [playerId, "Unavailable", "—"];
                }

                const player = answer.value;

                return [
                    player.id,
                    player.name,
                    button("View Profile", () => {
                        void this.openProfile(player.id, "#club-details");
                    }),
                ];
            }),
        ));

        const failed = members.filter((member) => !member.answer.ok).length;

        status(
            "club-details-status",
            failed > 0
                ? `${failed} member profile(s) could not be loaded.`
                : "",
            failed > 0,
        );
    }

    // ==================== CREATE CLUB ====================

    private async createClub(): Promise<void> {
        await this.submit(
            "POST",
            "clubs",
            isIdentity,
            "create-club-status",
            (club) => `Club created: ${club.name} (${club.id})`,
            {
                id: value("new-club-id"),
                name: value("new-club-name"),
            },
        );
    }

    // ==================== DELETE CLUB ====================

    private async deleteClub(): Promise<void> {
        const id = value("delete-club-id");

        if (!window.confirm(
            `Delete club ${id}? Players and results will be kept.`
        )) {
            return;
        }

        await this.submit(
            "DELETE",
            `clubs/${encodeURIComponent(id)}`,
            isIdentity,
            "delete-club-status",
            (club) => `Club deleted: ${club.name}`,
        );
    }

    // ==================== JOIN CLUB ====================

    private async joinClub(): Promise<void> {
        const id = value("join-club-id");

        await this.submit(
            "POST",
            `clubs/${encodeURIComponent(id)}/members`,
            isMembership,
            "join-club-status",
            (member) => `${member.playerId} joined club ${member.clubId}`,
            {
                playerId: value("join-player-id"),
            },
        );
    }

    // ==================== LEAVE CLUB ====================

    private async leaveClub(): Promise<void> {
        const id = value("leave-club-id");
        const playerId = value("leave-player-id");

        await this.submit(
            "DELETE",
            `clubs/${encodeURIComponent(id)}/members/${encodeURIComponent(playerId)}`,
            isMembership,
            "leave-club-status",
            (member) => `${member.playerId} left club ${member.clubId}`,
        );
    }
}

new HmaPage();
