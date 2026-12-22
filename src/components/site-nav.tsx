"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const publicLinks = [
  { href: "/", label: "Início" },
  { href: "/times", label: "Times" },
  { href: "/jogos", label: "Jogos" },
  { href: "/classificacao", label: "Classificação" },
  { href: "/artilharia", label: "Artilharia" },
  { href: "/premiacao", label: "Premiação" },
];
const adminLinks = [
  { href: "/admin/jogadores", label: "Jogadores" },
  { href: "/admin/sorteio", label: "Sorteio" },
  { href: "/admin/jogos", label: "Gerir jogos" },
];

function NavLink({ href, label, pathname, mobile, close }: { href: string; label: string; pathname: string; mobile?: boolean; close?: () => void }) {
  const current = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  return <Link href={href} aria-current={current ? "page" : undefined} onClick={close} className={`nav-link ${mobile ? "nav-link-mobile" : ""} ${current ? "nav-link-current" : ""}`}>{label}</Link>;
}

export function SiteNav({ admin }: { admin: boolean }) {
  const [hasDraw, setHasDraw] = useState(false);
  useEffect(() => { fetch("/api/draw-status").then(response => response.json()).then(data => setHasDraw(data.hasDraw === true)).catch(() => {}); }, []);
  const pathname = usePathname();
  const links = hasDraw ? [publicLinks[0], { href: "/sorteio", label: "Sorteio" }, ...publicLinks.slice(1)] : publicLinks;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const openMenu = () => { dialogRef.current?.showModal(); setOpen(true); closeRef.current?.focus(); };
  const closeMenu = () => { dialogRef.current?.close(); setOpen(false); };

  return <>
    <nav aria-label="Navegação principal" className="desktop-nav">
      {links.map(link => <NavLink key={link.href} {...link} pathname={pathname} />)}
      {admin && <span className="mx-2 self-center text-line" aria-hidden="true">|</span>}
      {admin && adminLinks.map(link => <NavLink key={link.href} {...link} pathname={pathname} />)}
    </nav>
    <button type="button" aria-expanded={open} aria-controls="site-menu" onClick={openMenu} className="menu-trigger">Menu <span aria-hidden="true">☰</span></button>
    <dialog id="site-menu" ref={dialogRef} onCancel={() => setOpen(false)} onClose={() => setOpen(false)} aria-labelledby="site-menu-title" className="mobile-dialog">
      <div className="wrap pb-10 pt-4">
        <div className="menu-heading"><h2 id="site-menu-title">VILA SÃO JOÃO</h2><button ref={closeRef} type="button" onClick={closeMenu} className="menu-close">Fechar ✕</button></div>
        <nav aria-label="Páginas públicas" className="grid gap-1">{links.map(link => <NavLink key={link.href} {...link} pathname={pathname} mobile close={closeMenu} />)}</nav>
        {admin && <section className="mt-7 border-t border-line pt-5" aria-label="Administração"><h2 className="mb-3 text-lg text-eagle">Administração</h2><nav aria-label="Páginas da administração" className="grid gap-1">{adminLinks.map(link => <NavLink key={link.href} {...link} pathname={pathname} mobile close={closeMenu} />)}</nav></section>}
      </div>
    </dialog>
  </>;
}
