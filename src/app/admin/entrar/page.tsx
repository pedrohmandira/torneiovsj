import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { loginAdmin } from "@/app/actions";
import { Notice, PageTitle, SiteHeader } from "@/components/ui";
export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Organização" title="Entrar na administração">Digite a senha da organização para cuidar do torneio.</PageTitle>{erro && <Notice type="error">{erro}</Notice>}<form className="card form-card" action={loginAdmin}><div className="fields"><label>Senha<Input type="password" name="password" autoComplete="current-password" required /></label></div><Button className="button button-full" type="submit">Entrar</Button></form></main></>;
}
