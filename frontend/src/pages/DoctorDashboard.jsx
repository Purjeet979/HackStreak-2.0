import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import MedicalRecordForm from "../components/MedicalRecordForm";
import PatientCard from "../components/PatientCard";
import PatientRegister from "../components/PatientRegister";
import QRScanner from "../components/QRScanner";


const SpeechRecognition = typeof window !== "undefined"
  ? window.SpeechRecognition || window.webkitSpeechRecognition
  : null;


export default function DoctorDashboard({ profile }) {
  const [patients, setPatients] = useState([]);
  const [activeRecord, setActiveRecord] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceStatus, setVoiceStatus] = useState(""); // "ready" | "listening" | "processing"
  const lookupRef = useRef(null);
  const patientsRef = useRef([]);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const loadPatients = async () => {
      try {
        const result = await api.getPatients();
        setPatients(result);
        patientsRef.current = result;
      } catch (requestError) {
        setError(requestError.message);
      }
    };
    loadPatients();
  }, []);

  // Keep refs current so the voice callback never uses stale closures
  useEffect(() => {
    patientsRef.current = patients;
  }, [patients]);

  // ─── Voice Search: start/stop driven by button click, not useEffect ───
  const startVoice = async () => {
    if (!SpeechRecognition) {
      setError("Voice search is not supported in this browser. Use Chrome or Edge.");
      return;
    }

    // Check microphone permission first
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop()); // release immediately
    } catch {
      setError("Microphone access denied. Please allow microphone permission and try again.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;   // one phrase at a time — more reliable cross-browser
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      setVoiceStatus("listening");
      setVoiceTranscript("");
      setFeedback("🎙 Listening — say a patient name like \"Show Aarav Mehta\"");
      setError("");
    };

    recognition.onresult = (event) => {
      // Collect all results into one transcript
      let interim = "";
      let finalTranscript = "";
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }

      setVoiceTranscript(finalTranscript || interim);

      if (finalTranscript) {
        setVoiceStatus("processing");
        // Clean up punctuation the speech API may add (e.g. "Mehta." → "mehta")
        const spokenLower = finalTranscript.toLowerCase().replace(/[.,!?;:]+/g, "").trim();
        const spokenWords = spokenLower.split(/\s+/);

        // Match by full name, partial name, first name, or last name
        const matchedPatient = patientsRef.current.find((p) => {
          const nameLower = p.name.toLowerCase();
          const nameParts = nameLower.split(/\s+/);
          // Full name match
          if (spokenLower.includes(nameLower)) return true;
          // Any spoken word matches any part of the patient name
          return spokenWords.some((word) =>
            word.length >= 3 && nameParts.some((part) => part.includes(word) || word.includes(part))
          );
        });

        if (matchedPatient) {
          setVoiceTranscript(`✓ Matched: ${matchedPatient.name}`);
          setFeedback(`Opening record for ${matchedPatient.name}...`);
          lookupRef.current?.(matchedPatient.qr_token);
        } else {
          setVoiceTranscript(`"${finalTranscript}" — no patient matched`);
          setError(`No patient found matching "${finalTranscript}". Try saying first or last name clearly.`);
        }
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "no-speech") {
        setError("No speech detected. Click the button and speak clearly.");
      } else if (event.error === "not-allowed") {
        setError("Microphone permission denied. Allow it in browser settings.");
      } else if (event.error !== "aborted") {
        setError(`Voice error: ${event.error}`);
      }
      setVoiceStatus("ready");
      setVoiceEnabled(false);
    };

    recognition.onend = () => {
      setVoiceStatus("ready");
      setVoiceEnabled(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setVoiceEnabled(true);
    recognition.start();
  };

  const stopVoice = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setVoiceEnabled(false);
    setVoiceStatus("");
    setVoiceTranscript("");
  };

  const toggleVoice = () => {
    if (voiceEnabled) {
      stopVoice();
    } else {
      startVoice();
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    };
  }, []);

  const patientOptions = patients.map((patient) => ({ id: patient.id, name: patient.name, token: patient.qr_token }));
  const latestPatientNames = patientOptions.slice(0, 4);

  const refreshPatients = async () => {
    const result = await api.getPatients();
    setPatients(result);
  };

  const handleRegisterPatient = async (payload) => {
    setFeedback("");
    setError("");
    try {
      const created = await api.createPatient(payload);
      setActiveRecord({ patient: created, records: [], emergency: null });
      await refreshPatients();
      setFeedback("Patient registered and QR health card generated.");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const lookupPatient = useCallback(async (token) => {
    setFeedback("");
    setError("");
    try {
      const result = await api.getPatientByToken(token);
      setActiveRecord(result);
      setFeedback("Patient history loaded through QR token.");
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  // Keep the ref in sync so voice recognition always calls the latest version
  useEffect(() => {
    lookupRef.current = lookupPatient;
  }, [lookupPatient]);

  const handleAddRecord = async (payload) => {
    setFeedback("");
    setError("");
    try {
      await api.createRecord(payload);
      if (activeRecord?.patient?.qr_token) {
        const refreshed = await api.getPatientByToken(activeRecord.patient.qr_token);
        setActiveRecord(refreshed);
      }
      setFeedback("Diagnosis and prescription saved.");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <div className="page-stack">
      <section className="card hero-card">
        <div>
          <p className="eyebrow">Doctor Dashboard</p>
          <h2>Rapid access workflow for consultations and emergencies</h2>
          <p className="muted">Dr. {profile.user.first_name || profile.user.username} · {profile.doctor_profile?.hospital || "Hospital not set"}</p>
        </div>
        <div className="stats-grid">
          <article>
            <span>Registered patients</span>
            <strong>{patients.length}</strong>
          </article>
          <article>
            <span>Emergency ready</span>
            <strong>{activeRecord?.emergency ? "Yes" : "Awaiting scan"}</strong>
          </article>
          <article>
            <span>Voice search</span>
            <button className={voiceEnabled ? "voice-active-button" : "secondary-button"} type="button" onClick={toggleVoice}>
              {voiceEnabled ? "🎙 Listening... (click to stop)" : "🎤 Start Voice Search"}
            </button>
            {voiceStatus === "listening" ? <p className="voice-status">Speak now...</p> : null}
            {voiceStatus === "processing" ? <p className="voice-status">Processing...</p> : null}
            {voiceTranscript ? <p className="voice-transcript">"{voiceTranscript}"</p> : null}
          </article>
        </div>
      </section>

      {feedback ? <p className="success-text">{feedback}</p> : null}
      {error ? <p className="error-text">{error}</p> : null}

      <div className="two-column-grid">
        <PatientRegister onSubmit={handleRegisterPatient} />
        <QRScanner onDetected={lookupPatient} />
      </div>

      <section className="card section-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Consultation Flow</p>
            <h2>Fast lane for patient handling</h2>
          </div>
        </div>
        <div className="timeline-strip">
          <article>
            <strong>1. Intake</strong>
            <p className="muted">Register a new patient and auto-generate their smart card.</p>
          </article>
          <article>
            <strong>2. Access</strong>
            <p className="muted">Scan camera/image QR or paste token for instant history.</p>
          </article>
          <article>
            <strong>3. Treat</strong>
            <p className="muted">Log diagnosis, prescription, and treatment notes in one pass.</p>
          </article>
        </div>
      </section>

      <section className="card section-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Accessibility Mode</p>
            <h2>Quick command roster</h2>
          </div>
        </div>
        <div className="pill-row">
          {patientOptions.slice(0, 8).map((patient) => (
            <button key={patient.id} className="secondary-button" type="button" onClick={() => lookupPatient(patient.token)}>
              {patient.name}
            </button>
          ))}
        </div>
      </section>

      <section className="card section-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Live Panel</p>
            <h2>Today&apos;s quick view</h2>
          </div>
        </div>
        <div className="spotlight-grid">
          <article className="spotlight-card">
            <p className="muted">Active patient context</p>
            <h3>{activeRecord?.patient?.name || "No patient selected"}</h3>
            <p className="muted">Use scan or command roster to open a profile.</p>
          </article>
          <article className="spotlight-card">
            <p className="muted">Voice assistant</p>
            <h3>{voiceEnabled ? "Listening" : "Standby"}</h3>
            <p className="muted">Optimized for quick search by first or last name.</p>
          </article>
          <article className="spotlight-card">
            <p className="muted">Recent roster</p>
            <div className="quick-list">
              {latestPatientNames.length ? (
                latestPatientNames.map((patient) => <span key={patient.id}>{patient.name}</span>)
              ) : (
                <span>No patients yet</span>
              )}
            </div>
          </article>
        </div>
      </section>

      <PatientCard patient={activeRecord?.patient} emergency={activeRecord?.emergency} records={activeRecord?.records} />
      {activeRecord?.patient ? <MedicalRecordForm patientId={activeRecord.patient.id} onSubmit={handleAddRecord} /> : null}
    </div>
  );
}