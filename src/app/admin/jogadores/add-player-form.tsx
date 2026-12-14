"use client";

import { useEffect, useRef } from "react";
import { addPlayer } from "@/app/actions";
import { Button, PlayerFields } from "@/components/ui";

export function AddPlayerForm({ added }: { added?: string }) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (added) form.current?.querySelector<HTMLInputElement>('[name="name"]')?.focus();
  }, [added]);
  return <form ref={form} className="card form-card" action={addPlayer}>
    <p className="help">Cadastre apenas moradores da Vila São João ou participantes do rachão de segunda.</p>
    <PlayerFields />
    <Button className="button button-full" type="submit">Adicionar à lista</Button>
  </form>;
}
