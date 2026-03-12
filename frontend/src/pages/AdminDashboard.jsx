import { useEffect, useState } from "react";
import { api } from "../api";
import DiseaseChart from "../components/DiseaseChart";
import HeatmapView from "../components/HeatmapView";


export default function AdminDashboard({ profile }) {
  const [analytics, setAnalytics] = useState(null);
  const [locations, setLocations] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [diseaseResult, locationResult, predictionResult] = await Promise.all([
          api.getDiseaseAnalytics(),
          api.getLocationAnalytics(),
          api.getPredictions(),
        ]);
        setAnalytics(diseaseResult);
        setLocations(locationResult);
        setPredictions(predictionResult.predictions);
      } catch (requestError) {
        setError(requestError.message);
      }
    };

    loadDashboard();
  }, []);

  return (
    <div className="page-stack">
      <section className="card hero-card">
        <div>
          <p className="eyebrow">Admin Dashboard</p>
          <h2>Outbreak intelligence and hospital network oversight</h2>
          <p className="muted">Welcome, {profile.user.first_name || profile.user.username}. Monitor live spikes, location risk, and AI-led outbreak forecasts.</p>
        </div>
        <div className="stats-grid">
          <article>
            <span>Tracked diseases</span>
            <strong>{analytics?.summary?.length || 0}</strong>
          </article>
          <article>
            <span>Flagged locations</span>
            <strong>{locations?.locations?.length || 0}</strong>
          </article>
          <article>
            <span>High-risk predictions</span>
            <strong>{predictions.filter((item) => item.risk_level === "high").length}</strong>
          </article>
        </div>
      </section>

      {error ? <p className="error-text">{error}</p> : null}
      <DiseaseChart analytics={analytics} predictions={predictions} />
      <HeatmapView data={locations?.heatmap} />

      <section className="card section-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Feature 01</p>
            <h2>AI Prediction Queue</h2>
          </div>
        </div>
        <div className="prediction-list">
          {predictions.length ? (
            predictions.map((prediction) => (
              <article key={`${prediction.disease}-${prediction.location}-${prediction.prediction_date}`} className={`prediction-item risk-${prediction.risk_level}`}>
                <strong>{prediction.disease} in {prediction.location}</strong>
                <span>Projected {prediction.predicted_case_count} cases by {prediction.prediction_date}</span>
                <span className="user-pill">{prediction.risk_level} risk</span>
              </article>
            ))
          ) : (
            <p className="muted">Create medical records to generate prediction signals.</p>
          )}
        </div>
      </section>
    </div>
  );
}