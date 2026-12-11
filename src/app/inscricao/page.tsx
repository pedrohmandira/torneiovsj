import { Button } from "@/components/ui";
import { getTournament } from "@/lib/tournament";
import { registerPlayer } from "@/app/actions";
import { PageTitle, PlayerFields, SiteHeader, Notice } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Registration({ searchParams }: { searchParams: Promise<{ erro?: string; sucesso?: string }> }) {
  const { erro, sucesso } = await searchParams;
  let open = false; let available = true;
  try { open = (await getTournament()).status === "inscricoes"; } catch { available = false; }
  return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Inscrição" title="Entre na lista">Só leva um minuto. Depois que as inscrições fecharem, os times serão sorteados.</PageTitle>{erro && <Notice type="error">{erro}</Notice>}{sucesso ? <Notice type="success">Beleza, {sucesso}, você está na lista. Nos vemos no torneio.</Notice> : !available ? <Notice type="error">As inscrições estão indisponíveis agora. Tente novamente mais tarde.</Notice> : !open ? <Notice>As inscrições já foram encerradas. Você pode ver os times na página de times.</Notice> : <form action={registerPlayer} className="card form-card"><PlayerFields /><Button className="button button-full" type="submit">Confirmar inscrição</Button><p className="help">Ao se inscrever, você confirma que mora na Vila São João ou participa do rachão de segunda.</p></form>}</main></>;
}
