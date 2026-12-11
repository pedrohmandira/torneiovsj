const pluralRules = new Intl.PluralRules("pt-BR");
export function amount(count: number, singular: string, plural: string) {
  return `${new Intl.NumberFormat("pt-BR").format(count)} ${pluralRules.select(count) === "one" ? singular : plural}`;
}
