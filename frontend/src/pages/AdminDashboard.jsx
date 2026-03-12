import { useEffect, useState } from "react";
import { api } from "../api";
import DiseaseChart from "../components/DiseaseChart";
import HeatmapView from "../components/HeatmapView";


export default function AdminDashboard({ profile }) {
  const [analytics, setAnalytics] = useState(null);
  const [locations, setLocations] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [error, setError] = useState("");

  const highRiskPredictions = predictions.filter((item) => item.risk_level === "high");
  const moderateRiskPredictions = predictions.filter((item) => item.risk_level === "moderate");
  const topSignals = [...predictions]
    .sort((a, b) => b.predicted_case_count - a.predicted_case_count)
    .slice(0, 3);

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
            <strong>{highRiskPredictions.length}</strong>
          </article>
        </div>
      </section>

      <section className="card section-card metric-band">
        <article>
          <span className="eyebrow">Active Alerts</span>
          <h3>{highRiskPredictions.length || 0}</h3>
          <p className="muted">Areas that require immediate outbreak intervention.</p>
        </article>
        <article>
          <span className="eyebrow">Watchlist</span>
          <h3>{moderateRiskPredictions.length || 0}</h3>
          <p className="muted">Moderate-risk trends that should be monitored daily.</p>
        </article>
        <article>
          <span className="eyebrow">Coverage</span>
          <h3>{locations?.locations?.length || 0}</h3>
          <p className="muted">Mapped locations with epidemiology signal inputs.</p>
        </article>
      </section>

      {error ? <p className="error-text">{error}</p> : null}
      <DiseaseChart analytics={analytics} predictions={predictions} />
      <HeatmapView data={locations?.heatmap} />

      <section className="card section-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Command Highlights</p>
            <h2>Top disease pressure signals</h2>
          </div>
        </div>
        <div className="spotlight-grid">
          {topSignals.length ? (
            topSignals.map((signal) => (
              <article key={`${signal.disease}-${signal.location}-signal`} className="spotlight-card">
                <p className="muted">{signal.location}</p>
                <h3>{signal.disease}</h3>
                <p>
                  Predicted load: <strong>{signal.predicted_case_count}</strong> cases
                </p>
                <span className={`status-chip status-${signal.risk_level}`}>{signal.risk_level} risk</span>
              </article>
            ))
          ) : (
            <p className="muted">Signal cards will appear after more clinical records are submitted.</p>
          )}
        </div>
      </section>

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