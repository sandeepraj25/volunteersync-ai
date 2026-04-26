# 🚀 VolunteerSync AI  
### Smart Volunteer Coordination Platform for NGOs

![Build](https://img.shields.io/badge/build-passing-brightgreen)
![React](https://img.shields.io/badge/frontend-React-blue)
![Node.js](https://img.shields.io/badge/backend-Node.js-green)
![MongoDB](https://img.shields.io/badge/database-MongoDB-darkgreen)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

VolunteerSync AI is a full-stack web application designed to help NGOs efficiently manage and allocate volunteers using an intelligent matching system. It reduces manual coordination effort and ensures the right volunteers are assigned to the right tasks.

---

## ✨ Features

### 🧑‍🤝‍🧑 Volunteer Management
- Volunteer registration with skills, availability, city, and preferences
- Personalized dashboard with recommended tasks
- Apply to tasks and track status (Pending → Matched → Assigned)

### 🏢 NGO Dashboard
- Create, edit, and delete tasks
- View applications and assign volunteers
- Task prioritization using dynamic scoring system

### 🤖 AI-Powered Matching
- Hybrid recommendation system:
  - Rule-based scoring (skills, location, availability, cause)
  - Optional AI-based semantic matching (OpenAI embeddings)
- Match score out of 100 for transparency

### 📊 Advanced Analytics
- Total volunteers & tasks overview
- City-wise volunteer distribution
- Task category insights
- High urgency tracking

### 💬 AI Chatbot Assistant
- Ask questions like:
  - “Show high urgency tasks”
  - “Which city has shortage?”
  - “Best volunteers for a task”
- Works with OpenAI API or fallback logic

### ⚡ Real-time Updates
- Live notifications using WebSockets (Socket.io)
- Instant updates for applications and task changes

---

## 🛠️ Tech Stack

### Frontend
- React (Vite)
- Tailwind CSS
- Recharts

### Backend
- Node.js
- Express.js
- MongoDB (Mongoose)

### Other
- JWT Authentication
- Socket.io (real-time)
- OpenAI API (optional AI features)

---

## 🧠 Matching Algorithm

Score (out of 100):

- Skills Match → 50 points  
- Location Match → 20 points  
- Availability Match → 20 points  
- Cause Match → 10 points  

Optional AI enhancement:
- Semantic similarity using embeddings

---

## ⚙️ Setup Instructions

### 1. Clone the repository

```bash
git clone https://github.com/sandeepraj25/volunteersync-ai.git
cd volunteersync-ai
