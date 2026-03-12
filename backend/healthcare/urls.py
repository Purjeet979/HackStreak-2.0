from django.urls import path

from .views import (
    DiseaseAnalyticsView,
    LocationAnalyticsView,
    LoginView,
    MedicalRecordListCreateView,
    PatientNoteListCreateView,
    PatientByTokenView,
    PatientDetailView,
    PatientListCreateView,
    PredictionView,
    ProfileView,
    RegisterView,
)


urlpatterns = [
    path("register", RegisterView.as_view(), name="register"),
    path("login", LoginView.as_view(), name="login"),
    path("me", ProfileView.as_view(), name="profile"),
    path("patients", PatientListCreateView.as_view(), name="patients"),
    path("patients/<int:pk>", PatientDetailView.as_view(), name="patient-detail"),
    path("patient/<uuid:token>", PatientByTokenView.as_view(), name="patient-by-token"),
    path("records", MedicalRecordListCreateView.as_view(), name="records"),
    path("patient-notes", PatientNoteListCreateView.as_view(), name="patient-notes"),
    path("analytics/diseases", DiseaseAnalyticsView.as_view(), name="analytics-diseases"),
    path("analytics/locations", LocationAnalyticsView.as_view(), name="analytics-locations"),
    path("analytics/predictions", PredictionView.as_view(), name="analytics-predictions"),
]