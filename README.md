# Resource-Heavy Reporting API

A dependency-free Node.js REST API demonstrating the **Virtual Proxy** and **Protection Proxy** design patterns for efficient and secure report generation.

## Features

- Lazy initialization of expensive report generators.
- Role-based access control using Protection Proxy.
- Generator caching using Virtual Proxy.
- Instance tracking through API metrics.
- Docker Compose support.
- Contract tests.

## Tech Stack

- Node.js 22+
- REST API
- Docker & Docker Compose

## Getting Started

### Run with Docker

```bash
docker compose up --build
```

### Run Locally

```bash
npm start
```

Run tests:

```bash
npm test
```

The API runs at `http://localhost:8080` by default. The port can be configured using the optional `PORT` environment variable.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/api/metrics` | Get generator instantiation count |
| POST | `/api/metrics/reset` | Reset instantiation count |
| GET | `/api/reports` | Get report metadata |
| GET | `/api/reports/{id}/generate?role={role}` | Generate an authorized report |

## Proxy Design

**Protection Proxy**
- Validates user roles before allowing report generation.
- Rejects unauthorized requests.

**Virtual Proxy**
- Creates the report generator only when needed.
- Caches the generator for subsequent requests.
- Avoids unnecessary resource initialization.

## Metrics

The `total_instantiations` metric tracks the number of `HeavyReportGenerator` instances created.

- Metadata requests do not create generators.
- Unauthorized requests do not create generators.
- The first authorized request creates a generator.
- Subsequent requests reuse the cached instance.

## Conclusion

This project demonstrates how Virtual Proxy and Protection Proxy patterns can work together to optimize resource usage and enforce access control. Lazy initialization and caching help avoid unnecessary object creation while maintaining secure report generation.