#!/usr/bin/env python
"""Django's command-line utility for administrative tasks."""
import os
import sys


def main():
    """Run administrative tasks."""
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc
    execute_from_command_line(sys.argv)
    # from django.contrib.auth.models import User
    # from api.models import Users
    # import uuid
    # from datetime import datetime

    # # Récupérer l'admin que vous venez de créer
    # django_admin = User.objects.get(username="emine")
    # print(f"Admin Django trouvé: {django_admin.username}, email: {django_admin.email}")
    # # Le créer dans Cassandra pour éviter les erreurs de "User not found"
    # Users.create(
    # user_id=uuid.uuid4(),
    # cin=django_admin.username,
    # email=django_admin.email,
    # phone_number="32052826",
    # password=django_admin.password, # Utilise le hash déjà généré par Django
    # created_at=datetime.now()
    # )


if __name__ == '__main__':
    main()
