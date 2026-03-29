# api/auth_views.py
from rest_framework.views import APIView
import rest_framework.response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from django.contrib.auth.models import User
from django.contrib.auth import authenticate

import uuid


class RegisterView(APIView):
    """
    POST /api/auth/register/
    Crée un compte utilisateur Django (pour l'authentification JWT).
    Body: { "username": "...", "email": "...", "password": "...", "full_name": "..." }
    """
    permission_classes = [AllowAny]

    def post(self, request):
        username  = request.data.get('username', '').strip()
        email     = request.data.get('email', '').strip()
        password  = request.data.get('password', '').strip()
        full_name = request.data.get('full_name', '').strip()

        # Validation
        errors = {}
        if not username:
            errors['username'] = ['Ce champ est requis.']
        if not email:
            errors['email'] = ['Ce champ est requis.']
        if not password:
            errors['password'] = ['Ce champ est requis.']
        if len(password) < 6:
            errors['password'] = ['Le mot de passe doit contenir au moins 6 caractères.']
        if errors:
            return rest_framework.response.Response(errors, status=status.HTTP_400_BAD_REQUEST)

        # Vérifier si l'username existe déjà
        if User.objects.filter(username=username).exists():
            return rest_framework.response.Response(
                {'username': ['Ce nom d\'utilisateur est déjà pris.']},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Vérifier si l'email existe déjà
        if User.objects.filter(email=email).exists():
            return rest_framework.response.Response(
                {'email': ['Cet email est déjà utilisé.']},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Créer l'utilisateur Django
        first_name, *last_parts = full_name.split(' ') if full_name else ('', [])
        last_name = ' '.join(last_parts)

        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            first_name=first_name,
            last_name=last_name,
        )

        # Générer les tokens JWT
        refresh = RefreshToken.for_user(user)

        return rest_framework.response.Response({
            'message': 'Compte créé avec succès.',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'full_name': full_name,
            },
            'tokens': {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
            }
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """
    POST /api/auth/login/
    Body: { "username": "...", "password": "..." }
    Retourne access + refresh tokens.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username', '').strip()
        password = request.data.get('password', '').strip()

        if not username or not password:
            return rest_framework.response.Response(
                {'error': 'Username et mot de passe sont requis.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = authenticate(username=username, password=password)

        if user is None:
            return rest_framework.response.Response(
                {'error': 'Identifiants incorrects.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.is_active:
            return rest_framework.response.Response(
                {'error': 'Ce compte est désactivé.'},
                status=status.HTTP_403_FORBIDDEN
            )

        refresh = RefreshToken.for_user(user)

        return rest_framework.response.Response({
            'message': 'Connexion réussie.',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'full_name': f"{user.first_name} {user.last_name}".strip(),
            },
            'tokens': {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
            }
        }, status=status.HTTP_200_OK)


class LogoutView(APIView):
    """
    POST /api/auth/logout/
    Header: Authorization: Bearer <access_token>
    Body: { "refresh": "<refresh_token>" }
    Blackliste le refresh token.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return rest_framework.response.Response(
                {'error': 'Refresh token requis.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
            return rest_framework.response.Response(
                {'message': 'Déconnexion réussie.'},
                status=status.HTTP_200_OK
            )
        except TokenError:
            return rest_framework.response.Response(
                {'error': 'Token invalide ou déjà expiré.'},
                status=status.HTTP_400_BAD_REQUEST
            )


class RefreshTokenView(APIView):
    """
    POST /api/auth/refresh/
    Body: { "refresh": "<refresh_token>" }
    Retourne un nouvel access token.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return rest_framework.response.Response(
                {'error': 'Refresh token requis.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        try:
            token = RefreshToken(refresh_token)
            return rest_framework.response.Response({
                'access': str(token.access_token),
            }, status=status.HTTP_200_OK)
        except TokenError:
            return rest_framework.response.Response(
                {'error': 'Refresh token invalide ou expiré. Veuillez vous reconnecter.'},
                status=status.HTTP_401_UNAUTHORIZED
            )


class MeView(APIView):
    """
    GET /api/auth/me/
    Header: Authorization: Bearer <access_token>
    Retourne les infos de l'utilisateur connecté.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        return rest_framework.response.Response({
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'full_name': f"{user.first_name} {user.last_name}".strip(),
            'is_staff': user.is_staff,
            'date_joined': user.date_joined,
        })