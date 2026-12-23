"use client";
import { useState } from "react";
import { removePlayer, updatePlayer } from "@/app/actions";
import { Button, Input, PlayerFields } from "@/components/ui";

type PlayerRow = { id: string; name: string; isGoalkeeper: boolean };
export function PlayerList({ roster, editable }: { roster: PlayerRow[]; editable: boolean }) {
  const [editing, setEditing] = useState<string | null>(null);
  return <div className="player-list">{roster.map(player => <div className="admin-player" key={player.id}>
    <div className="player-row"><span className="player-row-name">{player.name}</span>{player.isGoalkeeper && <span className="keeper-tag">Goleiro</span>}{editable && <button className="player-edit" type="button" aria-label={`Editar ${player.name}`} aria-expanded={editing === player.id} onClick={() => setEditing(editing === player.id ? null : player.id)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20Z" /></svg></button>}</div>
    {editing === player.id && editable && <div className="player-edit-panel"><form action={updatePlayer}><Input type="hidden" name="id" value={player.id} /><PlayerFields player={player} /><div className="player-edit-actions"><Button className="button" type="submit">Salvar alterações</Button><button className="button button-secondary" type="button" onClick={() => setEditing(null)}>Cancelar</button></div></form><form action={removePlayer}><Input type="hidden" name="id" value={player.id} /><Button className="button button-danger" type="submit">Remover da lista</Button></form></div>}
  </div>)}</div>;
}
