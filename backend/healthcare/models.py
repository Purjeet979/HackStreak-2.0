import uuid

from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone


class User(AbstractUser):
    class Roles(models.TextChoices):
        ADMIN = "admin", "Admin"
        DOCTOR = "doctor", "Doctor"
        PATIENT = "patient", "Patient"

    role = models.CharField(max_length=20, choices=Roles.choices, default=Roles.PATIENT)


class Patient(models.Model):
    user = models.OneToOneField(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="patient_profile")
    name = models.CharField(max_length=255)
    age = models.PositiveIntegerField()
    gender = models.CharField(max_length=50)
    location = models.CharField(max_length=255)
    blood_group = models.CharField(max_length=10)
    allergies = models.TextField(blank=True)
    disease_history = models.TextField(blank=True)
    emergency_contact = models.CharField(max_length=255, blank=True)
    qr_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Doctor(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="doctor_profile")
    hospital = models.CharField(max_length=255)
    specialization = models.CharField(max_length=255)

    class Meta:
        ordering = ["user__first_name", "user__last_name", "user__username"]

    @property
    def name(self):
        full_name = self.user.get_full_name().strip()
        return full_name or self.user.username

    def __str__(self):
        return self.name


class MedicalRecord(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="records")
    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE, related_name="records")
    diagnosis = models.CharField(max_length=255)
    prescription = models.TextField()
    treatment_notes = models.TextField(blank=True)
    visit_date = models.DateField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-visit_date", "-created_at"]

    def __str__(self):
        return f"{self.patient.name} - {self.diagnosis}"


class PatientNote(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="patient_notes")
    diagnosis = models.CharField(max_length=255)
    prescription = models.TextField(blank=True)
    note = models.TextField(blank=True)
    logged_date = models.DateField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-logged_date", "-created_at"]

    def __str__(self):
        return f"{self.patient.name} - self note - {self.diagnosis}"


class DiseaseAnalytics(models.Model):
    disease = models.CharField(max_length=255)
    location = models.CharField(max_length=255)
    date = models.DateField()
    case_count = models.PositiveIntegerField(default=0)

    class Meta:
        unique_together = ("disease", "location", "date")
        ordering = ["-date", "disease", "location"]

    def __str__(self):
        return f"{self.disease} - {self.location} - {self.date}"