import { useState } from "react";


const initialForm = {
  diagnosis: "",
  prescription: "",
  treatment_notes: "",
  visit_date: new Date().toISOString().split("T")[0],
};


export default function MedicalRecordForm({ patientId, onSubmit }) {
  const [form, setForm] = useState(initialForm);

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit({ ...form, patient: patientId });
    setForm(initialForm);
  };

  return (
    <section className="card section-card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Module 03</p>
          <h2>Update Medical Record</h2>
        </div>
      </div>
      <form className="grid-form" onSubmit={handleSubmit}>
        <label>
          Diagnosis
          <input value={form.diagnosis} onChange={(event) => setForm((current) => ({ ...current, diagnosis: event.target.value }))} required />
        </label>
        <label>
          Visit date
          <input type="date" value={form.visit_date} onChange={(event) => setForm((current) => ({ ...current, visit_date: event.target.value }))} required />
        </label>
        <label className="wide-field">
          Prescription
          <textarea value={form.prescription} onChange={(event) => setForm((current) => ({ ...current, prescription: event.target.value }))} required />
        </label>
        <label className="wide-field">
          Treatment notes
          <textarea value={form.treatment_notes} onChange={(event) => setForm((current) => ({ ...current, treatment_notes: event.target.value }))} />
        </label>
        <button type="submit">Save Diagnosis</button>
      </form>
    </section>
  );
}