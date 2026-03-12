import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";


ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, LineElement, PointElement, Tooltip, Legend);


export default function DiseaseChart({ analytics, predictions }) {
  const summary = analytics?.summary || [];
  const timeseries = analytics?.timeseries || [];
  const labels = summary.map((item) => item.disease);
  const totals = summary.map((item) => item.total_cases);

  const trendLabels = timeseries.map((item) => `${item.date} · ${item.location}`);
  const trendValues = timeseries.map((item) => item.total_cases);

  const predictionLabels = (predictions || []).slice(0, 5).map((item) => `${item.disease} · ${item.location}`);
  const predictionValues = (predictions || []).slice(0, 5).map((item) => item.predicted_case_count);

  return (
    <div className="analytics-grid">
      <section className="card chart-card">
        <h3>Disease frequency</h3>
        <Bar
          data={{
            labels,
            datasets: [
              {
                label: "Cases",
                data: totals,
                backgroundColor: "rgba(193, 71, 17, 0.75)",
                borderRadius: 8,
              },
            ],
          }}
          options={{ responsive: true, plugins: { legend: { display: false } } }}
        />
      </section>

      <section className="card chart-card">
        <h3>Trend over time</h3>
        <Line
          data={{
            labels: trendLabels,
            datasets: [
              {
                label: "Reported cases",
                data: trendValues,
                borderColor: "#0d6f66",
                backgroundColor: "rgba(13, 111, 102, 0.2)",
                tension: 0.35,
                fill: true,
              },
            ],
          }}
          options={{ responsive: true }}
        />
      </section>

      <section className="card chart-card">
        <h3>Disease share</h3>
        <Doughnut
          data={{
            labels,
            datasets: [
              {
                data: totals,
                backgroundColor: ["#c14711", "#0d6f66", "#f0b429", "#1a4f8b", "#6b8e23"],
              },
            ],
          }}
        />
      </section>

      <section className="card chart-card">
        <h3>AI outbreak prediction</h3>
        <Bar
          data={{
            labels: predictionLabels,
            datasets: [
              {
                label: "Predicted cases in 5 days",
                data: predictionValues,
                backgroundColor: "rgba(240, 180, 41, 0.8)",
                borderRadius: 8,
              },
            ],
          }}
          options={{ responsive: true }}
        />
      </section>
    </div>
  );
}