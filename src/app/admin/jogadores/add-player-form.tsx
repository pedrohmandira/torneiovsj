"use client";

import { useEffect, useRef } from "react";
import { addPlayer } from "@/app/actions";
import { Button, Input } from "@/components/ui";

export function AddPlayerForm({ added }: { added?: string }) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (added) form.current?.querySelector<HTMLInputElement>('[name="name"]')?.focus();
  }, [added]);
  return <form ref={form} className="card form-card add-player-form" action={addPlayer}>
    <p className="help">Cadastre apenas moradores da Vila São João ou participantes do rachão de segunda.</p>
    <div className="add-player-row"><label className="add-player-name">Nome<Input name="name" type="text" autoComplete="name" required minLength={2} maxLength={120} placeholder="Nome e sobrenome" /></label><label className="check-row"><Input type="checkbox" name="isGoalkeeper" value="sim" /> É goleiro</label><Button className="button" type="submit">Adicionar à lista</Button></div>
  </form>;
}
