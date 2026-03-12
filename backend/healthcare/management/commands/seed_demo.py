from datetime import date, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from rest_framework.authtoken.models import Token

from healthcare.models import DiseaseAnalytics, Doctor, MedicalRecord, Patient, User
from healthcare.services import update_disease_analytics


class Command(BaseCommand):
    help = "Seed a demo dataset with users, patients, records, and analytics."

    @transaction.atomic
    def handle(self, *args, **options):
        admin_user, _ = User.objects.get_or_create(
            username="admin.command",
            defaults={
                "email": "admin@healthgrid.local",
                "first_name": "Asha",
                "last_name": "Admin",
                "role": User.Roles.ADMIN,
                "is_staff": True,
                "is_superuser": True,
            },
        )
        admin_user.set_password("Health@123")
        admin_user.save()
        Token.objects.get_or_create(user=admin_user)

        doctor_user, _ = User.objects.get_or_create(
            username="doctor.mumbai",
            defaults={
                "email": "doctor@healthgrid.local",
                "first_name": "Riya",
                "last_name": "Shah",
                "role": User.Roles.DOCTOR,
            },
        )
        doctor_user.set_password("Health@123")
        doctor_user.save()
        doctor_profile, _ = Doctor.objects.get_or_create(
            user=doctor_user,
            defaults={
                "hospital": "CityCare Hospital",
                "specialization": "Internal Medicine",
            },
        )
        Token.objects.get_or_create(user=doctor_user)

        patient_user, _ = User.objects.get_or_create(
            username="patient.aarav",
            defaults={
                "email": "patient@healthgrid.local",
                "first_name": "Aarav",
                "last_name": "Mehta",
                "role": User.Roles.PATIENT,
            },
        )
        patient_user.set_password("Health@123")
        patient_user.save()
        Token.objects.get_or_create(user=patient_user)

        patient_profile, _ = Patient.objects.get_or_create(
            user=patient_user,
            defaults={
                "name": "Aarav Mehta",
                "age": 32,
                "gender": "Male",
                "location": "Mumbai",
                "blood_group": "B+",
                "allergies": "Penicillin",
                "disease_history": "Asthma",
                "emergency_contact": "+91 98765 43210",
            },
        )

        DiseaseAnalytics.objects.all().delete()
        MedicalRecord.objects.filter(patient=patient_profile).delete()

        sample_visits = [
            {
                "diagnosis": "Dengue",
                "prescription": "Hydration, platelet monitoring, paracetamol",
                "treatment_notes": "Observed fever trend and recovery instructions.",
                "visit_date": date.today() - timedelta(days=6),
            },
            {
                "diagnosis": "Dengue",
                "prescription": "Follow-up blood count, oral fluids",
                "treatment_notes": "Stable recovery with improving appetite.",
                "visit_date": date.today() - timedelta(days=3),
            },
            {
                "diagnosis": "Viral Fever",
                "prescription": "Rest, antipyretics, home observation",
                "treatment_notes": "No respiratory distress noted.",
                "visit_date": date.today() - timedelta(days=1),
            },
        ]

        for visit in sample_visits:
            record = MedicalRecord.objects.create(
                patient=patient_profile,
                doctor=doctor_profile,
                diagnosis=visit["diagnosis"],
                prescription=visit["prescription"],
                treatment_notes=visit["treatment_notes"],
                visit_date=visit["visit_date"],
            )
            update_disease_analytics(record.patient.location, record.diagnosis, record.visit_date)

        for offset, cases in enumerate([8, 11, 14, 18, 24]):
            DiseaseAnalytics.objects.update_or_create(
                disease="Dengue",
                location="Mumbai",
                date=date.today() - timedelta(days=offset),
                defaults={"case_count": cases},
            )

        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully."))
        self.stdout.write("Admin: admin.command / Health@123")
        self.stdout.write("Doctor: doctor.mumbai / Health@123")
        self.stdout.write("Patient: patient.aarav / Health@123")