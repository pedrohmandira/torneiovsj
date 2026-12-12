import Image from "next/image";
import { amount } from "@/lib/format";
import { eq, asc } from "drizzle-orm";
import { getDb } from "@/db";
import { players } from "@/db/schema";
import { getTournament } from "@/lib/tournament";
import { SiteHeader, Notice, ActionLink } from "@/components/ui";

export const dynamic = "force-static";

export default async function Home() {
  let roster: { id: string; name: string; nickname: string | null }[] | null = null;
  let open = false;

  try {
    const tournament = await getTournament();
    open = tournament.status === "inscricoes";
    roster = await getDb()
      .select({ id: players.id, name: players.name, nickname: players.nickname })
      .from(players)
      .where(eq(players.tournamentId, tournament.id))
      .orderBy(asc(players.name));
  } catch {
    /* A página continua útil sem banco configurado. */
  }

  return <>
    <SiteHeader />
    <main className="wrap">
      <section className="flex flex-col items-center border-b border-line pb-10 pt-2 text-center sm:pt-6">
        <div className="w-56 rounded-full border border-line bg-white p-2 sm:w-72 md:w-80">
          <Image
            src="/marca/escudo.png"
            alt="Escudo do Vila São João Futebol Clube"
            width={512}
            height={512}
            priority
            className="h-auto w-full rounded-full"
          />
        </div>
        {/* ai-design-check-ignore-next-line use-shared-looks -- The home has a single brand heading; the project has no shared heading component. */}
        <h1 className="mb-3 mt-5 max-w-3xl font-display text-4xl sm:text-5xl md:text-6xl">
          Vila São João Futebol Clube
        </h1>
        <p className="mb-6 text-sm text-eagle sm:text-base">Domingo, 27 de dezembro, 9h</p>
        {open && <ActionLink className="min-h-16 px-8 font-display text-xl" href="/inscricao">Quero participar</ActionLink>}
        {roster && !open && <Notice>As inscrições foram encerradas. Veja os times sorteados.</Notice>}
      </section>
      <section className="section">
        <div className="section-head">
          <h2>Quem já entrou</h2>
          {roster && <span className="count text-gold">{amount(roster.length, "inscrito", "inscritos")}</span>}
        </div>
        {roster === null
          ? <Notice>A lista está indisponível no momento. Tente novamente mais tarde.</Notice>
          : roster.length === 0
            ? <p>Ninguém se inscreveu ainda. Seja o primeiro a entrar na lista.</p>
            : <ul className="list">{roster.map(p => <li key={p.id}>{p.name}{p.nickname && <small>Também conhecido como {p.nickname}</small>}</li>)}</ul>}
      </section>
    </main>
  </>;
}
