"use client";
import { useState } from "react";
import { startLiveDraw } from "@/app/actions";
import { groupOptions } from "@/lib/draw";
import { Button, Input, Select } from "@/components/ui";

export function DrawSetup({ rosterCount, signature, initialCount, hasCurrent, officialAllowed }: { rosterCount: number; signature: string; initialCount: number; hasCurrent: boolean; officialAllowed: boolean }) {
  const [count, setCount] = useState(initialCount);
  const [test, setTest] = useState(false);
  const options = groupOptions(count);
  const available = Math.min(12, rosterCount);
  return <form action={startLiveDraw} className="card draw-setup-panel">
    <Input type="hidden" name="rosterSignature" value={signature} />
    <div className="draw-setup-fields">
      <label>Quantos times<Select name="count" value={count} onChange={event => setCount(Number(event.target.value))} required>{Array.from({ length: Math.max(0, available - 2) }, (_, i) => i + 3).map(value => <option key={value} value={value}>{value} times</option>)}</Select></label>
      <label>Grupos<Select key={count} name="groupCount" defaultValue={options.at(-1)?.count ?? 1} required>{options.map(option => <option key={option.count} value={option.count}>{option.count} {option.count === 1 ? "grupo" : "grupos"} · {option.sizes.join(" + ")} times</option>)}</Select></label>
    </div>
    <label className="check-row"><Input type="checkbox" name="testDraw" value="sim" checked={test} onChange={event => setTest(event.target.checked)} /> Sorteio de teste (não salva nada)</label>
    {hasCurrent && officialAllowed && !test && <label className="check-row replace-row"><Input type="checkbox" name="replace" value="sim" required /> Confirmo substituir os times atuais no sorteio oficial</label>}
    {!officialAllowed && !test && <p className="help">O torneio já começou. Marque o sorteio de teste para simular sem alterar o oficial.</p>}
    <div className="draw-submit"><Button className="button" type="submit" disabled={available < 3 || (!officialAllowed && !test)}>{test ? "Iniciar sorteio de teste" : "Iniciar sorteio ao vivo"}</Button><noscript><button className="button button-secondary" type="submit" formAction="/admin/sorteio/selecionar">Atualizar grupos</button></noscript></div>
  </form>;
}
