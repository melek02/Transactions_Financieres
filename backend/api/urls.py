# api/urls.py
from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import UserViewSet, AccountViewSet, TransactionViewSet, DailySummaryViewSet
from .auth_views import RegisterView, LoginView, LogoutView, RefreshTokenView, MeView

router = DefaultRouter()
router.register(r'users',         UserViewSet,         basename='user')
router.register(r'accounts',      AccountViewSet,      basename='account')
router.register(r'transactions',  TransactionViewSet,  basename='transaction')
router.register(r'daily-summary', DailySummaryViewSet, basename='dailysummary')

urlpatterns = [
    path('auth/register/', RegisterView.as_view(),     name='auth-register'),
    path('auth/login/',    LoginView.as_view(),        name='auth-login'),
    path('auth/logout/',   LogoutView.as_view(),       name='auth-logout'),
    path('auth/refresh/',  RefreshTokenView.as_view(), name='auth-refresh'),
    path('auth/me/',       MeView.as_view(),           name='auth-me'),
    path('', include(router.urls)),
]