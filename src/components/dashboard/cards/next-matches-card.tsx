import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Loader2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TeamLogo } from "@/components/team-logo";
import { getSeasonSchedule, type ScheduleEntry } from "@/lib/stats.functions";

// Team names can differ in whitespace between the briefing and the schedule page.
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

function stockholmToday(): string {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("sv-SE", { weekday: "short", day: "numeric", month: "short" });
}

function daysUntil(iso: string, today: string): string {
  const diff = Math.round(
    (new Date(iso + "T00:00:00").getTime() - new Date(today + "T00:00:00").getTime()) /
      (24 * 60 * 60 * 1000),
  );
  if (diff === 0) return "idag";
  if (diff === 1) return "imorgon";
  return `om ${diff} dagar`;
}

type NextInfo = { game: ScheduleEntry; isHome: boolean; opponent: string };

function toInfo(game: ScheduleEntry, team: string): NextInfo {
  const isHome = norm(game.homeTeam) === norm(team);
  return { game, isHome, opponent: isHome ? game.awayTeam : game.homeTeam };
}

// Finds each team's next match AFTER the match this briefing is about (the
// first meeting between the two teams from today on, played or not). If no
// such meeting is in the schedule, it falls back to the next match from today.
export function computeNextMatches(
  games: ScheduleEntry[],
  home: string,
  away: string,
  today: string,
) {
  const involves = (g: ScheduleEntry, team: string) =>
    norm(g.homeTeam) === norm(team) || norm(g.awayTeam) === norm(team);
  const sorted = [...games].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  const meeting =
    sorted.find((g) => g.date >= today && involves(g, home) && involves(g, away)) ?? null;
  const isAfterRef = (g: ScheduleEntry) => (meeting ? g.date > meeting.date : g.date >= today);
  const upcoming = sorted.filter((g) => !g.played && isAfterRef(g));

  const homeNextGame = upcoming.find((g) => involves(g, home)) ?? null;
  const awayNextGame = upcoming.find((g) => involves(g, away)) ?? null;
  const homeNext = homeNextGame ? toInfo(homeNextGame, home) : null;
  const awayNext = awayNextGame ? toInfo(awayNextGame, away) : null;

  // Only shown when the home team's next match is on the road.
  const homeNextHomeGame =
    homeNext && !homeNext.isHome
      ? (upcoming.find((g) => norm(g.homeTeam) === norm(home)) ?? null)
      : null;
  const homeNextHome = homeNextHomeGame ? toInfo(homeNextHomeGame, home) : null;

  return { meeting, homeNext, awayNext, homeNextHome };
}

function MatchLine({ info, today }: { info: NextInfo; today: string }) {
  return (
    <div className="space-y-1">
      <div className="flex min-w-0 items-center gap-2">
        <span className="shrink-0 text-xs text-muted-foreground">
          {info.isHome ? "vs" : "@"}
        </span>
        <TeamLogo team={info.opponent} size="sm" />
        <span className="truncate font-semibold">{info.opponent}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="capitalize">{formatDate(info.game.date)}</span>
        <span>· {daysUntil(info.game.date, today)}</span>
        <Badge variant={info.isHome ? "secondary" : "outline"}>
          {info.isHome ? "Hemma" : "Borta"}
        </Badge>
      </div>
    </div>
  );
}

function TeamColumn({
  label,
  team,
  next,
  nextHome,
  today,
}: {
  label: string;
  team: string;
  next: NextInfo | null;
  nextHome?: NextInfo | null;
  today: string;
}) {
  return (
    <div className="min-w-0 space-y-3 rounded-md border border-border p-3">
      <div className="flex min-w-0 items-center gap-2">
        <TeamLogo team={team} size="sm" />
        <span className="truncate text-sm font-medium">{team}</span>
        <span className="ml-auto shrink-0 text-xs text-muted-foreground">{label}</span>
      </div>
      {next ? (
        <MatchLine info={next} today={today} />
      ) : (
        <p className="text-sm text-muted-foreground">Ingen kommande match i schemat.</p>
      )}
      {nextHome ? (
        <div className="space-y-1 border-t border-border pt-3">
          <div className="text-xs font-medium text-muted-foreground">Nästa hemmamatch</div>
          <MatchLine info={nextHome} today={today} />
        </div>
      ) : null}
    </div>
  );
}

export function NextMatchesCard({
  home,
  away,
  season,
}: {
  home: string;
  away: string;
  season: string;
}) {
  const fetchSchedule = useServerFn(getSeasonSchedule);
  const query = useQuery({
    queryKey: ["schedule", season],
    queryFn: () => fetchSchedule({ data: { season } }),
    enabled: !!season,
    staleTime: 60 * 60 * 1000,
  });

  const today = stockholmToday();
  const result = query.data ? computeNextMatches(query.data.games, home, away, today) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarClock className="h-4 w-4" />
          Nästa match
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {result?.meeting
            ? `Efter mötet ${formatDate(result.meeting.date)}.`
            : "Närmast kommande match från idag."}
        </p>
      </CardHeader>
      <CardContent>
        {query.isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Hämtar spelschemat…
          </div>
        ) : query.isError || !result ? (
          <p className="text-sm text-muted-foreground">Kunde inte hämta spelschemat.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <TeamColumn
              label="Hemmalag"
              team={home}
              next={result.homeNext}
              nextHome={result.homeNextHome}
              today={today}
            />
            <TeamColumn label="Bortalag" team={away} next={result.awayNext} today={today} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}