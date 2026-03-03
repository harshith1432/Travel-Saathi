# Travel Saathi - Full Technical Documentation 📄

## 1. Introduction
Travel Saathi is a platforms that solves the isolation of solo traveling by matching people on the same route. This document provides a deep dive into the system architecture, features, and implementation details.

## 2. System Architecture
The application follows a standard **Client-Server architecture**.

-   **Frontend**: A Single Page Application (SPA) built with Vanilla JavaScript using a custom router in `app.js`. It communicates with the backend via a RESTful API.
-   **Backend**: A Flask-based REST API that handles business logic, authentication, and database interactions.
-   **Database**: Managed by SQLAlchemy ORM, ensuring data persistence for users, trips, matches, and messages.

## 3. Core Modules

### 👤 User Management
-   **Data Model**: Stores user identity, contact info (`phone`, `address`), and social attributes (`bio`, `trust_score`).
-   **Auth**: Implements `flask_jwt_extended` for stateless authentication. Passwords are securely hashed using `werkzeug.security`.

### 🗺️ Trip Management
-   **Posting**: Users can create trips with specific dates, modes of transport, and routes.
-   **Discovery**: A searching engine that filters trips based on the "From" and "To" locations.
-   **Routes**: Each trip is visually represented on the frontend with the full route clearly displayed.

### 💬 Messaging & Social
-   **Chat System**: A dedicated messaging module that activates once a travel request is "accepted".
-   **Polling**: The frontend uses an efficient polling mechanism (3-second intervals) to simulate real-time message updates while a chat is open.
-   **Security**: Messages are strictly restricted to users with direct, accepted travel matches.

### 🔔 Notifications
-   **Requests**: When a user clicks "Request" on an Explore card, a pending `Match` is created.
-   **Handling**: Trip owners can "Accept" or "Decline" these requests. Acceptance triggers the chat system and redirects the owner to the chat tab.

## 4. Database Schema
-   **Users**: Base information and reputation scores.
-   **Trips**: Details of travel plans.
-   **Matches**: Tracks the relationship between a requester and a trip owner.
-   **Messages**: Stores the conversation history between travelers.

## 5. UI/UX Design
The app uses a **Premium Aesthetics** philosophy:
-   **Typography**: Uses Google Fonts for a modern look.
-   **Color Palette**: Vibrant reds (`#FF4B2B`, `#FF416C`) for primary actions and soft grays for background components.
-   **Transitions**: Smooth UI transitions when switching between Dashboard, Explore, and Chat views.

## 6. Maintenance & Scalability
-   **Migrations**: Uses `Flask-Migrate` to manage database schema updates.
-   **Modularity**: Backend is split into blueprints (`auth.py`, `trips.py`, `chat.py`) for easy extensibility.

---
*Documentation generated on March 3, 2026.*
