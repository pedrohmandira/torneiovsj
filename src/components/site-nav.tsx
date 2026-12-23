"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const publicLinks = [{ href: "/sorteio", label: "Sorteio" }, { href: "/times", label: "Times" }, { href: "/jogos", label: "Jogos" }, { href: "/classificacao", label: "Classificação" }, { href: "/artilharia", label: "Artilharia" }, { href: "/premiacao", label: "Premiação" }];
const adminLinks = [{ href: "/admin/jogadores", label: "Jogadores" }, { href: "/admin/sorteio", label: "Sorteio" }, { href: "/admin/jogos", label: "Jogos" }];
export function SiteNav({ admin }: { admin: boolean }) {
  const pathname = usePathname();
  return <nav aria-label={admin ? "Navegação da administração" : "Navegação principal"} className="site-tabs">{(admin ? adminLinks : publicLinks).map(link => <Link key={link.href} href={link.href} aria-current={pathname === link.href || pathname.startsWith(link.href + "/") ? "page" : undefined} className="nav-link">{link.label}</Link>)}</nav>;
}
