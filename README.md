\# Nouriva AI



\### Technology That Nourishes.

\*\*Less Food Waste. More Good.\*\*



Nouriva AI is an AI-powered food rescue platform designed to help reduce food waste and improve the distribution of surplus food to charitable organizations.



The platform connects food donation management, surplus food analysis, charity matching, and human approval in one workflow.



\## The Problem



Large amounts of edible food are wasted while many communities and charitable organizations face food shortages. Coordinating surplus food donations requires timely information, risk assessment, and reliable distribution decisions.



\## Our Solution



Nouriva AI supports the food rescue process through a centralized dashboard and backend API.



The core workflow:



1\. \*\*Create a Donation\*\* — register surplus food, its quantity, location, and expiry date.

2\. \*\*AI Analysis\*\* — assess the donation and identify relevant food rescue considerations.

3\. \*\*Charity Matching\*\* — identify potentially suitable charitable organizations.

4\. \*\*Human Approval\*\* — allow a human reviewer to approve or reject the proposed decision.

5\. \*\*Track the Donation\*\* — manage donation statuses throughout the rescue process.



\## Key Features



\- Food donation management with CRUD operations.

\- Food rescue analysis.

\- Surplus food prediction agent.

\- Charity matching agent.

\- Human approval workflow.

\- Persistent approval status.

\- REST API built with FastAPI.

\- PostgreSQL database integration.

\- Database schema migrations with Alembic.

\- React-based dashboard.

\- Automated backend tests.



\## Human-in-the-Loop



Nouriva AI includes a human approval workflow to keep important decisions under human control.



An analysis can have one of three approval statuses:



\- `pending` — waiting for review.

\- `approved` — accepted by a human reviewer.

\- `rejected` — rejected by a human reviewer.



Once a decision has been recorded, it cannot be changed through the approval endpoint. The API returns a conflict response if another decision is submitted for an already reviewed analysis.



\## Technology Stack



| Component | Technology |

|---|---|

| Backend | Python, FastAPI |

| Database | PostgreSQL |

| ORM | SQLAlchemy |

| Migrations | Alembic |

| Validation | Pydantic |

| Frontend | React, TypeScript |

| Build tool | Vite |

| UI icons | Lucide React |

| Testing | Pytest |



\## Project Structure



```text

Nouriva-AI/

├── backend/

│   ├── alembic/

│   │   └── versions/

│   ├── app/

│   │   ├── agents/

│   │   ├── api/

│   │   ├── core/

│   │   ├── crud/

│   │   ├── db/

│   │   ├── models/

│   │   └── schemas/

│   ├── scripts/

│   ├── tests/

│   ├── alembic.ini

│   └── requirements.txt

├── dashboard/

│   ├── public/

│   ├── src/

│   ├── package.json

│   └── package-lock.json

├── .env.example

├── .gitignore

└── README.md

