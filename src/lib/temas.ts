/** Temas visuais: padrão, escuro e campanhas mensais de saúde. Cores aplicadas como tokens CSS. */
export type Tema = {
  id: string;
  nome: string;
  causa?: string;
  mensagem?: string;
  /** [L, C, H] em oklch para a cor principal e a secundária. */
  p?: [number, number, number];
  s?: [number, number, number];
  dark?: boolean;
};

export const TEMAS: Tema[] = [
  { id: "padrao", nome: "Padrão (claro)" },
  { id: "escuro", nome: "Escuro", dark: true },
  { id: "jan-branco", nome: "Janeiro Branco", causa: "Saúde Mental", mensagem: "Cuidar da mente também é cuidar da saúde. Converse, acolha, escute.", p: [0.5, 0.02, 240], s: [0.62, 0.015, 240] },
  { id: "jan-roxo", nome: "Janeiro Roxo", causa: "Hanseníase", mensagem: "Manchas com perda de sensibilidade? Hanseníase tem cura e tratamento gratuito no SUS.", p: [0.55, 0.12, 300], s: [0.62, 0.09, 300] },
  { id: "fev-roxo", nome: "Fevereiro Roxo", causa: "Lúpus, Fibromialgia e Alzheimer", mensagem: "Informação e diagnóstico precoce melhoram a qualidade de vida.", p: [0.48, 0.17, 300], s: [0.55, 0.13, 290] },
  { id: "fev-laranja", nome: "Fevereiro Laranja", causa: "Leucemia", mensagem: "Seja doador de medula óssea. Um cadastro pode salvar uma vida.", p: [0.64, 0.17, 50], s: [0.55, 0.15, 40] },
  { id: "mar-azul", nome: "Março Azul-Marinho / Lilás", causa: "Câncer Colorretal e Colo do Útero", mensagem: "Faça o preventivo e fique atento aos sinais intestinais.", p: [0.36, 0.1, 260], s: [0.6, 0.11, 310] },
  { id: "abr-verde", nome: "Abril Verde", causa: "Saúde e Segurança no Trabalho", mensagem: "Trabalho seguro é direito de todos. Previna acidentes.", p: [0.55, 0.15, 145], s: [0.48, 0.12, 155] },
  { id: "abr-azul", nome: "Abril Azul", causa: "Autismo / TEA", mensagem: "Respeito e inclusão para pessoas com Transtorno do Espectro Autista.", p: [0.55, 0.15, 245], s: [0.45, 0.13, 250] },
  { id: "mai-amarelo", nome: "Maio Amarelo", causa: "Segurança no Trânsito", mensagem: "No trânsito, escolha a vida. Atenção e respeito salvam.", p: [0.72, 0.16, 90], s: [0.45, 0.06, 250] },
  { id: "mai-vermelho", nome: "Maio Vermelho", causa: "Câncer de Boca", mensagem: "Feridas na boca que não cicatrizam em 15 dias? Procure o dentista.", p: [0.55, 0.2, 25], s: [0.48, 0.16, 20] },
  { id: "jun-vermelho", nome: "Junho Vermelho", causa: "Doação de Sangue", mensagem: "Doe sangue regularmente. Uma doação pode salvar até quatro vidas.", p: [0.42, 0.16, 20], s: [0.5, 0.14, 15] },
  { id: "jun-laranja", nome: "Junho Laranja", causa: "Anemia", mensagem: "Alimentação rica em ferro previne a anemia. Fique atento ao cansaço.", p: [0.68, 0.13, 55], s: [0.55, 0.12, 45] },
  { id: "jul-amarelo", nome: "Julho Amarelo", causa: "Hepatites Virais", mensagem: "Faça o teste rápido de hepatites B e C e mantenha a vacina em dia.", p: [0.74, 0.16, 92], s: [0.5, 0.08, 240] },
  { id: "jul-verde", nome: "Julho Verde", causa: "Câncer de Cabeça e Pescoço", mensagem: "Rouquidão persistente ou caroço no pescoço? Procure avaliação.", p: [0.42, 0.1, 155], s: [0.5, 0.11, 150] },
  { id: "ago-dourado", nome: "Agosto Dourado", causa: "Aleitamento Materno", mensagem: "Amamentar é proteger. Leite materno exclusivo até os 6 meses.", p: [0.68, 0.14, 75], s: [0.55, 0.12, 65] },
  { id: "ago-lilas", nome: "Agosto Lilás", causa: "Violência contra a Mulher", mensagem: "Violência contra a mulher não é normal. Denuncie: Ligue 180.", p: [0.6, 0.12, 310], s: [0.5, 0.12, 305] },
  { id: "set-amarelo", nome: "Setembro Amarelo", causa: "Prevenção ao Suicídio", mensagem: "Falar é a melhor solução. CVV: ligue 188, 24 horas.", p: [0.75, 0.16, 85], s: [0.45, 0.06, 250] },
  { id: "set-verde", nome: "Setembro Verde", causa: "Doação de Órgãos", mensagem: "Seja doador de órgãos: converse com sua família.", p: [0.52, 0.16, 150], s: [0.45, 0.13, 155] },
  { id: "set-vermelho", nome: "Setembro Vermelho", causa: "Saúde do Coração", mensagem: "Controle a pressão, mexa-se e cuide do seu coração.", p: [0.58, 0.22, 25], s: [0.48, 0.18, 22] },
  { id: "out-rosa", nome: "Outubro Rosa", causa: "Câncer de Mama", mensagem: "Toque, conheça seu corpo e faça a mamografia. Prevenção salva vidas.", p: [0.62, 0.18, 355], s: [0.52, 0.16, 350] },
  { id: "nov-azul", nome: "Novembro Azul", causa: "Câncer de Próstata", mensagem: "Homem que se cuida vai ao médico. Faça seus exames.", p: [0.6, 0.13, 230], s: [0.45, 0.13, 245] },
  { id: "nov-azul-branco", nome: "Novembro Azul / Branco", causa: "Diabetes e Saúde do Homem", mensagem: "Meça a glicemia, alimente-se bem e pratique atividade física.", p: [0.55, 0.12, 240], s: [0.62, 0.04, 240] },
  { id: "dez-vermelho", nome: "Dezembro Vermelho", causa: "HIV/AIDS e ISTs", mensagem: "Use preservativo e faça o teste. Diagnóstico precoce é vida.", p: [0.53, 0.21, 27], s: [0.45, 0.17, 22] },
];

const ok = (l: number, c: number, h: number, a?: number) => `oklch(${l} ${c} ${h}${a != null ? ` / ${a}` : ""})`;

/** Aplica o tema no documento: classe .dark ou tokens de cor da campanha. */
export function aplicarTema(id: string | undefined) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const t = TEMAS.find((x) => x.id === id) ?? TEMAS[0]!;
  root.classList.toggle("dark", !!t.dark);
  const keys = ["--primary", "--secondary", "--accent", "--accent-foreground", "--ring", "--hero", "--primary-foreground"];
  keys.forEach((k) => root.style.removeProperty(k));
  if (t.p && t.s) {
    const [l, c, h] = t.p;
    const [l2, c2, h2] = t.s;
    root.style.setProperty("--primary", ok(l, c, h));
    root.style.setProperty("--primary-foreground", l > 0.68 ? ok(0.2, 0.04, h) : ok(0.99, 0.01, h));
    root.style.setProperty("--secondary", ok(l2, c2, h2));
    root.style.setProperty("--accent", ok(0.94, Math.min(c, 0.06), h));
    root.style.setProperty("--accent-foreground", ok(0.32, Math.min(c, 0.12), h));
    root.style.setProperty("--ring", ok(l, c, h));
    root.style.setProperty("--hero", `linear-gradient(135deg, ${ok(l2, c2, h2)}, ${ok(Math.min(l, 0.6), c, h)})`);
  }
}
