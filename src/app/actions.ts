"use server";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { draws, players, teams, teamPlayers, tournaments } from "@/db/schema";
import { COOKIE_NAME, requireAdmin } from "@/lib/auth";
import { makeToken } from "@/lib/auth-token";
import { drawTeams, rosterSignature } from "@/lib/draw";
import { groupSchedule, nextKnockoutRound } from "@/lib/groups";
import { getTournament, TOURNAMENT_ID } from "@/lib/tournament";

const message = (base: string, text: string) => `${base}?erro=${encodeURIComponent(text)}`;
const value = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
function playerInput(data: FormData) {
  const name = value(data, "name").replace(/\s+/g, " ");
  const isGoalkeeper = data.get("isGoalkeeper") === "sim";
  if (name.length < 2 || name.length > 120) throw new Error("Digite o nome completo, com 2 a 120 letras.");
  return { name, isGoalkeeper, preferredPosition: isGoalkeeper ? "goleiro" as const : "linha" as const };
}
function duplicate(error: unknown): boolean { return typeof error === "object" && error !== null && (("code" in error && error.code === "23505") || ("cause" in error && duplicate(error.cause))); }

export async function loginAdmin(data: FormData) {
  const entered = value(data, "password");
  const password = process.env.ADMIN_PASSWORD;
  if (!password) redirect(message("/admin/entrar", "A senha de administração ainda não foi configurada."));
  const a = createHash("sha256").update(entered).digest();
  const b = createHash("sha256").update(password).digest();
  if (!timingSafeEqual(a, b)) redirect(message("/admin/entrar", "Senha incorreta. Confira e tente de novo."));
  (await cookies()).set(COOKIE_NAME, await makeToken(password), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 7 * 24 * 60 * 60 });
  redirect("/admin/jogadores");
}
export async function logoutAdmin() { await requireAdmin(); (await cookies()).delete(COOKIE_NAME); redirect("/"); }

export async function addPlayer(data: FormData) {
  await requireAdmin();
  let input: ReturnType<typeof playerInput>;
  try { input = playerInput(data); } catch (e) { redirect(message("/admin/jogadores", (e as Error).message)); }
  try {
    await getDb().transaction(async tx => {
      const [tournament] = await tx.select().from(tournaments).where(eq(tournaments.id, TOURNAMENT_ID)).for("update");
      if (!tournament || tournament.status !== "inscricoes") throw new Error("O cadastro de jogadores já foi encerrado.");
      await tx.insert(players).values({ ...input, eligibility: null, tournamentId: tournament.id });
    });
  } catch (e) { if (duplicate(e)) redirect(message("/admin/jogadores", "Esse nome já está na lista.")); if (e instanceof Error && e.message === "O cadastro de jogadores já foi encerrado.") redirect(message("/admin/jogadores", e.message)); redirect(message("/admin/jogadores", "Não foi possível adicionar. Tente novamente.")); }
  revalidatePath("/"); revalidatePath("/admin/jogadores"); redirect(`/admin/jogadores?ok=Jogador%20adicionado&added=${randomUUID()}`);
}
export async function updatePlayer(data: FormData) {
  await requireAdmin();
  const id = value(data, "id");
  let input: ReturnType<typeof playerInput>;
  try { input = playerInput(data); } catch (e) { redirect(message("/admin/jogadores", (e as Error).message)); }
  try {
    const tournament = await getTournament();
    if (tournament.status !== "inscricoes") redirect(message("/admin/jogadores", "Para editar jogadores, o cadastro precisa estar aberto."));
    await getDb().update(players).set(input).where(and(eq(players.id, id), eq(players.tournamentId, tournament.id)));
  } catch (e) { if (duplicate(e)) redirect(message("/admin/jogadores", "Esse nome já está na lista.")); if (e && typeof e === "object" && "digest" in e) throw e; redirect(message("/admin/jogadores", "Não foi possível salvar. Tente novamente.")); }
  revalidatePath("/"); revalidatePath("/admin/jogadores"); redirect("/admin/jogadores?ok=Jogador%20atualizado");
}
export async function removePlayer(data: FormData) {
  await requireAdmin();
  const tournament = await getTournament();
  if (tournament.status !== "inscricoes") redirect(message("/admin/jogadores", "Para remover jogadores, o cadastro precisa estar aberto."));
  await getDb().delete(players).where(and(eq(players.id, value(data, "id")), eq(players.tournamentId, tournament.id)));
  revalidatePath("/"); revalidatePath("/admin/jogadores"); redirect("/admin/jogadores?ok=Jogador%20removido");
}
export async function startLiveDraw(data: FormData) {
  await requireAdmin();
  const count = Number(value(data, "count"));
  const groupCount = Number(value(data, "groupCount"));
  const seed = randomUUID();
  if (value(data, "testDraw") === "sim") {
    const roster = await getDb().select().from(players).where(eq(players.tournamentId, TOURNAMENT_ID));
    if (rosterSignature(roster) !== value(data, "rosterSignature")) redirect(message("/admin/sorteio", "A lista de jogadores mudou. Confira os inscritos e tente novamente."));
    try { drawTeams(roster, count, seed, groupCount); }
    catch { redirect(message("/admin/sorteio", "Confira a quantidade de times e os grupos.")); }
    redirect(`/admin/sorteio/teste?count=${count}&groupCount=${groupCount}&seed=${encodeURIComponent(seed)}`);
  }
  try {
    await getDb().transaction(async tx => {
      const [tournament] = await tx.select().from(tournaments).where(eq(tournaments.id, TOURNAMENT_ID)).for("update");
      if (!tournament || !["inscricoes", "times_sorteados"].includes(tournament.status)) throw new Error("O sorteio não pode mais ser alterado.");
      const existing = await tx.select({ id: teams.id }).from(teams).where(eq(teams.tournamentId, tournament.id)).limit(1);
      if (existing.length && value(data, "replace") !== "sim") throw new Error("Confirme que deseja apagar os times atuais.");
      const roster = await tx.select().from(players).where(eq(players.tournamentId, tournament.id));
      if (rosterSignature(roster) !== value(data, "rosterSignature")) throw new Error("A lista de jogadores mudou. Confira os inscritos e tente novamente.");
      const result = drawTeams(roster, count, seed, groupCount);
      await tx.delete(teams).where(eq(teams.tournamentId, tournament.id));
      for (const team of result) {
        const [created] = await tx.insert(teams).values({ tournamentId: tournament.id, name: team.name, color: team.color, group: team.group }).returning({ id: teams.id });
        await tx.insert(teamPlayers).values(team.players.map(p => ({ teamId: created.id, playerId: p.id })));
      }
      await tx.insert(draws).values({ tournamentId: tournament.id, seed, groupCount });
      await tx.update(tournaments).set({ status: "times_sorteados" }).where(eq(tournaments.id, tournament.id));
    });
  } catch (e) { const known = e instanceof Error && ["O sorteio não pode mais ser alterado.", "Confirme que deseja apagar os times atuais.", "A lista de jogadores mudou. Confira os inscritos e tente novamente."].includes(e.message); redirect(message("/admin/sorteio", known ? (e as Error).message : "Não foi possível sortear. Confira os jogadores e tente novamente.")); }
  revalidatePath("/"); revalidatePath("/times"); revalidatePath("/sorteio"); gamePaths(); revalidatePath("/admin/sorteio");
  redirect("/sorteio");
}
export async function updateTeam(data: FormData) {
  await requireAdmin();
  const name = value(data, "name"); const color = value(data, "color");
  if (!name || name.length > 80 || !/^#[0-9a-fA-F]{6}$/.test(color)) redirect(message("/admin/sorteio", "Confira o nome e a cor do time."));
  const tournament = await getTournament();
  if (tournament.status !== "times_sorteados") redirect(message("/admin/sorteio", "Os times só podem ser editados antes do torneio começar."));
  try { await getDb().update(teams).set({ name, color }).where(and(eq(teams.id, value(data, "id")), eq(teams.tournamentId, tournament.id))); }
  catch (e) { redirect(message("/admin/sorteio", duplicate(e) ? "Já existe um time com esse nome. Escolha outro." : "Não foi possível salvar o time. Tente novamente.")); }
  revalidatePath("/times"); revalidatePath("/sorteio"); gamePaths(); revalidatePath("/admin/sorteio"); redirect("/admin/sorteio?ok=Time%20atualizado");
}

// Partidas: todas as mudanças passam pela sessão de admin e por uma transação.
import { asc, desc, inArray } from "drizzle-orm";
import { goals, matches, matchGoalkeepers } from "@/db/schema";

const gameMessage = (id: string, text: string) => message(id ? `/admin/jogos/${id}` : "/admin/jogos", text);
function gameError(error: unknown) { return error instanceof Error && !error.message.startsWith("Failed query:") ? error.message : "Não foi possível salvar. Tente de novo."; }
function scorePaths(id?: string) { revalidatePath("/jogos"); if (id) revalidatePath(`/jogos/${id}`); else revalidatePath("/jogos/[id]", "page"); }
function resultPaths() { revalidatePath("/classificacao"); revalidatePath("/artilharia"); revalidatePath("/premiacao"); }
function gamePaths(id?: string) { scorePaths(id); resultPaths(); }
async function lockedMatch(tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0], id: string) {
  const [match] = await tx.select().from(matches).where(and(eq(matches.id, id), eq(matches.tournamentId, TOURNAMENT_ID))).for("update");
  if (!match) throw new Error("Partida não encontrada. Volte à lista de jogos.");
  return match;
}
async function syncScore(tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0], id: string, homeTeamId: string, awayTeamId: string) {
  const [score] = await tx.select({
    homeScore: sql<number>`coalesce(sum(case when (${goals.teamId} = ${homeTeamId}) <> ${goals.isOwnGoal} then 1 else 0 end), 0)::int`,
    awayScore: sql<number>`coalesce(sum(case when (${goals.teamId} = ${awayTeamId}) <> ${goals.isOwnGoal} then 1 else 0 end), 0)::int`,
  }).from(goals).where(eq(goals.matchId, id));
  const { homeScore, awayScore } = score;
  await tx.update(matches).set({ homeScore, awayScore }).where(eq(matches.id, id));
}

export async function generateGames(data: FormData) {
  await requireAdmin();
  try {
    await getDb().transaction(async tx => {
      const [tournament] = await tx.select().from(tournaments).where(eq(tournaments.id, TOURNAMENT_ID)).for("update");
      if (!tournament || !["times_sorteados", "em_andamento"].includes(tournament.status)) throw new Error("Sorteie os times antes de gerar os jogos.");
      const current = await tx.select({ id: matches.id }).from(matches).where(eq(matches.tournamentId, TOURNAMENT_ID));
      if (current.length && value(data, "replace") !== "sim") throw new Error("Marque a confirmação para apagar os jogos e todos os gols.");
      const teamList = await tx.select({ id: teams.id, name: teams.name, group: teams.group }).from(teams).where(eq(teams.tournamentId, TOURNAMENT_ID)).orderBy(asc(teams.createdAt));
      if (teamList.length < 3 || teamList.some(team => !team.group)) throw new Error("Sorteie pelo menos três times com grupos definidos.");
      await tx.delete(matches).where(eq(matches.tournamentId, TOURNAMENT_ID));
      await tx.insert(matches).values(groupSchedule(teamList).map(m => ({ ...m, tournamentId: TOURNAMENT_ID })));
      await tx.update(tournaments).set({ status: "em_andamento" }).where(eq(tournaments.id, TOURNAMENT_ID));
    });
  } catch (e) { redirect(gameMessage("", gameError(e))); }
  gamePaths(); redirect("/admin/jogos?ok=Tabela%20gerada");
}

export async function generateKnockout() {
  await requireAdmin();
  try { await getDb().transaction(async tx => {
    const [tournament] = await tx.select().from(tournaments).where(eq(tournaments.id, TOURNAMENT_ID)).for("update");
    if (!tournament || tournament.status !== "em_andamento") throw new Error("Gere e encerre os jogos de grupo primeiro.");
    const [teamList, gameList] = await Promise.all([
      tx.select({ id: teams.id, name: teams.name, group: teams.group }).from(teams).where(eq(teams.tournamentId, TOURNAMENT_ID)),
      tx.select().from(matches).where(eq(matches.tournamentId, TOURNAMENT_ID)).orderBy(asc(matches.order)),
    ]);
    const goalList = gameList.length ? await tx.select({ matchId: goals.matchId, teamId: goals.teamId, playerId: goals.playerId, isOwnGoal: goals.isOwnGoal }).from(goals).where(inArray(goals.matchId, gameList.map(game => game.id))) : [];
    const next = nextKnockoutRound(teamList, gameList, goalList);
    const start = Math.max(0, ...gameList.map(game => game.order));
    await tx.insert(matches).values(next.map((game, i) => ({ ...game, tournamentId: TOURNAMENT_ID, order: start + i + 1, round: i + 1 })));
  }); } catch(e) { redirect(gameMessage("", gameError(e))); }
  gamePaths(); redirect("/admin/jogos?ok=Jogos%20decisivos%20gerados");
}

export async function addGame(data: FormData) {
  await requireAdmin();
  const stage = value(data, "stage"); const home = value(data, "homeTeamId"), away = value(data, "awayTeamId");
  if (stage !== "grupo" || !home || !away || home === away) redirect(gameMessage("", "Para jogos decisivos, use Gerar próxima fase. Escolha dois times do mesmo grupo."));
  try { await getDb().transaction(async tx => {
    const [tournament] = await tx.select().from(tournaments).where(eq(tournaments.id, TOURNAMENT_ID)).for("update");
    if (!tournament || tournament.status !== "em_andamento") throw new Error("Gere a tabela de jogos primeiro.");
    const valid = await tx.select({ id: teams.id, group: teams.group }).from(teams).where(and(eq(teams.tournamentId, TOURNAMENT_ID), inArray(teams.id, [home, away])));
    if (valid.length !== 2 || !valid[0].group || valid[0].group !== valid[1].group) throw new Error("Escolha dois times do mesmo grupo.");
    const all = await tx.select({ order: matches.order }).from(matches).where(eq(matches.tournamentId, TOURNAMENT_ID)).orderBy(desc(matches.order)).limit(1);
    await tx.insert(matches).values({ tournamentId: TOURNAMENT_ID, stage: "grupo", group: valid[0].group, homeTeamId: home, awayTeamId: away, order: (all[0]?.order ?? 0) + 1 });
  }); } catch(e) { redirect(gameMessage("", gameError(e))); }
  gamePaths(); redirect("/admin/jogos?ok=Partida%20adicionada");
}

export async function deleteGame(data: FormData) {
  await requireAdmin(); const id = value(data, "id");
  if (value(data, "confirm") !== "sim") redirect(gameMessage("", "Confirme que quer apagar a partida e seus gols."));
  try { await getDb().transaction(async tx => {
    await tx.select().from(tournaments).where(eq(tournaments.id, TOURNAMENT_ID)).for("update");
    await lockedMatch(tx, id);
    await tx.delete(matches).where(eq(matches.id, id));
    const rest = await tx.select({ id: matches.id }).from(matches).where(eq(matches.tournamentId, TOURNAMENT_ID)).orderBy(asc(matches.order));
    for (let i = 0; i < rest.length; i++) await tx.update(matches).set({ order: i + 1 }).where(eq(matches.id, rest[i].id));
  }); } catch(e) { redirect(gameMessage("", gameError(e))); }
  gamePaths(id); redirect("/admin/jogos?ok=Partida%20apagada");
}

export async function moveGame(data: FormData) {
  await requireAdmin(); const id = value(data, "id"), direction = value(data, "direction");
  try { await getDb().transaction(async tx => {
    await tx.select().from(tournaments).where(eq(tournaments.id, TOURNAMENT_ID)).for("update");
    const all = await tx.select({ id: matches.id }).from(matches).where(eq(matches.tournamentId, TOURNAMENT_ID)).orderBy(asc(matches.order));
    const index = all.findIndex(m => m.id === id), target = index + (direction === "up" ? -1 : 1);
    if (index < 0 || target < 0 || target >= all.length) return;
    [all[index], all[target]] = [all[target], all[index]];
    for (let i = 0; i < all.length; i++) await tx.update(matches).set({ order: i + 1 }).where(eq(matches.id, all[i].id));
  }); } catch(e) { redirect(gameMessage("", gameError(e))); }
  scorePaths(); redirect("/admin/jogos");
}

export async function setGameStatus(data: FormData) {
  await requireAdmin(); const id = value(data, "id"), next = value(data, "status");
  try { await getDb().transaction(async tx => {
    const match = await lockedMatch(tx, id);
    if (next === "em_andamento" && match.status !== "agendada") throw new Error("Esta partida já foi iniciada ou encerrada.");
    if (next === "encerrada" && (match.status !== "em_andamento" || value(data, "confirm") !== "sim")) throw new Error("Confirme o encerramento da partida em andamento.");
    if (!["em_andamento", "encerrada"].includes(next)) throw new Error("Situação inválida.");
    const penalties = next === "encerrada" ? penaltyInput(data, match) : { homePenalties: null, awayPenalties: null };
    if (next === "encerrada" && match.stage !== "grupo" && match.homeScore === match.awayScore && penalties.homePenalties === null) throw new Error("Registre a disputa de pênaltis para encerrar este jogo empatado.");
    await tx.update(matches).set({ status: next as "em_andamento" | "encerrada", ...penalties }).where(eq(matches.id, id));
  }); } catch(e) { redirect(gameMessage(id, gameError(e))); }
  if (next === "encerrada") gamePaths(id); else scorePaths(id);
  redirect(`/admin/jogos/${id}?ok=Partida%20atualizada`);
}

function penaltyInput(data: FormData, match: { stage: string; homeScore: number; awayScore: number }) {
  const homeText = value(data, "homePenalties"), awayText = value(data, "awayPenalties");
  if (!homeText && !awayText) return { homePenalties: null, awayPenalties: null };
  if (match.stage === "grupo") throw new Error("Jogo da fase de grupos não tem disputa de pênaltis.");
  if (match.homeScore !== match.awayScore) throw new Error("Só dá para registrar pênaltis quando o jogo termina empatado.");
  const homePenalties = Number(homeText), awayPenalties = Number(awayText);
  if (!homeText || !awayText || !Number.isSafeInteger(homePenalties) || !Number.isSafeInteger(awayPenalties) || homePenalties < 0 || awayPenalties < 0) throw new Error("Digite os gols de pênaltis dos dois times, sem números negativos.");
  if (homePenalties === awayPenalties) throw new Error("A disputa de pênaltis precisa ter um vencedor.");
  return { homePenalties, awayPenalties };
}

export async function correctGamePenalties(data: FormData) {
  await requireAdmin(); const id = value(data, "id");
  try { await getDb().transaction(async tx => {
    const match = await lockedMatch(tx, id);
    if (match.status !== "encerrada") throw new Error("Encerre a partida antes de corrigir os pênaltis.");
    const penalties = penaltyInput(data, match);
    if (match.stage !== "grupo" && match.homeScore === match.awayScore && penalties.homePenalties === null) throw new Error("Registre os pênaltis para definir quem passou.");
    await tx.update(matches).set(penalties).where(eq(matches.id, id));
  }); } catch(e) { redirect(gameMessage(id, gameError(e))); }
  scorePaths(id); revalidatePath("/premiacao"); redirect(`/admin/jogos/${id}?ok=P%C3%AAnaltis%20corrigidos`);
}

export async function addGoal(data: FormData) {
  await requireAdmin(); const id = value(data, "id"), playerId = value(data, "playerId"), teamId = value(data, "teamId");
  const own = value(data, "ownGoal") === "sim", minuteText = value(data, "minute");
  const minute = minuteText ? Number(minuteText) : null;
  if (!/^[a-f0-9-]{36}$/.test(playerId)) redirect(gameMessage(id, "Escolha quem fez o gol."));
  if (minute !== null && (!Number.isInteger(minute) || minute < 0 || minute > 300)) redirect(gameMessage(id, "Confira o minuto do gol ou deixe em branco."));
  try { await getDb().transaction(async tx => {
    const match = await lockedMatch(tx, id);
    if (match.status !== "em_andamento") throw new Error("Inicie a partida antes de lançar gols.");
    if (![match.homeTeamId, match.awayTeamId].includes(teamId)) throw new Error("Escolha um dos times da partida.");
    const scorerTeam = own ? (teamId === match.homeTeamId ? match.awayTeamId : match.homeTeamId) : teamId;
    const [membership] = await tx.select().from(teamPlayers).where(and(eq(teamPlayers.teamId, scorerTeam), eq(teamPlayers.playerId, playerId))).limit(1);
    if (!membership) throw new Error("Escolha um jogador do time correto.");
    await tx.insert(goals).values({ matchId: id, teamId: scorerTeam, playerId, minute, isOwnGoal: own });
    await syncScore(tx, id, match.homeTeamId, match.awayTeamId);
  }); } catch(e) { redirect(gameMessage(id, gameError(e))); }
  scorePaths(id); redirect(`/admin/jogos/${id}?ok=Gol%20lan%C3%A7ado`);
}

export async function removeGoal(data: FormData) {
  await requireAdmin(); const id = value(data, "id"), goalId = value(data, "goalId");
  try { await getDb().transaction(async tx => {
    const match = await lockedMatch(tx, id);
    if (match.status !== "em_andamento") throw new Error("Só dá para corrigir gols enquanto a partida está rolando.");
    const [goal] = await tx.select().from(goals).where(and(eq(goals.id, goalId), eq(goals.matchId, id))).limit(1);
    if (!goal) throw new Error("Gol não encontrado. Atualize a página.");
    await tx.delete(goals).where(eq(goals.id, goalId));
    await syncScore(tx, id, match.homeTeamId, match.awayTeamId);
  }); } catch(e) { redirect(gameMessage(id, gameError(e))); }
  scorePaths(id); redirect(`/admin/jogos/${id}?ok=Gol%20desfeito`);
}

export async function setGameGoalkeeper(data: FormData) {
  await requireAdmin(); const id = value(data, "id"), teamId = value(data, "teamId"), playerId = value(data, "playerId");
  try { await getDb().transaction(async tx => {
    const match = await lockedMatch(tx, id);
    if (![match.homeTeamId, match.awayTeamId].includes(teamId)) throw new Error("Time inválido para esta partida.");
    if (playerId) {
      const [membership] = await tx.select().from(teamPlayers).where(and(eq(teamPlayers.teamId, teamId), eq(teamPlayers.playerId, playerId))).limit(1);
      if (!membership) throw new Error("Escolha um jogador deste time.");
      await tx.insert(matchGoalkeepers).values({ matchId: id, teamId, playerId }).onConflictDoUpdate({ target: [matchGoalkeepers.matchId, matchGoalkeepers.teamId], set: { playerId } });
    } else await tx.delete(matchGoalkeepers).where(and(eq(matchGoalkeepers.matchId, id), eq(matchGoalkeepers.teamId, teamId)));
  }); } catch(e) { redirect(gameMessage(id, gameError(e))); }
  revalidatePath("/artilharia"); revalidatePath("/premiacao"); redirect(`/admin/jogos/${id}?ok=Goleiro%20salvo`);
}
