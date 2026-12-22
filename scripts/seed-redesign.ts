// Fixture de capturas: aceita somente banco local descartável criado para o redesign.
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { drawTeamsWithTrace } from "../src/lib/draw";
const url = process.env.DATABASE_URL;
if (!url || !/^postgresql?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/torneio_vsj_redesign_[a-z0-9]+$/.test(url)) throw new Error("Use um banco local torneio_vsj_redesign_*");
const db = postgres(url);
const tournament = "00000000-0000-4000-8000-000000000001";
const first = ["Lucas", "Rafael", "Bruno", "Caio", "Diego", "André", "Matheus", "Felipe", "Thiago", "Vinícius", "João", "Pedro", "Gabriel", "Henrique", "Gustavo", "Marcos", "Eduardo", "Renato", "Daniel", "Igor", "Samuel", "Leandro", "César", "Rodrigo", "Paulo", "Davi", "Nicolas", "Arthur", "Vitor", "Fábio", "Alex", "Wesley", "Murilo", "Adriano", "Elias", "Jorge", "Murilo", "Hugo", "Alan", "Léo"];
const last = ["Silva", "Santos", "Oliveira", "Costa", "Pereira", "Almeida", "Souza", "Ferreira", "Lima", "Rocha"];
const roster = first.map((name,i) => ({ id:randomUUID(), name:`${name} ${last[Math.floor(i/4)]}`, isGoalkeeper:i<8 }));
const trace = drawTeamsWithTrace(roster,8,"redesign-vila-sao-joao-2026",2);
const names = ["Estrela Azul", "Vila Nova", "Raça FC", "Bola de Ouro", "União da Praça", "Falcões", "Canarinho", "Atlético da Rua"];
const colors = ["#1B5FC9", "#E0241F", "#2B794B", "#C28B12", "#6B4C9A", "#384C59", "#E88032", "#7C3030"];
async function main() { try {
  await db`TRUNCATE players, teams, draws CASCADE`;
  for (const p of roster) await db`INSERT INTO players (id,tournament_id,name,eligibility,is_goalkeeper) VALUES (${p.id},${tournament},${p.name},'morador',${p.isGoalkeeper})`;
  const ids = trace.teams.map(() => randomUUID());
  for (let i=0;i<8;i++) {
    const t=trace.teams[i];
    await db`INSERT INTO teams (id,tournament_id,name,color,group_name) VALUES (${ids[i]},${tournament},${names[i]},${colors[i]},${t.group})`;
    for (const p of t.players) await db`INSERT INTO team_players (team_id,player_id) VALUES (${ids[i]},${p.id})`;
  }
  await db`INSERT INTO draws (tournament_id,seed,group_count) VALUES (${tournament},'redesign-vila-sao-joao-2026',2)`;
  const groups = ["A","B"].map(g => ids.map((_,i) => i).filter(i=>trace.teams[i].group===g));
  let order=1; const matchIds:string[]=[];
  for (const [gi,group] of groups.entries()) for (let a=0;a<group.length;a++) for (let b=a+1;b<group.length;b++) {
    const home=group[a], away=group[b], done=a<2;
    const hs=done ? (a+b)%3+1 : 0, as=done ? (a+b)%2 : 0;
    const id=randomUUID(); matchIds.push(id);
    await db`INSERT INTO matches (id,tournament_id,stage,group_name,round,home_team_id,away_team_id,status,home_score,away_score,"order") VALUES (${id},${tournament},'grupo',${gi===0?'A':'B'},${a+1},${ids[home]},${ids[away]},${done?'encerrada':'agendada'},${hs},${as},${order++})`;
    if(done) {
      for(let g=0;g<hs;g++) await db`INSERT INTO goals (match_id,player_id,team_id,minute) VALUES (${id},${trace.teams[home].players[(g+1)%5].id},${ids[home]},${8+g*13})`;
      for(let g=0;g<as;g++) await db`INSERT INTO goals (match_id,player_id,team_id,minute) VALUES (${id},${trace.teams[away].players[(g+1)%5].id},${ids[away]},${18+g*13})`;
      await db`INSERT INTO match_goalkeepers (match_id,team_id,player_id) VALUES (${id},${ids[home]},${trace.teams[home].players.find(p=>p.isGoalkeeper)?.id ?? trace.teams[home].players[0].id}),(${id},${ids[away]},${trace.teams[away].players.find(p=>p.isGoalkeeper)?.id ?? trace.teams[away].players[0].id})`;
    }
  }
  await db`INSERT INTO matches (tournament_id,stage,home_team_id,away_team_id,status,"order") VALUES (${tournament},'semifinal',${ids[groups[0][0]]},${ids[groups[1][1]]},'agendada',${order++}),(${tournament},'semifinal',${ids[groups[1][0]]},${ids[groups[0][1]]},'agendada',${order++})`;
  await db`UPDATE tournaments SET status='em_andamento' WHERE id=${tournament}`;
  console.log(JSON.stringify({ gameId:matchIds[0], teams:8,groups:2,players:roster.length,matches:order-1 }));
} finally { await db.end(); } }
main().catch(error => { console.error(error); process.exitCode = 1; });
