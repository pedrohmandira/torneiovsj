import assert from "node:assert/strict";
import test from "node:test";
import { calculateStandings, scoreFromGoals, type Match } from "./standings";

const teams = ["A", "B", "C", "D"].map(id => ({ id, name: id }));
const match = (id: string, homeTeamId: string, awayTeamId: string, homeScore: number, awayScore: number, status = "encerrada"): Match => ({ id, homeTeamId, awayTeamId, homeScore, awayScore, status });
test("pontuação, jogos, vitórias, empates, derrotas e gols", () => {
  const rows = calculateStandings(teams, [match("1", "A", "B", 2, 1), match("2", "A", "C", 0, 0), match("3", "A", "D", 0, 1)]);
  assert.deepEqual(rows.find(row => row.id === "A"), { id:"A", name:"A", points:4, played:3, wins:1, draws:1, losses:1, goalsFor:2, goalsAgainst:2, goalDifference:0 });
});
test("desempata por pontos", () => assert.equal(calculateStandings(teams.slice(0,2), [match("1","A","B",1,0)])[0].id,"A"));
test("desempata por saldo", () => {
  const rows = calculateStandings(teams, [match("1","A","C",3,0),match("2","B","D",1,0)]);
  assert.ok(rows.findIndex(row => row.id === "A") < rows.findIndex(row => row.id === "B"));
});
test("desempata por gols pró", () => {
  const rows = calculateStandings(teams, [match("1","A","C",2,1),match("2","B","D",1,0)]);
  assert.ok(rows.findIndex(row => row.id === "A") < rows.findIndex(row => row.id === "B"));
});
test("desempata por confronto direto e depois alfabeto", () => {
  const rows = calculateStandings(teams.slice(0,2), [match("1","B","A",1,0),match("2","A","B",2,1),match("3","B","A",1,0),match("4","A","B",2,1)]);
  assert.equal(rows[0].id,"A"); // todos os critérios iguais: ordem alfabética
  const direct = calculateStandings(teams.slice(0,3), [match("1","A","B",1,0),match("2","A","C",1,2),match("3","B","C",2,1)]);
  assert.ok(direct.findIndex(row => row.id === "A") < direct.findIndex(row => row.id === "B"));
});
test("ignora jogo não encerrado", () => {
  const rows = calculateStandings(teams.slice(0,2), [match("1","A","B",5,0,"em_andamento")]);
  assert.equal(rows[0].played,0); assert.equal(rows[1].points,0);
});
test("gol contra vai para o adversário", () => {
  assert.deepEqual(scoreFromGoals(match("1","A","B",0,1), [{ matchId:"1", teamId:"A", playerId:"p", isOwnGoal:true }]), { home:0, away:1 });
  const rows = calculateStandings(teams.slice(0,2), [match("1","A","B",1,0)], [{ matchId:"1", teamId:"A", playerId:"p", isOwnGoal:true }]);
  assert.equal(rows[0].id,"B"); assert.equal(rows[0].goalsFor,1);
});
test("pênaltis e mata-mata não alteram pontos nem saldo da classificação", () => {
  const group = { ...match("g", "A", "B", 2, 2), stage: "grupo" };
  const final = { ...match("f", "A", "B", 2, 2), stage: "final", homePenalties: 4, awayPenalties: 3 };
  const rows = calculateStandings(teams.slice(0, 2), [group, final]);
  assert.deepEqual(rows.map(row => [row.points, row.played, row.goalsFor, row.goalDifference]), [[1, 1, 2, 0], [1, 1, 2, 0]]);
});
