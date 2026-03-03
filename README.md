# EduSphere AI - Learning Management System

## 🎯 Overview
EduSphere AI is a next-generation SaaS Learning Management System with AI-powered personalization, automated compliance, and multi-tenant architecture designed to handle 10,000+ concurrent users.

## 🏗️ Architecture
```
edusphere-ai/
├── backend/              # NestJS + TypeScript API Server
│   ├── src/
│   │   ├── modules/      # Feature modules
│   │   │   ├── auth/     # Authentication & SSO
│   │   │   ├── users/    # User management
│   │   │   ├── courses/  # Course management
│   │   │   ├── content/  # Content delivery
│   │   │   ├── assessments/ # Quizzes & grading
│   │   │   ├── analytics/   # Dashboards & reports
│   │   │   ├── notifications/ # Email/SMS/Push
│   │   │   ├── ai/       # AI recommendation engine
│   │   │   ├── compliance/ # Accreditation automation
│   │   │   └── tenants/  # Multi-tenant management
│   │   ├── common/       # Shared utilities, guards, pipes
│   │   ├── config/       # App configuration
│   │   └── database/     # Database migrations & seeds
│   └── test/
├── frontend/             # React + TypeScript + Vite
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── pages/        # Page-level components
│   │   ├── hooks/        # Custom React hooks
│   │   ├── services/     # API service layer
│   │   ├── store/        # Redux store
│   │   └── utils/        # Utility functions
│   └── public/
├── ai-service/           # Python ML/AI microservice
├── infrastructure/       # Docker, K8s, Terraform
└── docs/                 # Documentation
```

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js 18+, NestJS, TypeScript |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS |
| **Database** | PostgreSQL 15 + Redis 7 |
| **AI/ML** | Python 3.11, scikit-learn, spaCy |
| **Infrastructure** | Docker, Docker Compose, Nginx |
| **Auth** | JWT + OAuth 2.0 + Passport.js |
| **Storage** | Local / AWS S3 (configurable) |
| **Real-time** | WebSocket (Socket.IO) |
| **Monitoring** | Prometheus + Grafana |

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- Python 3.11+ (for AI service)
- Docker & Docker Compose (optional)

### Option 1: Docker (Recommended)
```bash
docker-compose up -d
```

### Option 2: Manual Setup
```bash
# Backend
cd backend
cp .env.example .env
npm install
npm run migration:run
npm run seed
npm run start:dev

# Frontend
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Default Credentials
- **Admin**: admin@edusphere.ai / Admin@123
- **Instructor**: instructor@edusphere.ai / Instructor@123
- **Student**: student@edusphere.ai / Student@123

## 📋 Key Features
- Multi-tenant SaaS architecture
- AI-powered personalized learning paths
- Role-based access (Admin, Instructor, Student, Staff)
- Course builder with multimedia support
- Assessment engine with auto-grading
- Real-time analytics & dashboards
- Compliance & accreditation automation
- Cross-institution collaboration
- Career intelligence engine
- Mobile-responsive design
- Offline content access
- Notification system (Email, SMS, Push)

## 📄 License
Proprietary - EduSphere AI © 2026
