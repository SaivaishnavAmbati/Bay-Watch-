<div align="center">

# ApexReconcile: Banking & Transaction Reconciliation System

<p align="center">
  <a href="https://openjdk.org"><img src="https://img.shields.io/badge/Java-21-orange.svg?style=flat-square&logo=openjdk" alt="Java" /></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://spring.io/projects/spring-boot"><img src="https://img.shields.io/badge/Spring%20Boot-3.3.5-brightgreen.svg?style=flat-square&logo=spring" alt="Spring Boot" /></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://spring.io/projects/spring-cloud"><img src="https://img.shields.io/badge/Spring%20Cloud-2023.0.3-blue.svg?style=flat-square&logo=spring" alt="Spring Cloud" /></a>
  <br/><br/>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-18-blue.svg?style=flat-square&logo=react" alt="React" /></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://vitejs.dev"><img src="https://img.shields.io/badge/Vite-Latest-646CFF.svg?style=flat-square&logo=vite" alt="Vite" /></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://github.com"><img src="https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square" alt="License" /></a>
</p>

</div>

An enterprise-grade, high-throughput, microservice-based **Banking Transaction Reconciliation System** designed to automate the process of matching transaction records across various financial channels (Bank Statements, Payment Gateways like Razorpay, and Internal Ledger logs).

---

## 📌 Table of Contents
- [System Architecture](#-system-architecture)
- [Key Features](#-key-features)
- [Microservices Ecosystem](#-microservices-ecosystem)
- [Tech Stack](#-tech-stack)
- [Project Directory Structure](#-project-directory-structure)
- [Getting Started & Installation](#-getting-started--installation)
  - [Prerequisites](#prerequisites)
  - [Environment Configuration](#environment-configuration)
  - [Building the Application](#building-the-application)
  - [Running the Services](#running-the-services)
- [API Gateway Routes](#-api-gateway-routes)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🏗 System Architecture

The application is built on a highly resilient, event-driven microservices architecture configured to ingest massive volumes of transaction logs and perform multi-way reconciliation jobs.

<p align="center">
  <img src="architecture_diagram.png" alt="System Architecture" width="800"/>
</p>

<details>
<summary>🔍 View Interactive Mermaid Diagram Source</summary>

```mermaid
graph TD
    %% Frontend Clients
    User([Admin Client / Portal]) -->|HTTPS| Gateway[API Gateway: Port 8080]

    %% Configuration & Discovery
    Gateway -->|Resolves Routes| Discovery[Eureka Discovery Server: Port 8761]
    Config[Config Server: Port 8888] -.->|Centralized Config| Gateway
    Config -.->|Centralized Config| Ingestion
    Config -.->|Centralized Config| Reconcile

    %% Gateway Routing to Core Services
    Gateway -->|Auth / Tokens| Auth[Auth Service]
    Gateway -->|User Profiles| UserSvc[User Service]
    Gateway -->|Ingest Files| Ingestion[Transaction Ingestion Service]
    Gateway -->|Trigger Jobs| Orchestrator[Batch Orchestrator Service]
    Gateway -->|Matching Status| Reconcile[Reconciliation Service]
    Gateway -->|Fetch Reports| Reporting[Reporting Service]

    %% Internal Service Mesh Interactions
    Ingestion -->|Store Files| S3[(AWS S3 Bucket)]
    Ingestion -->|Notify Ingestion Completed| Orchestrator
    Orchestrator -->|Trigger Batch Jobs| Reconcile
    Reconcile -->|Write Audit Trail| Audit[Audit Service]
    Reconcile -->|Trigger Payouts / Status| Settlement[Settlement Service]
    Settlement -->|Gateway APIs| Razorpay[Razorpay API]
    Reconcile -->|Notify Discrepancies| Notification[Notification Service]
    
    %% Storage Layers
    Reconcile ====> DB[(PostgreSQL Database)]
    Auth ====> DB
    UserSvc ====> DB
```

</details>

---

## ✨ Key Features

* **Multi-Source Ingestion:** Ingest records from Bank Statements (MT940, CSV, Excel), Payment Gateways (Razorpay logs), and Internal Databases.
* **Smart Matching Engine:** Configurable rule engine for 1:1, 1:N, and N:M transaction reconciliation based on transaction reference, UTR, amount windows, and timestamps.
* **Automated Batch Processing:** Scheduled and triggered high-performance batch jobs using Spring Batch to process millions of transactions asynchronously.
* **Comprehensive Audit Trail:** Immutable audit logs compliant with financial regulations, tracking all manual matches, overrides, and configurations.
* **Secure Auth Management:** Role-Based Access Control (RBAC) with JWT tokens securing all microservice communication and user operations.
* **Real-time Notifications:** Automated email alerts for reconciliation success, high-value discrepancies, or system failures.

---

## 🧩 Microservices Ecosystem

| Service Name | Port | Description |
| :--- | :---: | :--- |
| `discovery_server` | `8761` | Eureka Discovery server for service registration. |
| `config_server` | `8888` | Config server supplying environment properties. |
| `api-gateway` | `8080` | Entrypoint router handling security and load balancing. |
| `auth-service` | `8081` | Authentication server issuing and validating secure JWTs. |
| `user_service` | `8082` | Manages user profiles, hierarchy, and permissions. |
| `transaction_ingestion_service` | `8083` | Handles document/file parsing and validation. |
| `reconciliation_service` | `8084` | Compares ledger/gateway entries using the rule engine. |
| `Batch_Orchestrator_Service` | `8085` | Manages Spring Batch job executions and schedules. |
| `document_service` | `8086` | Manages secure integration with AWS S3 storage. |
| `Audit_Service` | `8087` | Tracks user operations and discrepancy manual resolutions. |
| `Reporting_Service` | `8088` | Aggregates data to compile visual statistics and charts. |
| `Settlement_Service` | `8089` | Records bank settlement confirmations and payouts. |
| `notification_service` | `8090` | Sends transactional emails, SMS, or Slack alerts. |
| `frontend` | `5173` | Modern Vite + React dashboard for system operations. |

---

## 🛠 Tech Stack

* **Backend Framework:** Java 21, Spring Boot 3.3.x, Spring Cloud (2023.0.x)
* **Frontend Web App:** React 18, Vite, ES6 Javascript, Tailwind CSS
* **Database & Caching:** PostgreSQL / MySQL, Redis
* **Third-Party Integrations:** AWS S3 (Document storage), Razorpay (Payment matching), JavaMail (Notification dispatch)
* **Build System:** Maven

---

## 📁 Project Directory Structure

```text
├── api-gateway/                      # Spring Cloud Gateway routing module
├── auth-service/                     # JWT Authentication provider
├── user_service/                     # User management database operations
├── discovery_server/                 # Eureka service registry
├── config_server/                    # Spring Cloud Config repository configurations
├── transaction_ingestion_service/    # Upload & parse CSV/Excel bank entries
├── document_service/                 # AWS S3 integration module
├── Batch_Orchestrator_Service/       # Spring Batch runner & job orchestrator
├── reconciliation_service/           # Match/Mismatch core business engine
├── Settlement_Service/               # Discrepancy settlement processor
├── Audit_Service/                    # User audit trail & database log database
├── Reporting_Service/                # Excel/PDF report generation service
├── notification_service/             # Email dispatch service
├── frontend/                         # React UI Dashboard (Vite)
├── logs/                             # System execution logs (Ignored in Git)
├── pom.xml                           # Root Maven aggregator POM
└── .env                              # Environment secret template (Ignored in Git)
```

---

## 🚀 Getting Started & Installation

### Prerequisites
* **Java Development Kit (JDK) 21** or later
* **Node.js** (v18+) & **npm**
* **Maven 3.8+**
* An active **PostgreSQL** or **MySQL** server instance

### Environment Configuration
1. Create a copies of `.env` inside target service application configurations or load it into your system's global system environments:
```bash
# Example .env configuration variables
JWT_SECRET=your-custom-super-long-jwt-encryption-secret
JWT_EXP_MINUTES=60
DB_PASSWORD=your_database_password

# AWS Credentials
ACCESS_KEY=your_aws_access_key
SECRET_KEY=your_aws_secret_key
AWS_REGION=ap-south-2
AWS_BUCKET_NAME=reconciliation-bucket1

# Razorpay Credentials
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

### Building the Application
From the root directory, execute Maven to build the backend ecosystem:
```bash
mvn clean install -DskipTests
```

### Running the Services

#### 1. Startup Order (Critical)
To ensure config files load and services registers successfully, start the core foundation first:
1. **Config Server** (`config_server`)
2. **Discovery Server** (`discovery_server`)
3. **API Gateway** (`api-gateway`)
4. Core functional services (`auth-service`, `reconciliation_service`, etc.)

To start any individual module, run:
```bash
cd <service-directory-name>
mvn spring-boot:run
```

#### 2. Starting the UI Client
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🔌 API Gateway Routes

All backend request routing is directed through the gateway (`http://localhost:8080`):

* **Authentication API:** `POST /api/v1/auth/login` -> Routing to `auth-service`
* **File Upload Ingestion:** `POST /api/v1/ingest/upload` -> Routing to `transaction_ingestion_service`
* **Trigger Reconciliation:** `POST /api/v1/reconcile/run` -> Routing to `reconciliation_service`
* **Dashboard Statistics:** `GET /api/v1/reports/summary` -> Routing to `reporting_service`

---

## 🤝 Contributing

1. **Fork** the Repository.
2. Create your Feature Branch (`git checkout -b feature/NewFeature`).
3. Commit your changes (`git commit -m 'Add new matching strategy'`).
4. Push to the Branch (`git push origin feature/NewFeature`).
5. Open a **Pull Request**.

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
