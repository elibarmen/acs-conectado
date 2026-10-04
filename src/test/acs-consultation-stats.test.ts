import { describe, expect, it } from "vitest";
import { consultaStats, periodicaStatus, type Patient, type State } from "@/lib/acs";

const patient: Patient = {
  id: "patient-1",
  nome: "Paciente Teste",
  nascimento: "1950-01-01",
  cpf: "000.000.000-00",
  grupos: ["hipertenso", "idoso"],
  vacinas: {},
};

const state: State = {
  patients: [patient],
  consultas: [
    { id: "medical", patientId: patient.id, data: "2026-01-10", profissional: "medico", status: "realizada" },
    { id: "nursing", patientId: patient.id, data: "2026-02-10", profissional: "enfermeiro", status: "realizada" },
    { id: "dental", patientId: patient.id, data: "2026-09-10", profissional: "dentista", status: "realizada" },
    { id: "scheduled", patientId: patient.id, data: "2026-10-10", profissional: "medico", status: "agendada" },
  ],
  tarefas: [],
  grupos: [],
};

describe("metas de consultas", () => {
  it("separa consultas clínicas realizadas das odontológicas", () => {
    const stats = consultaStats(state, patient);
    expect(stats.clinicasTotal).toBe(2);
    expect(stats.odontologicasTotal).toBe(1);
  });

  it("não usa consulta odontológica como última consulta periódica", () => {
    expect(periodicaStatus(state, patient)?.ultima).toBe("2026-02-10");
  });
});