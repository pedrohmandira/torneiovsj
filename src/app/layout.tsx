import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Torneio Vila São João", description: "Inscrições e times do torneio de futebol society da Vila São João." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body>{children}</body></html>; }
