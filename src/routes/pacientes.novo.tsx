import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PatientForm } from "@/components/PatientForm";
import { uid, update } from "@/lib/acs";

export const Route = createFileRoute("/pacientes/novo")({
  head: () => ({
    meta: [
      { title: "Cadastrar paciente — ACS Conectado" },
      { name: "description", content: "Cadastro de paciente com grupos prioritários e condições especiais." },
      { property: "og:title", content: "Cadastrar paciente — ACS Conectado" },
      { property: "og:description", content: "Cadastro de paciente com grupos prioritários e condições especiais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Novo,
});

function Novo() {
  const nav = useNavigate();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Cadastrar paciente</h1>
      <PatientForm submitLabel="Salvar paciente" onSubmit={(data) => {
        const id = uid();
        update((s) => ({ ...s, patients: [...s.patients, { ...data, id, vacinas: {} }] }));
        nav({ to: "/pacientes/$id", params: { id } });
      }} />
    </div>
  );
}
