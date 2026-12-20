# People & Files Portal — AWS production-learning project

A small full-stack application for learning a realistic AWS deployment:

- React + Vite frontend
- Node.js + Express API
- PostgreSQL database
- JWT authentication
- Admin-created users
- User-associated file uploads (local disk for local development)
- Structured request/application logs
- Liveness, readiness and process metrics endpoints
- PM2 ecosystem configuration
- Example GitHub Actions CI/CD workflow for non-Docker EC2 deployment

## Routes / pages

The requested list contains six distinct screens, so this project includes six routes:
1. Sign up
2. Login
3. Dashboard
4. Add user
5. User list
6. User files / upload

The first account created through Sign Up becomes `admin`. Later signups become `user`.
Only admins can add users and upload files. A user can view their own file metadata.

## Requirements

- Node.js 20+
- PostgreSQL 14+
- npm

## Local setup

### 1. Create PostgreSQL database and user

Run this in `psql` as a PostgreSQL administrator:

```sql
CREATE USER app_user WITH PASSWORD 'change_this_password';
CREATE DATABASE aws_learning_app OWNER app_user;
GRANT ALL PRIVILEGES ON DATABASE aws_learning_app TO app_user;
```

If your PostgreSQL version/database permissions require it, connect to the database and grant schema rights:

```sql
\c aws_learning_app
GRANT ALL ON SCHEMA public TO app_user;
```

### 2. Configure environment

Copy `.env.example` to `.env` and update `DATABASE_URL` and `JWT_SECRET`.

Generate a suitable JWT secret, for example:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Do not commit `.env`.

### 3. Install dependencies and initialize schema

```bash
npm install
npm run db:migrate
```

### 4. Start frontend and backend

```bash
npm run dev
```

Open http://localhost:5173.

The backend runs at http://localhost:4000.

For a production-like local start:

```bash
npm run build
npm start
```

The backend serves API routes only. For local use, Vite serves the React app and proxies `/api` to Express. When deploying, serve `client/dist` through Nginx or configure Express/static hosting and route `/api` to the backend.

## API endpoints

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| POST | `/api/auth/signup` | Create first admin / later user | No |
| POST | `/api/auth/login` | Login | No |
| GET | `/api/auth/me` | Current user | JWT |
| GET | `/api/users` | List users | JWT |
| POST | `/api/users` | Add user | Admin |
| GET | `/api/users/:id` | User detail | JWT |
| POST | `/api/files/users/:userId` | Upload file | Admin |
| GET | `/api/files/users/:userId` | List user's file metadata | Admin or own user |
| GET | `/api/health/live` | Process liveness | No |
| GET | `/api/health/ready` | DB readiness | No |
| GET | `/api/health/metrics` | Process memory/CPU and host load | No (protect before production exposure) |

## Logging and monitoring

Winston writes structured JSON logs to `server/logs/` and also writes console logs.
Every HTTP request logs method, path, status code, duration, request ID, client IP and authenticated user ID when available.

Useful local checks:

```bash
curl http://localhost:4000/api/health/live
curl http://localhost:4000/api/health/ready
curl http://localhost:4000/api/health/metrics
```

`/api/health/metrics` reports:
- RSS memory
- Heap total / used
- External memory
- Process CPU time counters
- Process uptime
- Host load average and memory

These are diagnostic snapshots, not a full time-series monitoring system. To investigate a memory leak, collect repeated samples over time under a repeatable workload and compare heap/RSS trends. For production, install the CloudWatch Agent for host metrics/log collection and use CloudWatch alarms/dashboards. The CloudWatch Agent can collect host memory metrics; EC2 basic monitoring does not provide guest OS memory usage by itself.

## File storage note

Uploads are stored on local disk in `server/uploads` for local development. This is intentionally not production durable storage. On EC2, local instance storage is not shared across Auto Scaling instances and can be lost when an instance is replaced. In the AWS phase, we'll change the storage adapter to S3 and store only object metadata in PostgreSQL.

## Security and production notes

This is a learning starter, not a security-audited production product. Before real users:
- Replace localStorage JWT storage with a hardened secure-cookie strategy or otherwise assess XSS/token risks.
- Add email verification, password reset, MFA and audit policies as required.
- Add stricter role/ownership checks and pagination to list endpoints.
- Add file malware scanning, content validation beyond MIME type, and private S3 access.
- Protect `/api/health/metrics` from public access.
- Configure TLS, secrets management, database SSL, backups, alarms and log retention.
- Use least-privilege IAM roles.
- Add integration tests and deployment rollback strategy.
- Configure CORS and `TRUST_PROXY` appropriately behind the ALB.
- Do not use the first-signup-admin bootstrap behavior after initial provisioning; disable public signup or restrict it after creating the administrator.

## Non-Docker CI/CD

Yes, Docker is not required for CI/CD. The included GitHub Actions workflow:
1. Installs dependencies.
2. Runs tests and builds React.
3. On push to `main`, copies the application to EC2 over SSH.
4. Installs production dependencies, runs migrations and reloads PM2.

Before enabling deployment, configure GitHub repository secrets:
- `EC2_HOST`
- `EC2_USER`
- `EC2_SSH_KEY`
- `DEPLOY_PATH`

For a private EC2 in the final architecture, prefer AWS Systems Manager / CodeDeploy or a controlled runner inside the VPC instead of exposing SSH to the internet. We will replace this sample workflow with a safer AWS-native deployment approach during the deployment lessons.

## PM2

Install PM2 on the server:

```bash
sudo npm install -g pm2
pm2 start ecosystem.config.js
pm2 status
pm2 logs aws-learning-api
pm2 monit
pm2 save
```

Configure PM2 startup using the command printed by:

```bash
pm2 startup
```

## Tests

```bash
npm test
```
