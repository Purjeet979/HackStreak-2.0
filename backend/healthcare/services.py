import base64
import io
import re
from collections import defaultdict
from datetime import timedelta

import qrcode
from sklearn.linear_model import LinearRegression

from .models import DiseaseAnalytics


def build_qr_payload(base_url, patient):
    return f"{base_url.rstrip('/')}/patient/{patient.qr_token}"


def create_qr_code_data_uri(payload):
    image = qrcode.make(payload)
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    encoded = base64.b64encode(buffer.getvalue()).decode("utf-8")
    return f"data:image/png;base64,{encoded}"


def update_disease_analytics(location, diagnosis, visit_date):
    diseases = [entry.strip().title() for entry in re.split(r"[,/;]+", diagnosis) if entry.strip()]
    for disease in diseases:
        analytics_entry, _ = DiseaseAnalytics.objects.get_or_create(
            disease=disease,
            location=location.strip(),
            date=visit_date,
            defaults={"case_count": 0},
        )
        analytics_entry.case_count += 1
        analytics_entry.save(update_fields=["case_count"])


def generate_outbreak_predictions(analytics_queryset, lookahead_days=5):
    grouped = defaultdict(list)
    for item in analytics_queryset.order_by("date"):
        grouped[(item.disease, item.location)].append(item)

    predictions = []
    for (disease, location), entries in grouped.items():
        if len(entries) < 2:
            continue
        x_axis = [[entry.date.toordinal()] for entry in entries]
        y_axis = [entry.case_count for entry in entries]
        model = LinearRegression()
        model.fit(x_axis, y_axis)
        target_day = entries[-1].date + timedelta(days=lookahead_days)
        predicted_count = max(0, round(model.predict([[target_day.toordinal()]])[0]))
        predictions.append(
            {
                "disease": disease,
                "location": location,
                "last_observed": entries[-1].case_count,
                "prediction_date": target_day,
                "predicted_case_count": predicted_count,
                "risk_level": "high" if predicted_count >= 20 else "moderate" if predicted_count >= 8 else "low",
            }
        )

    predictions.sort(key=lambda entry: entry["predicted_case_count"], reverse=True)
    return predictions