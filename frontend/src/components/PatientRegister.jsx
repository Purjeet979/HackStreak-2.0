import { useState } from "react";


const initialForm = {
  name: "",
  age: "",
  gender: "",
  location: "Mumbai",
  blood_group: "",
  allergies: "",
  disease_history: "",
  emergency_contact: "",
};


export default function PatientRegister({ onSubmit }) {
  const [form, setForm] = useState(initialForm);

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit({ ...form, age: Number(form.age) });
    setForm(initialForm);
  };

  return (
    <section className="card section-card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Module 01</p>
          <h2>Register Patient</h2>
        </div>
      </div>

      <form className="grid-form" onSubmit={handleSubmit}>
        <label>
          Full name
          <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} required />
        </label>
        <label>
          Age
          <input type="number" min="0" value={form.age} onChange={(event) => setForm((current) => ({ ...current, age: event.target.value }))} required />
        </label>
        <label>
          Gender
          <input value={form.gender} onChange={(event) => setForm((current) => ({ ...current, gender: event.target.value }))} required />
        </label>
        <label>
          Location
          <input value={form.location} onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))} required />
        </label>
        <label>
          Blood group
          <input value={form.blood_group} onChange={(event) => setForm((current) => ({ ...current, blood_group: event.target.value }))} required />
        </label>
        <label>
          Emergency contact
          <input value={form.emergency_contact} onChange={(event) => setForm((current) => ({ ...current, emergency_contact: event.target.value }))} />
        </label>
        <label className="wide-field">
          Allergies
          <textarea value={form.allergies} onChange={(event) => setForm((current) => ({ ...current, allergies: event.target.value }))} />
        </label>
        <label className="wide-field">
          Disease history
          <textarea value={form.disease_history} onChange={(event) => setForm((current) => ({ ...current, disease_history: event.target.value }))} />
        </label>
        <button type="submit">Generate Smart Health Card</button>
      </form>
    </section>
  );
}