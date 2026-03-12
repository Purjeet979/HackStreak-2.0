from django.contrib import admin

from .models import DiseaseAnalytics, Doctor, MedicalRecord, Patient, User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("username", "email", "role", "is_staff")
    list_filter = ("role", "is_staff")
    search_fields = ("username", "email", "first_name", "last_name")


@admin.register(Patient)
class PatientAdmin(admin.ModelAdmin):
    list_display = ("name", "location", "blood_group", "qr_token")
    search_fields = ("name", "location", "qr_token")


@admin.register(Doctor)
class DoctorAdmin(admin.ModelAdmin):
    list_display = ("name", "hospital", "specialization")
    search_fields = ("name", "hospital", "specialization")


@admin.register(MedicalRecord)
class MedicalRecordAdmin(admin.ModelAdmin):
    list_display = ("patient", "doctor", "diagnosis", "visit_date")
    list_filter = ("visit_date",)
    search_fields = ("patient__name", "doctor__user__first_name", "diagnosis")


@admin.register(DiseaseAnalytics)
class DiseaseAnalyticsAdmin(admin.ModelAdmin):
    list_display = ("disease", "location", "date", "case_count")
    list_filter = ("disease", "location", "date")
    search_fields = ("disease", "location")