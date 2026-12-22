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
  return <Link href={href} aria-current={current ? "page" : undefined} onClick={close} className={`flex min-h-12 items-center rounded-lg px-4 font-semibold no-underline transition-colors ${mobile ? "text-lg" : "text-sm"} ${current ? "bg-gold text-ink" : "text-white hover:bg-raised"}`}>{label}</Link>;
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
    <nav aria-label="Navegação principal" className="hidden min-w-0 flex-wrap justify-end gap-1 lg:flex">
      {links.map(link => <NavLink key={link.href} {...link} pathname={pathname} />)}
      {admin && <span className="mx-2 self-center text-line" aria-hidden="true">|</span>}
      {admin && adminLinks.map(link => <NavLink key={link.href} {...link} pathname={pathname} />)}
    </nav>
    <button type="button" aria-expanded={open} aria-controls="site-menu" onClick={openMenu} className="inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-lg border border-line bg-raised px-3 font-semibold text-white lg:hidden">Menu</button>
    <dialog id="site-menu" ref={dialogRef} onCancel={() => setOpen(false)} onClose={() => setOpen(false)} aria-labelledby="site-menu-title" className="fixed inset-0 m-0 h-dvh max-h-dvh w-full max-w-none overflow-y-auto border-0 bg-ink p-0 text-white backdrop:bg-ink/90 lg:hidden">
      <div className="wrap pb-10 pt-4">
        <div className="mb-5 flex min-h-14 items-center justify-between gap-4 border-b border-line pb-4"><h2 id="site-menu-title" className="mb-0 text-2xl">Navegação</h2><button ref={closeRef} type="button" onClick={closeMenu} className="min-h-12 rounded-lg border border-line bg-raised px-4 font-semibold text-white">Fechar menu</button></div>
        <nav aria-label="Páginas públicas" className="grid gap-1">{links.map(link => <NavLink key={link.href} {...link} pathname={pathname} mobile close={closeMenu} />)}</nav>
        {admin && <section className="mt-7 border-t border-line pt-5" aria-label="Administração"><h2 className="mb-3 text-lg text-eagle">Administração</h2><nav aria-label="Páginas da administração" className="grid gap-1">{adminLinks.map(link => <NavLink key={link.href} {...link} pathname={pathname} mobile close={closeMenu} />)}</nav></section>}
      </div>
    </dialog>
  </>;
}
