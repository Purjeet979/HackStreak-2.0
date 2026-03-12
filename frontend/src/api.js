const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";


async function request(path, options = {}) {
  const token = localStorage.getItem("healthcare_token");
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Token ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error("Unable to reach backend API. Start Django server at http://localhost:8000.");
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(errorBody.detail || JSON.stringify(errorBody));
  }

  return response.json();
}

export const api = {
  register: (payload) => request("/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) => request("/login", { method: "POST", body: JSON.stringify(payload) }),
  getProfile: () => request("/me"),
  getPatients: () => request("/patients"),
  createPatient: (payload) => request("/patients", { method: "POST", body: JSON.stringify(payload) }),
  getPatient: (id) => request(`/patients/${id}`),
  updatePatient: (id, payload) => request(`/patients/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  getPatientByToken: (token) => request(`/patient/${token}`),
  getRecords: (patientId) => request(patientId ? `/records?patient_id=${patientId}` : "/records"),
  createRecord: (payload) => request("/records", { method: "POST", body: JSON.stringify(payload) }),
  getPatientNotes: () => request("/patient-notes"),
  createPatientNote: (payload) => request("/patient-notes", { method: "POST", body: JSON.stringify(payload) }),
  getDiseaseAnalytics: () => request("/analytics/diseases"),
  getLocationAnalytics: () => request("/analytics/locations"),
  getPredictions: () => request("/analytics/predictions"),
};