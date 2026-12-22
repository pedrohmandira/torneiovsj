import { getLiveDraw } from "@/lib/live-draw";
import { Notice, SiteHeader } from "@/components/ui";
import { LiveDrawPlayer } from "./player";
export const dynamic = "force-dynamic";
export default async function SorteioPage() {
  let draw;
  try { draw = await getLiveDraw(); } catch { return <><SiteHeader /><main className="wrap"><Notice type="error">Não foi possível carregar o sorteio. Tente novamente mais tarde.</Notice></main></>; }
  return <><SiteHeader /><main className="wrap !max-w-7xl">{draw ? <LiveDrawPlayer draw={draw} /> : <><h1>Sorteio ao vivo</h1><Notice>Nenhum sorteio ainda. A transmissão aparecerá aqui assim que os times forem sorteados.</Notice></>}</main></>;
}
