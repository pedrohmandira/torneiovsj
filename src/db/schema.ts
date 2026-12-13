import { pgTable, pgEnum, uuid, varchar, text, date, integer, boolean, timestamp, primaryKey, uniqueIndex, index, check, customType } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const eligibilityEnum = pgEnum("eligibility", ["morador", "rachao", "ambos"]);
export const positionEnum = pgEnum("preferred_position", ["goleiro", "linha"]);
export const tournamentStatusEnum = pgEnum("tournament_status", ["inscricoes", "times_sorteados", "em_andamento", "encerrado"]);
export const stageEnum = pgEnum("match_stage", ["grupo", "quartas", "semifinal", "final", "terceiro_lugar"]);
export const matchStatusEnum = pgEnum("match_status", ["agendada", "em_andamento", "encerrada"]);
const citext = customType<{ data: string; driverData: string }>({ dataType: () => "citext" });

export const tournaments = pgTable("tournaments", {
  id: uuid("id").defaultRandom().primaryKey(), name: varchar("name", { length: 160 }).notNull(), date: date("date").notNull(),
  status: tournamentStatusEnum("status").notNull().default("inscricoes"), createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const players = pgTable("players", {
  id: uuid("id").defaultRandom().primaryKey(), tournamentId: uuid("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  name: citext("name").notNull(), nickname: varchar("nickname", { length: 80 }), phone: varchar("phone", { length: 30 }),
  eligibility: eligibilityEnum("eligibility").notNull(), preferredPosition: positionEnum("preferred_position").notNull().default("linha"),
  isGoalkeeper: boolean("is_goalkeeper").notNull().default(false), createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex("players_tournament_name_uq").on(t.tournamentId, t.name), index("players_tournament_idx").on(t.tournamentId)]);
export const teams = pgTable("teams", {
  id: uuid("id").defaultRandom().primaryKey(), tournamentId: uuid("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 80 }).notNull(), color: varchar("color", { length: 30 }).notNull(), group: varchar("group_name", { length: 1 }), createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("teams_tournament_idx").on(t.tournamentId), uniqueIndex("teams_tournament_name_uq").on(t.tournamentId, t.name)]);
export const teamPlayers = pgTable("team_players", {
  teamId: uuid("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }), playerId: uuid("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
}, t => [primaryKey({ columns: [t.teamId, t.playerId] }), uniqueIndex("team_players_player_uq").on(t.playerId)]);
export const matches = pgTable("matches", {
  id: uuid("id").defaultRandom().primaryKey(), tournamentId: uuid("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  stage: stageEnum("stage").notNull(), group: varchar("group_name", { length: 1 }), round: integer("round"), homeTeamId: uuid("home_team_id").notNull().references(() => teams.id, { onDelete: "restrict" }),
  awayTeamId: uuid("away_team_id").notNull().references(() => teams.id, { onDelete: "restrict" }), status: matchStatusEnum("status").notNull().default("agendada"),
  homeScore: integer("home_score").notNull().default(0), awayScore: integer("away_score").notNull().default(0),
  homePenalties: integer("home_penalties"), awayPenalties: integer("away_penalties"), order: integer("order").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("matches_tournament_idx").on(t.tournamentId), index("matches_home_idx").on(t.homeTeamId), index("matches_away_idx").on(t.awayTeamId), check("matches_different_teams", sql`${t.homeTeamId} <> ${t.awayTeamId}`), check("matches_scores_nonnegative", sql`${t.homeScore} >= 0 AND ${t.awayScore} >= 0`), check("matches_penalties_valid", sql`(${t.homePenalties} IS NULL AND ${t.awayPenalties} IS NULL) OR (${t.homePenalties} IS NOT NULL AND ${t.awayPenalties} IS NOT NULL AND ${t.homePenalties} >= 0 AND ${t.awayPenalties} >= 0 AND ${t.homePenalties} <> ${t.awayPenalties} AND ${t.homeScore} = ${t.awayScore} AND ${t.stage} <> 'grupo')`)]);
export const goals = pgTable("goals", {
  id: uuid("id").defaultRandom().primaryKey(), matchId: uuid("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  playerId: uuid("player_id").notNull().references(() => players.id, { onDelete: "restrict" }), teamId: uuid("team_id").notNull().references(() => teams.id, { onDelete: "restrict" }),
  minute: integer("minute"), isOwnGoal: boolean("is_own_goal").notNull().default(false), createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("goals_match_idx").on(t.matchId), index("goals_scorer_idx").on(t.playerId, t.isOwnGoal), check("goals_minute_nonnegative", sql`${t.minute} IS NULL OR ${t.minute} >= 0`)]);
export const matchGoalkeepers = pgTable("match_goalkeepers", {
  matchId: uuid("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }), teamId: uuid("team_id").notNull().references(() => teams.id, { onDelete: "restrict" }),
  playerId: uuid("player_id").notNull().references(() => players.id, { onDelete: "restrict" }),
}, t => [primaryKey({ columns: [t.matchId, t.teamId] }), index("match_goalkeepers_player_idx").on(t.playerId)]);
export const draws = pgTable("draws", {
  id: uuid("id").defaultRandom().primaryKey(), tournamentId: uuid("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  seed: text("seed").notNull(), groupCount: integer("group_count").notNull().default(1), createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("draws_tournament_idx").on(t.tournamentId)]);
