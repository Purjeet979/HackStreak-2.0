import { useEffect, useState } from "react";
import { api } from "../api";


export default function PatientDashboard({ profile }) {
  const [records, setRecords] = useState([]);
  const [patientNotes, setPatientNotes] = useState([]);
  const [error, setError] = useState("");
  const [historyFeedback, setHistoryFeedback] = useState("");
  const [entryFeedback, setEntryFeedback] = useState("");
  const [patientData, setPatientData] = useState(profile.patient_profile);
  const [historyDraft, setHistoryDraft] = useState(profile.patient_profile?.disease_history || "");
  const [entryForm, setEntryForm] = useState({
    diagnosis: "",
    prescription: "",
    note: "",
    logged_date: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    setPatientData(profile.patient_profile);
    setHistoryDraft(profile.patient_profile?.disease_history || "");
  }, [profile.patient_profile]);

  useEffect(() => {
    const loadRecords = async () => {
      if (!profile.patient_profile?.id) {
        return;
      }
      try {
        const [recordsResult, notesResult] = await Promise.allSettled([
          api.getRecords(profile.patient_profile.id),
          api.getPatientNotes(),
        ]);
        if (recordsResult.status === "fulfilled") {
          setRecords(recordsResult.value);
        } else {
          setError(recordsResult.reason?.message || "Unable to load medical records.");
        }

        if (notesResult.status === "fulfilled") {
          setPatientNotes(notesResult.value);
        } else {
          setPatientNotes([]);
        }
      } catch {
        setError("Unable to load medical history right now.");
      }
    };

    loadRecords();
  }, [profile.patient_profile?.id]);

  const patient = patientData;
  const combinedHistory = [
    ...records.map((record) => ({
      id: `doctor-${record.id}`,
      diagnosis: record.diagnosis,
      prescription: record.prescription,
      note: record.treatment_notes,
      date: record.visit_date,
      author: `Dr. ${record.doctor_name}`,
      source: "doctor",
    })),
    ...patientNotes.map((note) => ({
      id: `self-${note.id}`,
      diagnosis: note.diagnosis,
      prescription: note.prescription,
      note: note.note,
      date: note.logged_date,
      author: "Self-added",
      source: "self",
    })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const [copied, setCopied] = useState(false);

  const copyToken = async () => {
    if (!patient?.qr_token) return;
    try {
      await navigator.clipboard.writeText(String(patient.qr_token));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Copy failed. Please copy from your QR card manually.");
    }
  };

  const updateMedicalHistory = async (event) => {
    event.preventDefault();
    if (!patient?.id) {
      setError("Patient profile not found.");
      return;
    }
    setError("");
    setHistoryFeedback("");
    try {
      const updated = await api.updatePatient(patient.id, { disease_history: historyDraft });
      setPatientData((current) => ({ ...current, ...updated }));
      setHistoryFeedback("Medical history updated successfully.");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const addMedicalEntry = async (event) => {
    event.preventDefault();
    setError("");
    setEntryFeedback("");
    try {
      const created = await api.createPatientNote(entryForm);
      setPatientNotes((current) => [created, ...current]);
      setEntryForm({
        diagnosis: "",
        prescription: "",
        note: "",
        logged_date: new Date().toISOString().split("T")[0],
      });
      setEntryFeedback("Medical entry added to your history.");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <div className="patient-dashboard-grid">
      <section id="health-card" className="patient-id-card card">
        <div className="patient-id-top" />
        <div className="patient-id-content">
          {patient?.qr_code_image ? <img className="patient-qr-large" src={patient.qr_code_image} alt="Patient QR" /> : null}
          <h2>{patient?.name || "Patient"}</h2>
          <p className="muted">Patient ID: {String(patient?.qr_token || "N/A").slice(0, 8).toUpperCase()}</p>

          <div className="patient-mini-stats">
            <article>
              <span>Age</span>
              <strong>{patient?.age || "-"}</strong>
            </article>
            <article>
              <span>Blood Group</span>
              <strong>{patient?.blood_group || "-"}</strong>
            </article>
          </div>

          <div className="patient-card-actions">
            {patient?.qr_code_image ? (
              <a className="action-chip" href={patient.qr_code_image} download={`${patient.name}-health-card.png`}>
                Download Card
              </a>
            ) : null}
            <button type="button" className="action-chip" onClick={copyToken}>
              {copied ? "Copied" : "Copy Token"}
            </button>
          </div>
        </div>
      </section>

      <section id="medical-history" className="patient-history-card card">
        <header>
          <h2>Medical History</h2>
          <span className="record-badge">{combinedHistory.length} Records</span>
        </header>

        <form className="history-update-box" onSubmit={updateMedicalHistory}>
          <label>
            Update your medical history
            <textarea
              value={historyDraft}
              onChange={(event) => setHistoryDraft(event.target.value)}
              placeholder="Mention ongoing conditions, surgeries, chronic diseases, or important history"
            />
          </label>
          <button type="submit">Update Medical History</button>
          {historyFeedback ? <p className="success-text">{historyFeedback}</p> : null}
        </form>

        <form className="history-update-box" onSubmit={addMedicalEntry}>
          <label>
            Add diagnosis / issue
            <input
              value={entryForm.diagnosis}
              onChange={(event) => setEntryForm((current) => ({ ...current, diagnosis: event.target.value }))}
              placeholder="e.g. Viral fever"
              required
            />
          </label>
          <label>
            Prescription
            <textarea
              value={entryForm.prescription}
              onChange={(event) => setEntryForm((current) => ({ ...current, prescription: event.target.value }))}
              placeholder="Medicines, dosage, rest plan"
            />
          </label>
          <label>
            Notes
            <textarea
              value={entryForm.note}
              onChange={(event) => setEntryForm((current) => ({ ...current, note: event.target.value }))}
              placeholder="Additional observations"
            />
          </label>
          <label>
            Date
            <input
              type="date"
              value={entryForm.logged_date}
              onChange={(event) => setEntryForm((current) => ({ ...current, logged_date: event.target.value }))}
              required
            />
          </label>
          <button type="submit">Add To Medical History</button>
          {entryFeedback ? <p className="success-text">{entryFeedback}</p> : null}
        </form>

        {error ? <p className="error-text">{error}</p> : null}

        {combinedHistory.length ? (
          <div className="patient-records-modern">
            {combinedHistory.map((item) => (
              <article key={item.id} className="patient-record-modern">
                <div>
                  <h3>{item.diagnosis}</h3>
                  <p className="muted">
                    {item.date} · {item.author}
                    {item.source === "self" ? <span className="record-source-chip">Self Entry</span> : null}
                  </p>
                </div>
                <p><strong>Prescription:</strong> {item.prescription || "Not provided"}</p>
                <p className="muted">{item.note || "No treatment notes."}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="patient-empty-state">
            <p className="icon">[]</p>
            <h3>No Medical Records</h3>
            <p className="muted">Your visit history will appear here once a doctor updates your profile.</p>
          </div>
        )}
      </section>

      <section id="emergency-info" className="patient-emergency-modern card">
        <h2>Emergency Info</h2>
        <div className="emergency-list">
          <div>
            <span>Allergies</span>
            <strong>{patient?.allergies || "None recorded"}</strong>
          </div>
          <div>
            <span>Emergency Contact</span>
            <strong>{patient?.emergency_contact || "Not set"}</strong>
          </div>
          <div>
            <span>Location</span>
            <strong>{patient?.location || "Not set"}</strong>
          </div>
          <div>
            <span>Disease History</span>
            <strong>{patient?.disease_history || "No prior history"}</strong>
          </div>
        </div>
      </section>
    </div>
  );
}