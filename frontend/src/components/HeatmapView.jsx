import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";


export default function HeatmapView({ data }) {
  return (
    <section className="card section-card heatmap-card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Feature 02</p>
          <h2>Disease Heatmap</h2>
        </div>
      </div>
      <MapContainer center={[20.5937, 78.9629]} zoom={4.5} scrollWheelZoom={false} className="leaflet-map">
        <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {(data || []).map((point) => (
          <CircleMarker
            key={`${point.location}-${point.total_cases}`}
            center={[point.lat, point.lng]}
            radius={Math.max(12, point.total_cases / 2)}
            pathOptions={{ color: point.total_cases >= 20 ? "#b42318" : point.total_cases >= 8 ? "#f79009" : "#027a48", fillOpacity: 0.55 }}
          >
            <Popup>
              <strong>{point.location}</strong>
              <br />
              Cases: {point.total_cases}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </section>
  );
}