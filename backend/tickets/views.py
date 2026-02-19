import os
import json

from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Count, Avg
from django.db.models.functions import TruncDate

from openai import OpenAI

from .models import Ticket
from .serializers import TicketSerializer


# ===============================
# LIST + CREATE
# ===============================
class TicketCreateView(generics.ListCreateAPIView):
    queryset = Ticket.objects.all()
    serializer_class = TicketSerializer


# ===============================
# LIST WITH FILTERS + SEARCH
# ===============================
class TicketListView(generics.ListAPIView):
    serializer_class = TicketSerializer

    def get_queryset(self):
        queryset = Ticket.objects.all().order_by('-created_at')

        category = self.request.query_params.get('category')
        priority = self.request.query_params.get('priority')
        status_param = self.request.query_params.get('status')
        search = self.request.query_params.get('search')

        if category:
            queryset = queryset.filter(category=category)

        if priority:
            queryset = queryset.filter(priority=priority)

        if status_param:
            queryset = queryset.filter(status=status_param)

        if search:
            queryset = queryset.filter(
                title__icontains=search
            ) | queryset.filter(
                description__icontains=search
            )

        return queryset


# ===============================
# UPDATE (PATCH)
# ===============================
class TicketUpdateView(generics.UpdateAPIView):
    queryset = Ticket.objects.all()
    serializer_class = TicketSerializer


# ===============================
# STATS ENDPOINT (DB AGGREGATION)
# ===============================
class TicketStatsView(APIView):

    def get(self, request):

        total_tickets = Ticket.objects.count()
        open_tickets = Ticket.objects.filter(status='open').count()

        # Average tickets per day (database-level aggregation)
        daily_counts = (
            Ticket.objects
            .annotate(date=TruncDate('created_at'))
            .values('date')
            .annotate(count=Count('id'))
        )

        avg_tickets_per_day = daily_counts.aggregate(
            avg=Avg('count')
        )['avg'] or 0

        # Priority breakdown
        priority_data = (
            Ticket.objects
            .values('priority')
            .annotate(count=Count('id'))
        )

        priority_breakdown = {
            item['priority']: item['count']
            for item in priority_data
        }

        # Category breakdown
        category_data = (
            Ticket.objects
            .values('category')
            .annotate(count=Count('id'))
        )

        category_breakdown = {
            item['category']: item['count']
            for item in category_data
        }

        return Response({
            "total_tickets": total_tickets,
            "open_tickets": open_tickets,
            "avg_tickets_per_day": avg_tickets_per_day,
            "priority_breakdown": priority_breakdown,
            "category_breakdown": category_breakdown
        })


# ===============================
# LLM CLASSIFY ENDPOINT
# ===============================
class TicketClassifyView(APIView):

    def post(self, request):
        description = request.data.get("description")

        if not description:
            return Response(
                {"error": "Description is required"},
                status=400
            )

        try:
            api_key = os.environ.get("OPENAI_API_KEY")

            if not api_key:
                return Response({
                    "suggested_category": None,
                    "suggested_priority": None
                })

            client = OpenAI(api_key=api_key)

            prompt = f"""
You are a support ticket classifier.

Categories:
billing, technical, account, general

Priorities:
low, medium, high, critical

Analyze the following description and return ONLY valid JSON:

{{
  "suggested_category": "...",
  "suggested_priority": "..."
}}

Description:
{description}
"""

            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "user", "content": prompt}
                ],
                temperature=0
            )

            content = response.choices[0].message.content.strip()

            result = json.loads(content)

            return Response(result)

        except Exception:
            # Graceful failure handling
            return Response({
                "suggested_category": None,
                "suggested_priority": None
            })
