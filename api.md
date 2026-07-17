Client Negotiation Practice Agent - API Documentation
This backend is built with FastAPI. It exposes endpoints to check health status and interact with the negotiation practice agent.

Base URL
Local Development: http://localhost:8000 or http://127.0.0.1:8000
Interactive Documentation
FastAPI automatically generates interactive API documentation. You can view it directly in your browser:

Swagger UI: http://localhost:8000/docs (Allows executing endpoints directly)
ReDoc: http://localhost:8000/redoc
Endpoints
1. Health Check
Checks the server health status and displays whether the PostgreSQL memory checkpointer is active or using the in-memory fallback.

Method: GET
Path: /health
Content-Type: application/json
Responses:
200 OK
json

{
  "status": "healthy",
  "checkpointer_fallback_active": false,
  "configured_storage": "PostgreSQL"
}
2. Chat with Negotiation Agent
Sends a message to the negotiation practice agent. Conversation memory is maintained automatically per thread_id.

Method: POST

Path: /api/chat

Content-Type: application/json

Request Body:

thread_id (string, required): A unique session identifier (e.g., UUID or user ID) used to maintain the conversation thread history.
message (string, required): The user's message/negotiation offer.
Example Request:

json

{
  "thread_id": "negotiation-session-001",
  "message": "Hi John, I can deliver the mobile app in 3 months for $50,000. Let's discuss."
}
Responses:

200 OK
Returns the client agent's response.
json

{
  "response": "Hi. A 3-month timeline sounds reasonable, but $50,000 is a bit tight for our budget. Can you do it for $42,000, or perhaps include 3 months of post-launch support?"
}
422 Unprocessable Entity
Request validation failed (e.g. missing thread_id or message).
500 Internal Server Error
Server error or third-party API error (e.g. OpenAI key failure).