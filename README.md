# Shields Up - Cybersecurity Awareness Platform

## Project Overview

A comprehensive cybersecurity awareness and education platform developed for the **Shields Up Hackathon** organized by Club Securinets FST. This project addresses the critical need for cybersecurity education and protection through three integrated solutions focused on secure coding practices, phishing detection, and interactive learning.

## About Shields Up Hackathon

**Shields Up** is a cyber awareness hackathon focused on building solutions that protect data. The event took place on February 14-15, 2026, bringing together teams to develop impactful cybersecurity solutions within a 48-hour timeframe.

**Event Partners:**
- Club Securinets FST (Technical Collaboration)
- SoftySkills
- Ostedhy

## Project Components

This repository contains three interconnected modules designed to enhance cybersecurity awareness and provide practical protection tools:

### 1. Antigravity Secure Coding Platform

An interactive educational platform that teaches secure coding practices through hands-on learning and real-time feedback.

**Key Features:**
- Interactive coding environment with security-focused challenges
- Real-time code analysis and vulnerability detection
- Multi-language support (English, French, Arabic)
- Audit logging and security policy engine
- Sandbox execution environment for safe code testing
- User authentication and session management

**Technology Stack:**
- React 18 with TypeScript
- Vite for build tooling
- Supabase for backend services
- Tailwind CSS with shadcn/ui components
- Three.js for interactive visualizations

**Getting Started:**
```bash
cd Antigravity_Secure_Coding
npm install
npm run dev
```

### 2. Phishing Detection System

An AI-powered web application that analyzes URLs in real-time to detect potential phishing websites using machine learning.

**Key Features:**
- Real-time URL analysis with confidence scoring
- Random Forest classifier with 96.43% accuracy
- Comprehensive feature extraction (11 URL characteristics)
- Modern dark-themed interface with glassmorphism design
- Detailed analysis reports with feature breakdown
- Offline capability with no external dependencies

**Technology Stack:**
- Python 3.8+ with Flask framework
- Scikit-learn for machine learning
- Random Forest classification model
- Feature extraction using tldextract

**Getting Started:**
```bash
cd fishing_detection_system_using_AI
pip install -r requirements.txt
python app.py
```
Access the application at `http://127.0.0.1:5001`

**Model Performance:**
- Mean Accuracy: 96.43%
- Cross-validation: 5-fold
- Training Dataset: 420 URLs
- Top Features: URL length (44.39%), Subdomain count (27.94%)

### 3. Cybersecurity Learning Web Application

A Next.js-based web application providing interactive cybersecurity education through various learning modules.

**Key Features:**
- Interactive learning modules and quizzes
- Real-time threat scanning capabilities
- Discussion forums for community engagement
- Interactive map for threat visualization
- User progress tracking and achievements
- Multilingual support

**Technology Stack:**
- Next.js 14 with TypeScript
- Supabase for database and authentication
- Tailwind CSS for styling
- Server-side rendering for optimal performance

**Getting Started:**
```bash
cd web-app
npm install
npm run dev
```
Access the application at `http://localhost:3000`

## Architecture

The platform follows a modular architecture with three independent yet complementary applications:

```
project_hackathon/
├── Antigravity_Secure_Coding/    # Interactive secure coding platform
├── fishing_detection_system_using_AI/  # Phishing detection system
└── web-app/                       # Main educational web application
```

Each module can be deployed independently or integrated as part of a unified cybersecurity awareness ecosystem.

## Installation & Setup

### Prerequisites

- Node.js 18+ and npm
- Python 3.8+
- Git

### Quick Start

1. **Clone the repository:**
```bash
git clone https://github.com/chouaib-saad/project_hackathon.git
cd project_hackathon
```

2. **Set up each module:**

Follow the specific setup instructions in each module's directory:
- `Antigravity_Secure_Coding/README.md`
- `fishing_detection_system_using_AI/README.md`
- `web-app/README.md`

## Use Cases

### For Educators
- Teach secure coding practices through interactive challenges
- Monitor student progress and identify common vulnerabilities
- Provide real-world examples of security threats

### For Organizations
- Employee cybersecurity awareness training
- Phishing simulation and testing
- Security policy enforcement

### For Individuals
- Learn secure coding fundamentals
- Verify suspicious URLs before clicking
- Understand common cyber threats and protection methods

## Security Features

### Antigravity Platform
- Sandboxed code execution environment
- Role-based access control
- Comprehensive audit logging
- Security policy engine
- Agent permission management

### Phishing Detection
- URL structure analysis
- IP address detection
- HTTPS verification
- Domain age checking
- Subdomain analysis

### Web Application
- Secure authentication flow
- Input validation and sanitization
- XSS protection
- CSRF token implementation

## Technical Highlights

- **Machine Learning Integration:** 96.43% accurate phishing detection model
- **Real-time Analysis:** Instant feedback on code security and URL safety
- **Scalable Architecture:** Microservices-based design for independent scaling
- **Modern UI/UX:** Responsive design with accessibility features
- **Multilingual Support:** English, French, and Arabic language options
- **Performance Optimized:** Fast load times and efficient resource usage

## Testing

Each module includes comprehensive testing:

```bash
# Antigravity Platform
cd Antigravity_Secure_Coding
npm run test

# Phishing Detection
cd fishing_detection_system_using_AI
python -m pytest

# Web Application
cd web-app
npm run test
```

## Deployment

### Antigravity Platform & Web App
Can be deployed to Vercel, Netlify, or any static hosting service:
```bash
npm run build
```

### Phishing Detection System
Can be deployed to platforms supporting Python applications (Heroku, Railway, PythonAnywhere):
```bash
gunicorn app:app
```

## Contributing

This project was developed during the Shields Up Hackathon. Contributions, suggestions, and improvements are welcome.

### Development Guidelines
- Follow existing code style and conventions
- Write clear commit messages
- Test thoroughly before submitting changes
- Update documentation as needed

## Team

Developed by **chouaib-saad** and team for the Shields Up Hackathon 2026.

### Project Participants

**Faculty:** ISSATSo

**Team Members:**
- **Chouaib Saad** - [GitHub](https://github.com/chouaib-saad)
- **Mohamed Gaddouna**
- **Amenallah Mselmi**
- **Bilel Dhahri**

## Acknowledgments

- **Club Securinets FST** - For technical collaboration and expertise
- **Shields Up Organizing Team** - For creating this impactful event
- **SoftySkills & Ostedhy** - For their partnership and support
- **All Participants** - For fostering a collaborative learning environment

## License

This project is provided for educational and awareness purposes. All components are open-source and available for learning and improvement.

## Future Enhancements

- Integration of all three modules into a unified dashboard
- Advanced machine learning models for threat detection
- Mobile application development
- Real-time collaboration features
- Expanded learning curriculum
- Gamification elements for increased engagement
- API development for third-party integrations

## Contact

**GitHub:** [chouaib-saad](https://github.com/chouaib-saad)  
**Project Repository:** [project_hackathon](https://github.com/chouaib-saad/project_hackathon)

---

**Built with dedication for cybersecurity education and awareness.**  
**Shields Up - Defend Your Data**
