import assert from "node:assert/strict";
import test from "node:test";
import { calculateGoalkeepers, calculateScorers, goalkeeperLeaders } from "./stats";
import type { Match } from "./standings";

const teams = [{id:"A",name:"Azul"},{id:"B",name:"Branco"}];
const players = [{id:"p",name:"Pedro"},{id:"q",name:"João"},{id:"g",name:"Goleiro"},{id:"h",name:"Outro goleiro"}];
const memberships = players.map((player,i) => ({playerId:player.id,teamId:i % 2 ? "B":"A"}));
const matches: Match[] = [1,2].map(i => ({id:String(i),homeTeamId:"A",awayTeamId:"B",homeScore:i,awayScore:0,status:"encerrada"}));
test("gol contra não entra na artilharia e empate mostra todos", () => {
  const goals = [{matchId:"1",teamId:"A",playerId:"p",isOwnGoal:false},{matchId:"2",teamId:"B",playerId:"q",isOwnGoal:false},{matchId:"2",teamId:"A",playerId:"p",isOwnGoal:true}];
  const rows = calculateScorers(players,teams,memberships,goals,matches);
  assert.equal(rows.length,2); assert.equal(rows[0].goals,1); assert.equal(rows[1].goals,1);
  assert.equal(rows.find(row => row.id === "p")?.teamName,"Azul");
});
test("goleiro: média, jogos sem gol, mínimo e falta de registro", () => {
  const entries = matches.flatMap(match => [{matchId:match.id,teamId:"A",playerId:"g"},{matchId:match.id,teamId:"B",playerId:"h"}]);
  const result = calculateGoalkeepers(players,teams,matches,entries);
  assert.equal(result.complete,true); assert.equal(result.ranked.length,2);
  assert.deepEqual(result.ranked.map(row => [row.id,row.average,row.cleanSheets,row.played]), [["g",0,2,2],["h",1.5,0,2]]);
  assert.equal(calculateGoalkeepers(players,teams,matches,entries,3).ranked.length,0);
  assert.equal(calculateGoalkeepers(players,teams,matches,entries.slice(1)).complete,false);
});
test("empate completo de goleiros preserva todos os líderes", () => {
  const entries = matches.flatMap(match => [{matchId:match.id,teamId:"A",playerId:"g"},{matchId:match.id,teamId:"B",playerId:"h"}]);
  const tied = matches.map(match => ({...match,homeScore:0,awayScore:0}));
  assert.equal(goalkeeperLeaders(calculateGoalkeepers(players,teams,tied,entries).ranked).length,2);
});
test("pênaltis não viram gols de artilheiro nem gols sofridos do goleiro", () => {
  const final: Match = { id: "f", homeTeamId: "A", awayTeamId: "B", homeScore: 2, awayScore: 2, homePenalties: 4, awayPenalties: 3, stage: "final", status: "encerrada" };
  const goals = [{ matchId: "f", teamId: "A", playerId: "p", isOwnGoal: false }];
  assert.equal(calculateScorers(players, teams, memberships, goals, [final])[0].goals, 1);
  const entries = [{ matchId: "f", teamId: "A", playerId: "g" }, { matchId: "f", teamId: "B", playerId: "h" }];
  assert.deepEqual(calculateGoalkeepers(players, teams, [final], entries, 1).ranked.map(row => [row.id, row.conceded]), [["g", 2], ["h", 2]]);
});
