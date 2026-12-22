import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/ui";

export const dynamic = "force-static";

export default function Home() {
  return <>
    <SiteHeader />
    <main className="home-main"><section className="home-hero"><div className="wrap home-hero-inner"><div className="home-crest"><Image src="/marca/escudo.png" alt="Escudo do Vila São João Futebol Clube" width={500} height={500} priority /></div><div className="home-copy"><p className="home-date">DOMINGO · 27 DE DEZEMBRO DE 2026</p><h1>VILA<br />SÃO JOÃO</h1><p className="home-subtitle">TORNEIO DE FUTEBOL SOCIETY</p><div className="home-rule" /><p className="home-place">Na Vila São João. Futebol, torcida e encontro da comunidade.</p></div></div></section><section className="wrap home-links" aria-label="Acompanhe o torneio"><h2>Acompanhe o torneio</h2><div className="home-link-grid"><Link href="/sorteio"><span>01</span>Sorteio <b aria-hidden="true">↗</b></Link><Link href="/times"><span>02</span>Times <b aria-hidden="true">↗</b></Link><Link href="/jogos"><span>03</span>Jogos <b aria-hidden="true">↗</b></Link><Link href="/classificacao"><span>04</span>Classificação <b aria-hidden="true">↗</b></Link></div></section></main>
  </>;
}
