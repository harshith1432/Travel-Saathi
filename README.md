# Travel Saathi 🌍

[![CI](https://github.com/harshith1432/Travel-Saathi/actions/workflows/ci.yml/badge.svg)](https://github.com/harshith1432/Travel-Saathi/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) ![Python](https://img.shields.io/badge/python-3.12-blue.svg)

**Travel Saathi** is a modern, full-stack travel companion application designed to connect solo travelers. Whether you're planning a trip or looking for someone to join your journey, Travel Saathi makes it safe, social, and seamless.

## ✨ Key Features

-   **User Authentication**: Secure signup and login system with JWT protection.
-   **Advanced Profiles**: Customize your profile with a bio, phone number, address, verified status, and trust scores.
-   **Trip Discovery**: Search for trips by route (From -> To) and travel mode (Bus, Train, Car, Flight).
-   **Real-time Chat**: message accepted travel companions instantly to coordinate your journey.
-   **Travel Requests**: Send and receive join requests for posted trips.
-   **Notification System**: Get alerted when someone wants to join your trip.

## 🚀 Tech Stack

-   **Backend**: Python (Flask), Flask-SQLAlchemy, Flask-JWT-Extended, Flask-Migrate.
-   **Frontend**: Vanilla JavaScript, HTML5, CSS3 (Rich, Premium UI with a responsive design).
-   **Database**: PostgreSQL / SQLite (via SQLAlchemy).

## 🛠️ Getting Started

### Prerequisites
- Python 3.8+
- Node.js (Optional, for front-end management)

### Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/harshith1432/Travel-Saathi.git
    cd Travel-Saathi
    ```

2.  **Set up the environment**:
    Create a `.env` file in the root directory:
    ```env
    DATABASE_URL=your_database_url
    JWT_SECRET_KEY=your_jwt_secret
    SECRET_KEY=your_flask_secret
    ```

3.  **Install dependencies**:
    ```bash
    pip install -r backend/requirements.txt
    ```

4.  **Run the application**:
    ```bash
    python -m backend.app
    ```
    Access the app at `http://localhost:5000`

---

Built with ❤️ for solo travelers everywhere.
