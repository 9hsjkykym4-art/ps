from django.urls import path
from . import views

urlpatterns = [
    path('spaces/', views.ParkingSpacesView.as_view()),
    path('upload/', views.UploadVideoView.as_view()),
    path('exit/', views.ExitVehicleView.as_view()),
    path('invoice/', views.GenerateInvoiceView.as_view()),
    path('access/', views.CheckAccessView.as_view()),
    path('access/logs/', views.AccessLogsView.as_view()),
    path('whitelist/', views.WhitelistView.as_view()),
    path('whitelist/<int:pk>/', views.WhitelistDetailView.as_view()),
    path('sessions/active/', views.ActiveSessionsView.as_view()),
    path('sessions/history/', views.SessionHistoryView.as_view()),
]
