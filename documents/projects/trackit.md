---
title: "TrackIt - Package & Flight Tracker"
date: "2026-03-09"
tags: ["project", "feature", "openclaw", "tracker"]
summary: "A package and flight tracking tool built for OpenClaw with CLI and API"
---

# TrackIt - Package & Flight Tracker

A simple CLI and API tool for tracking packages and flights. Built for personal use with OpenClaw.

## Features

- 📦 Track packages from multiple carriers (UPS, FedEx, USPS, DHL, Amazon)
- ✈️ Track flights by flight number
- 🔔 Check tracking status on demand
- 💾 Local JSON storage - no database required
- 🔌 Extensible API for integrations

## Installation

```bash
cd /home/prabu/.openclaw/workspace/trackit
npm install
```

## Usage

### CLI

```bash
# Add a package
npm run track add -- --carrier ups --tracking-number 1Z999AA10123456784

# Add a flight
npm run track add -- --flight AA1234

# List all tracked items
npm run track list

# Check status
npm run track status [id]

# Remove tracking
npm run track remove [id]
```

### API Server

```bash
npm run api
```

The API runs on port 3001.

## Supported Carriers

| Code | Carrier |
|------|---------|
| ups | UPS |
| fedex | FedEx |
| usps | USPS |
| dhl | DHL |
| amazon | Amazon |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/track` | List all tracked items |
| POST | `/api/track` | Add new item |
| GET | `/api/track/:id` | Get item by ID |
| DELETE | `/api/track/:id` | Remove item |
| POST | `/api/track/:id/check` | Check status |
| GET | `/api/carriers` | List supported carriers |

## Data Storage

Tracking data is stored in `data/tracking.json`

## Future Enhancements

- Real carrier API integration (UPS, FedEx, etc.)
- Flight data from FlightAware/AeroDataBox
- Push notifications on status change
- Webhook support
- Auto-check on schedule

## GitHub

- Repository: https://github.com/prabureddy/trackit
- Status: PR #1 open for review
