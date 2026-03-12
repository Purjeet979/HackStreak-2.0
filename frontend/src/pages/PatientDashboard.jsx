import { useEffect, useState } from "react";
import { api } from "../api";
import PatientCard from "../components/PatientCard";


export default function PatientDashboard({ profile }) {
  const [records, setRecords] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadRecords = async () => {
      if (!profile.patient_profile?.id) {
        return;
      }
      try {
        const result = await api.getRecords(profile.patient_profile.id);
        setRecords(result);
      } catch (requestError) {
        setError(requestError.message);
      }
    };

    loadRecords();
  }, [profile.patient_profile?.id]);

  return (
    <div className="page-stack">
      <section className="card hero-card">
        <div>
          <p className="eyebrow">Patient Portal</p>
          <h2>Your QR health card and medical history</h2>
          <p className="muted">Download the QR card, review prescriptions, and keep emergency data ready for instant access.</p>
        </div>
      </section>

      {error ? <p className="error-text">{error}</p> : null}
      <PatientCard patient={profile.patient_profile} records={records} emergency={{
        blood_group: profile.patient_profile?.blood_group,
        allergies: profile.patient_profile?.allergies,
        chronic_diseases: profile.patient_profile?.disease_history,
        emergency_contact: profile.patient_profile?.emergency_contact,
      }} />

      {profile.patient_profile?.qr_code_image ? (
        <section className="card section-card download-card">
          <div>
            <p className="eyebrow">QR Health Card</p>
            <h2>Shareable emergency access</h2>
            <p className="muted">Doctors can scan this code to open your verified medical history.</p>
          </div>
          <a className="secondary-button" href={profile.patient_profile.qr_code_image} download={`${profile.patient_profile.name}-health-card.png`}>
            Download QR Card
          </a>
        </section>
      ) : null}
    </div>
  );
}