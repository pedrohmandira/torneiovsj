"use client";
import { useState } from "react";
import { addGoal } from "@/app/actions";
import { Button, Input } from "@/components/ui";

type Scorer = { id: string; name: string; nickname: string | null };
export function GoalEntry({ id, home, away, homePlayers, awayPlayers }: { id: string; home: { id: string; name: string; color: string }; away: { id: string; name: string; color: string }; homePlayers: Scorer[]; awayPlayers: Scorer[] }) {
  const [selected, setSelected] = useState<"home" | "away" | null>(null);
  const [own, setOwn] = useState(false);
  const scoring = selected === "home" ? home : away;
  const roster = (selected === "home") !== own ? homePlayers : awayPlayers;
  return <div><div className="goal-buttons"><Button className="button button-full goal-button" type="button" onClick={() => { setSelected("home"); setOwn(false); }} aria-label={`Gol para o ${home.name}`}><span className="size-4 rounded-full border border-ink" style={{ backgroundColor: home.color }} />+1 gol<span className="text-base">{home.name}</span></Button><Button className="button button-full goal-button" type="button" onClick={() => { setSelected("away"); setOwn(false); }} aria-label={`Gol para o ${away.name}`}><span className="size-4 rounded-full border border-ink" style={{ backgroundColor: away.color }} />+1 gol<span className="text-base">{away.name}</span></Button></div>{selected && <div className="card goal-picker"><div className="button-row"><h3>Quem fez o gol para {scoring.name}?</h3><Button type="button" className="button button-secondary" onClick={() => setSelected(null)}>Cancelar</Button></div><form action={addGoal}><Input type="hidden" name="id" value={id} /><Input type="hidden" name="teamId" value={scoring.id} /><Input type="hidden" name="playerId" defaultValue="" /><div className="goal-options"><label><Input type="checkbox" name="ownGoal" value="sim" checked={own} onChange={e => setOwn(e.target.checked)} /> Gol contra</label><label>Minuto, se souber <Input type="number" name="minute" min="0" max="300" inputMode="numeric" placeholder="Opcional" /></label></div><div className="scorer-grid">{roster.map(player => <Button className="button button-secondary scorer-button" pendingLabel="Lançando gol…" type="submit" onClick={event => { const field = event.currentTarget.form?.elements.namedItem("playerId"); if (field instanceof HTMLInputElement) field.value = player.id; }} key={player.id}>{player.nickname || player.name}</Button>)}</div>{roster.length === 0 && <p>Nenhum jogador neste time. Confira o sorteio.</p>}</form></div>}</div>;
}
