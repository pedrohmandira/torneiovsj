export type DrawPlayer = { id: string; name: string; isGoalkeeper: boolean };
export type DrawTeam = { name: string; color: string; players: DrawPlayer[] };
export function rosterSignature(players: readonly DrawPlayer[]) {
  // Assinatura simples de consistência da prévia; não é um token de segurança.
  return [...players].sort((a, b) => a.id.localeCompare(b.id)).map(p => `${p.id}:${p.name}:${p.isGoalkeeper ? 1 : 0}`).join("|");
}
const identities = [
  ["Time Azul", "#1B5FC9"], ["Time Vermelho", "#E0241F"], ["Time Amarelo", "#F5C518"],
  ["Time Branco", "#FFFFFF"], ["Time Cinza", "#8C9196"], ["Time Preto", "#0D0D0D"],
  ["Time Azul 2", "#1B5FC9"], ["Time Vermelho 2", "#E0241F"],
] as const;

function randomFromSeed(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let state = (h ^ (h >>> 16)) >>> 0;
  return () => { state = (state + 0x6d2b79f5) >>> 0; let t = state; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
export function drawTeams(players: readonly DrawPlayer[], teamCount: number, seed: string): DrawTeam[] {
  if (!Number.isInteger(teamCount) || teamCount < 2 || teamCount > identities.length || players.length < teamCount) throw new Error("Escolha de 2 a 8 times, com pelo menos uma pessoa por time.");
  if (new Set(players.map(p => p.id)).size !== players.length) throw new Error("Há jogadores repetidos na lista.");
  const random = randomFromSeed(seed);
  const teams: DrawTeam[] = identities.slice(0, teamCount).map(([name, color]) => ({ name, color, players: [] }));
  const ordered = [...players].sort((a, b) => a.id.localeCompare(b.id));
  const goalkeepers = shuffle(ordered.filter(p => p.isGoalkeeper), random);
  const field = shuffle(ordered.filter(p => !p.isGoalkeeper), random);
  const teamOrder = shuffle(teams.map((_, i) => i), random);
  goalkeepers.forEach((player, i) => teams[teamOrder[i % teamCount]].players.push(player));
  // Cada próximo jogador vai para um dos menores times; a ordem sorteada desfaz empates.
  for (const player of field) {
    const minimum = Math.min(...teams.map(t => t.players.length));
    const options = teamOrder.filter(i => teams[i].players.length === minimum);
    teams[options[Math.floor(random() * options.length)]].players.push(player);
  }
  return teams;
}
