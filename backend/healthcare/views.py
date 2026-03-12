from django.db.models import Sum
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import DiseaseAnalytics, Doctor, MedicalRecord, Patient, PatientNote
from .permissions import IsAdminOrDoctorRole, IsAdminRole, IsPatientRole
from .serializers import (
    DiseaseAnalyticsSerializer,
    LoginSerializer,
    MedicalRecordSerializer,
    PatientNoteSerializer,
    PatientSerializer,
    PatientSelfUpdateSerializer,
    RegisterSerializer,
    UserSerializer,
)
from .services import generate_outbreak_predictions, update_disease_analytics


LOCATION_COORDINATES = {
    "mumbai": {"lat": 19.076, "lng": 72.8777},
    "delhi": {"lat": 28.6139, "lng": 77.209},
    "bengaluru": {"lat": 12.9716, "lng": 77.5946},
    "chennai": {"lat": 13.0827, "lng": 80.2707},
    "hyderabad": {"lat": 17.385, "lng": 78.4867},
    "pune": {"lat": 18.5204, "lng": 73.8567},
}


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {
                "token": token.key,
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "user": UserSerializer(user).data})


class ProfileView(APIView):
    def get(self, request):
        payload = {"user": UserSerializer(request.user).data}
        if hasattr(request.user, "doctor_profile"):
            payload["doctor_profile"] = {
                "id": request.user.doctor_profile.id,
                "hospital": request.user.doctor_profile.hospital,
                "specialization": request.user.doctor_profile.specialization,
            }
        if hasattr(request.user, "patient_profile"):
            payload["patient_profile"] = PatientSerializer(request.user.patient_profile, context={"request": request}).data
        return Response(payload)


class PatientListCreateView(generics.ListCreateAPIView):
    serializer_class = PatientSerializer

    def get_queryset(self):
        queryset = Patient.objects.select_related("user").all()
        if self.request.user.role == "patient" and hasattr(self.request.user, "patient_profile"):
            return queryset.filter(id=self.request.user.patient_profile.id)
        return queryset

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdminOrDoctorRole()]
        return [permissions.IsAuthenticated()]


class PatientDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = PatientSerializer

    def get_permissions(self):
        return [permissions.IsAuthenticated()]

    def get_serializer_class(self):
        if self.request.method in {"PUT", "PATCH"} and self.request.user.role == "patient":
            return PatientSelfUpdateSerializer
        return PatientSerializer

    def get_queryset(self):
        queryset = Patient.objects.select_related("user").all()
        if self.request.user.role == "patient" and hasattr(self.request.user, "patient_profile"):
            return queryset.filter(id=self.request.user.patient_profile.id)
        return queryset


class PatientByTokenView(APIView):
    permission_classes = [IsAdminOrDoctorRole]

    def get(self, request, token):
        patient = get_object_or_404(Patient.objects.select_related("user"), qr_token=token)
        records = MedicalRecord.objects.filter(patient=patient).select_related("doctor__user")
        return Response(
            {
                "patient": PatientSerializer(patient, context={"request": request}).data,
                "records": MedicalRecordSerializer(records, many=True).data,
                "emergency": {
                    "blood_group": patient.blood_group,
                    "allergies": patient.allergies,
                    "chronic_diseases": patient.disease_history,
                    "emergency_contact": patient.emergency_contact,
                },
            }
        )


class MedicalRecordListCreateView(generics.ListCreateAPIView):
    serializer_class = MedicalRecordSerializer

    def get_queryset(self):
        queryset = MedicalRecord.objects.select_related("patient", "doctor__user").all()
        patient_id = self.request.query_params.get("patient_id")
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        if self.request.user.role == "patient" and hasattr(self.request.user, "patient_profile"):
            queryset = queryset.filter(patient=self.request.user.patient_profile)
        return queryset

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdminOrDoctorRole()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        if self.request.user.role == "doctor":
            doctor = self.request.user.doctor_profile
        else:
            doctor = Doctor.objects.get(id=self.request.data.get("doctor"))
        record = serializer.save(doctor=doctor)
        update_disease_analytics(record.patient.location, record.diagnosis, record.visit_date)


class PatientNoteListCreateView(generics.ListCreateAPIView):
    serializer_class = PatientNoteSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsPatientRole()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        queryset = PatientNote.objects.select_related("patient").all()
        if self.request.user.role == "patient" and hasattr(self.request.user, "patient_profile"):
            return queryset.filter(patient=self.request.user.patient_profile)

        patient_id = self.request.query_params.get("patient_id")
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        return queryset

    def perform_create(self, serializer):
        if not hasattr(self.request.user, "patient_profile"):
            raise PermissionDenied("Patient profile not found.")
        serializer.save(patient=self.request.user.patient_profile)


class DiseaseAnalyticsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        queryset = DiseaseAnalytics.objects.all()
        disease = request.query_params.get("disease")
        location = request.query_params.get("location")
        if disease:
            queryset = queryset.filter(disease__iexact=disease)
        if location:
            queryset = queryset.filter(location__iexact=location)

        trends = (
            queryset.values("date", "disease", "location")
            .annotate(total_cases=Sum("case_count"))
            .order_by("date")
        )
        totals = (
            queryset.values("disease")
            .annotate(total_cases=Sum("case_count"))
            .order_by("-total_cases")
        )
        return Response(
            {
                "summary": list(totals),
                "timeseries": list(trends),
                "raw": DiseaseAnalyticsSerializer(queryset, many=True).data,
            }
        )


class LocationAnalyticsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        location_rows = (
            DiseaseAnalytics.objects.values("location")
            .annotate(total_cases=Sum("case_count"))
            .order_by("-total_cases")
        )
        heatmap_points = []
        for row in location_rows:
            coordinates = LOCATION_COORDINATES.get(row["location"].strip().lower())
            if coordinates:
                heatmap_points.append({**row, **coordinates})
        return Response({"locations": list(location_rows), "heatmap": heatmap_points})


class PredictionView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        queryset = DiseaseAnalytics.objects.all()
        disease = request.query_params.get("disease")
        location = request.query_params.get("location")
        if disease:
            queryset = queryset.filter(disease__iexact=disease)
        if location:
            queryset = queryset.filter(location__iexact=location)
        predictions = generate_outbreak_predictions(queryset)
        return Response({"predictions": predictions})