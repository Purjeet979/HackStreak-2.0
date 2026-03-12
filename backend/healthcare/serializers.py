from django.contrib.auth import authenticate
from rest_framework import serializers
from rest_framework.authtoken.models import Token

from .models import DiseaseAnalytics, Doctor, MedicalRecord, Patient, PatientNote, User
from .services import build_qr_payload, create_qr_code_data_uri


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name", "role"]


class DoctorSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    name = serializers.CharField(source="name", read_only=True)

    class Meta:
        model = Doctor
        fields = ["id", "name", "hospital", "specialization", "user"]


class PatientSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    qr_url = serializers.SerializerMethodField()
    qr_code_image = serializers.SerializerMethodField()

    class Meta:
        model = Patient
        fields = [
            "id",
            "user",
            "name",
            "age",
            "gender",
            "location",
            "blood_group",
            "allergies",
            "disease_history",
            "emergency_contact",
            "qr_token",
            "qr_url",
            "qr_code_image",
            "created_at",
        ]
        read_only_fields = ["qr_token", "created_at", "qr_url", "qr_code_image"]

    def get_qr_url(self, obj):
        request = self.context.get("request")
        if not request:
            return None
        return build_qr_payload(request.build_absolute_uri("/"), obj)

    def get_qr_code_image(self, obj):
        request = self.context.get("request")
        if not request:
            return None
        payload = build_qr_payload(request.build_absolute_uri("/"), obj)
        return create_qr_code_data_uri(payload)


class PatientSelfUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Patient
        fields = ["location", "allergies", "disease_history", "emergency_contact"]


class MedicalRecordSerializer(serializers.ModelSerializer):
    doctor_name = serializers.CharField(source="doctor.name", read_only=True)

    class Meta:
        model = MedicalRecord
        fields = [
            "id",
            "patient",
            "doctor",
            "doctor_name",
            "diagnosis",
            "prescription",
            "treatment_notes",
            "visit_date",
            "created_at",
        ]
        read_only_fields = ["doctor", "created_at"]


class PatientNoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = PatientNote
        fields = ["id", "patient", "diagnosis", "prescription", "note", "logged_date", "created_at"]
        read_only_fields = ["patient", "created_at"]


class DiseaseAnalyticsSerializer(serializers.ModelSerializer):
    class Meta:
        model = DiseaseAnalytics
        fields = ["id", "disease", "location", "date", "case_count"]


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(required=False, allow_blank=True)
    last_name = serializers.CharField(required=False, allow_blank=True)
    role = serializers.ChoiceField(choices=User.Roles.choices)
    hospital = serializers.CharField(required=False, allow_blank=True)
    specialization = serializers.CharField(required=False, allow_blank=True)
    patient_profile = serializers.DictField(required=False)

    def create(self, validated_data):
        patient_profile = validated_data.pop("patient_profile", None)
        hospital = validated_data.pop("hospital", "")
        specialization = validated_data.pop("specialization", "")
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)

        if user.role == User.Roles.DOCTOR:
            Doctor.objects.create(user=user, hospital=hospital, specialization=specialization)

        if user.role == User.Roles.PATIENT and patient_profile:
            Patient.objects.create(user=user, **patient_profile)

        Token.objects.get_or_create(user=user)
        return user


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = authenticate(username=attrs.get("username"), password=attrs.get("password"))
        if not user:
            raise serializers.ValidationError("Invalid username or password.")
        attrs["user"] = user
        return attrs