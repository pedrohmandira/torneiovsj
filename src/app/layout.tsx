import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";
const body = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body-face", display: "swap" });
export const metadata: Metadata = { title: "Torneio Vila São João", description: "Jogadores e times do torneio de futebol society da Vila São João.", manifest: "/manifest.webmanifest" };
export const viewport: Viewport = { themeColor: "#F5F6F8" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body className={`${body.variable}`}>{children}<footer className="site-footer"><div className="wrap footer-inner"><Link href="/" aria-label="Início"><Image src="/marca/escudo.png" width={48} height={48} alt="" /></Link><p>Vila São João <small>Torneio de Futebol Society · 27/12/2026</small></p></div></footer></body></html>; }
