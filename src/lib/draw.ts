export type DrawPlayer = { id: string; name: string; isGoalkeeper: boolean };
export type DrawTeam = { name: string; color: string; group: string; players: DrawPlayer[] };
export function rosterSignature(players: readonly DrawPlayer[]) {
  // Assinatura de consistência da lista exibida no formulário.
  return [...players].sort((a, b) => a.id.localeCompare(b.id)).map(p => `${p.id}:${p.name}:${p.isGoalkeeper ? 1 : 0}`).join("|");
}
const identities = [
  ["Time Azul", "#1B5FC9"], ["Time Vermelho", "#E0241F"], ["Time Amarelo", "#F5C518"],
  ["Time Branco", "#FFFFFF"], ["Time Cinza", "#8C9196"], ["Time Preto", "#0D0D0D"],
  ["Time Azul 2", "#1B5FC9"], ["Time Vermelho 2", "#E0241F"],
  ["Time Amarelo 2", "#F5C518"], ["Time Branco 2", "#FFFFFF"],
  ["Time Cinza 2", "#8C9196"], ["Time Preto 2", "#0D0D0D"],
] as const;

export function groupOptions(teamCount: number) {
  if (!Number.isInteger(teamCount) || teamCount < 3 || teamCount > 12) return [];
  return [1, 2, 4].filter(count => Math.floor(teamCount / count) >= 3).map(count => {
    const sizes = Array.from({ length: count }, (_, i) => Math.floor(teamCount / count) + (i < teamCount % count ? 1 : 0));
    const sizesText = [...new Set(sizes)].map(size => `${sizes.filter(n => n === size).length} grupo${sizes.filter(n => n === size).length > 1 ? "s" : ""} de ${size}`).join(" e ");
    const games = [...new Set(sizes.map(size => size - 1))];
    return { count, sizes, label: `${sizesText} — cada time joga ${games.length === 1 ? games[0] : `${Math.min(...games)} ou ${Math.max(...games)}`} na fase de grupos` };
  });
}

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
export type DrawAssignment = { player: DrawPlayer; teamIndex: number };
export type DrawTrace = { teams: DrawTeam[]; assignments: DrawAssignment[]; groupOrder: number[] };
export function drawTeamsWithTrace(players: readonly DrawPlayer[], teamCount: number, seed: string, groupCount = 1): DrawTrace {
  if (!Number.isInteger(teamCount) || teamCount < 3 || teamCount > identities.length || players.length < teamCount) throw new Error("Escolha de 3 a 12 times, com pelo menos uma pessoa por time.");
  if (!groupOptions(teamCount).some(option => option.count === groupCount)) throw new Error("Essa divisão deixa um grupo com menos de 3 times ou impede um mata-mata sem folgas.");
  if (new Set(players.map(p => p.id)).size !== players.length) throw new Error("Há jogadores repetidos na lista.");
  const random = randomFromSeed(seed);
  const teams: DrawTeam[] = identities.slice(0, teamCount).map(([name, color]) => ({ name, color, group: "A", players: [] }));
  const ordered = [...players].sort((a, b) => a.id.localeCompare(b.id));
  const goalkeepers = shuffle(ordered.filter(p => p.isGoalkeeper), random);
  const field = shuffle(ordered.filter(p => !p.isGoalkeeper), random);
  const teamOrder = shuffle(teams.map((_, i) => i), random);
  const assignments: DrawAssignment[] = [];
  goalkeepers.forEach((player, i) => { const teamIndex = teamOrder[i % teamCount]; teams[teamIndex].players.push(player); assignments.push({ player, teamIndex }); });
  // Cada próximo jogador vai para um dos menores times; a ordem sorteada desfaz empates.
  for (const player of field) {
    const minimum = Math.min(...teams.map(t => t.players.length));
    const options = teamOrder.filter(i => teams[i].players.length === minimum);
    const teamIndex = options[Math.floor(random() * options.length)];
    teams[teamIndex].players.push(player); assignments.push({ player, teamIndex });
  }
  const groupOrder = shuffle(teams.map((_, i) => i), random);
  groupOrder.forEach((teamIndex, i) => { teams[teamIndex].group = String.fromCharCode(65 + (i % groupCount)); });
  return { teams, assignments, groupOrder };
}
export function drawTeams(players: readonly DrawPlayer[], teamCount: number, seed: string, groupCount = 1): DrawTeam[] {
  return drawTeamsWithTrace(players, teamCount, seed, groupCount).teams;
}
