import Image from "next/image";
import { amount } from "@/lib/format";
import { eq, asc } from "drizzle-orm";
import { getDb } from "@/db";
import { players } from "@/db/schema";
import { getTournament } from "@/lib/tournament";
import { SiteHeader, Notice, ActionLink } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Home() {
  let roster: { id: string; name: string; nickname: string | null }[] | null = null;
  let open = false;
  try { const tournament = await getTournament(); open = tournament.status === "inscricoes"; roster = await getDb().select({ id: players.id, name: players.name, nickname: players.nickname }).from(players).where(eq(players.tournamentId, tournament.id)).orderBy(asc(players.name)); } catch { /* A página continua útil sem banco configurado. */ }
  return <><SiteHeader /><main className="wrap"><section className="hero grid items-center gap-8 border-b border-line md:grid-cols-[1fr_16rem]"><div><p className="eyebrow">Domingo, 27 de dezembro de 2026 · 9h</p><h1 className="mb-5 max-w-2xl">Torneio de society da Vila São João</h1><p className="lead">Dia 27 de dezembro, a partir das 9h. Podem participar os moradores da Vila São João e quem joga o rachão de segunda.</p><div className="hero-meta"><div className="meta-item"><strong>27 de dezembro</strong><span>Domingo, a partir das 9h</span></div><div className="meta-item"><strong>Times sorteados</strong><span>Depois que a lista fechar, para não haver panela</span></div></div><div className="button-row">{open && <ActionLink className="min-h-16 px-8 font-display text-xl" href="/inscricao">Quero participar</ActionLink>}<ActionLink variant="secondary" href="/times">Ver os times</ActionLink></div>{roster && !open && <Notice>As inscrições foram encerradas. Veja os times sorteados.</Notice>}</div><div className="mx-auto w-full max-w-64 rounded-full border border-line bg-white p-2"><Image src="/marca/escudo.png" alt="Escudo do Vila São João Futebol Clube" width={512} height={512} priority className="h-auto w-full rounded-full" /></div></section><section className="section"><h2>O que vale troféu</h2><p className="text-eagle">Campeão, vice-campeão, artilheiro do torneio e melhor goleiro.</p></section><section className="section"><div className="section-head"><h2>Quem já entrou</h2>{roster && <span className="count text-gold">{amount(roster.length, "inscrito", "inscritos")}</span>}</div>{roster === null ? <Notice>A lista está indisponível no momento. Tente novamente mais tarde.</Notice> : roster.length === 0 ? <p>Ninguém se inscreveu ainda. Seja o primeiro a entrar na lista.</p> : <ul className="list">{roster.map(p => <li key={p.id}>{p.name}{p.nickname && <small>Também conhecido como {p.nickname}</small>}</li>)}</ul>}</section></main></>;
}
