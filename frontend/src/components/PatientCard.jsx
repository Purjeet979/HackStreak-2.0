import { useState } from "react";


export default function PatientCard({ patient, emergency, records }) {
  const [copied, setCopied] = useState(false);

  if (!patient) {
    return (
      <section className="card section-card">
        <h2>No patient loaded</h2>
        <p className="muted">Scan a QR health card or register a patient to start the workflow.</p>
      </section>
    );
  }

  const copyToken = async () => {
    try {
      await navigator.clipboard.writeText(String(patient.qr_token));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const el = document.createElement("textarea");
      el.value = String(patient.qr_token);
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section className="card section-card patient-card">
      <div className="patient-card-header">
        <div>
          <p className="eyebrow">Smart Health Card</p>
          <h2>{patient.name}</h2>
          <p className="muted">{patient.location} · {patient.age} years · {patient.gender}</p>
        </div>
        <div className="qr-block">
          {patient.qr_code_image ? <img className="qr-image" src={patient.qr_code_image} alt={`${patient.name} QR`} /> : null}
          <button type="button" className="copy-token-btn" onClick={copyToken}>
            {copied ? "✓ Copied!" : "📋 Copy QR Token"}
          </button>
          <p className="token-display">{String(patient.qr_token).slice(0, 8)}...</p>
        </div>
      </div>

      <div className="stats-grid compact-grid">
        <article>
          <span>Blood Group</span>
          <strong>{patient.blood_group}</strong>
        </article>
        <article>
          <span>Allergies</span>
          <strong>{patient.allergies || "None recorded"}</strong>
        </article>
        <article>
          <span>Disease History</span>
          <strong>{patient.disease_history || "No prior history"}</strong>
        </article>
        <article>
          <span>Emergency Contact</span>
          <strong>{patient.emergency_contact || "Not available"}</strong>
        </article>
      </div>

      {emergency ? (
        <div className="emergency-strip">
          <span>Emergency Mode</span>
          <p>
            Blood group: {emergency.blood_group || "N/A"} | Allergies: {emergency.allergies || "None"} | Chronic conditions: {emergency.chronic_diseases || "None"}
          </p>
        </div>
      ) : null}

      <div className="records-list">
        <h3>Medical history</h3>
        {records?.length ? (
          records.map((record) => (
            <article key={record.id} className="record-item">
              <header>
                <strong>{record.diagnosis}</strong>
                <span>{record.visit_date}</span>
              </header>
              <p>{record.prescription}</p>
              <p className="muted">{record.treatment_notes || "No treatment notes added."}</p>
              <p className="muted">Doctor: {record.doctor_name}</p>
            </article>
          ))
        ) : (
          <p className="muted">No visits recorded yet.</p>
        )}
      </div>
    </section>
  );
}