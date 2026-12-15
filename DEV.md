# Development Guide

This document describes how to configure, run, test, and maintain the HMA Rating System.

## Development Environment

The following tools are required:

- [Git](https://git-scm.com/downloads) 2.x
- [Node.js](https://nodejs.org/en/download/) 24.x
- [pnpm](https://pnpm.io/installation) 10.x
- Visual Studio Code or another TypeScript-compatible IDE

## Installation

Clone the repository and open the project directory.

Install the dependencies:

```
pnpm install --frozen-lockfile
```

## Development Commands

| Command | Description |
|---|---|
| `pnpm install` | Install project dependencies |
| `pnpm start` | Start the application |
| `pnpm build` | Compile and type-check the project |
| `pnpm test` | Run the test suite |
| `pnpm test:watch` | Run tests in watch mode |
| `pnpm test:cover` | Generate a test coverage report |
| `pnpm lint` | Check code quality |
| `pnpm lint:fix` | Automatically fix supported lint errors |
| `pnpm format` | Check code formatting |
| `pnpm format:fix` | Automatically format the code |

## Running the Application

Start the server:

```
pnpm start
```

The application is available at:

http://localhost:3000

The server serves the frontend from `public/` and automatically bundles `src/browser.ts` into `public/app.js`.

## Project Structure

- `src/hma.ts`: Domain models and rating calculations.
- `src/browser.ts`: Frontend logic and API communication.
- `src/result.ts`: Shared result and error-handling types.
- `src/start.ts`: Application entry point.
- `src/server/framework/`: HTTP server and REST routing framework.
- `src/server/handlers.ts`: API request handling and validation.
- `src/server/routes.ts`: API route definitions.
- `src/server/service.ts`: Application state management.
- `src/server/persistence.ts`: Data persistence and restoration.
- `public/`: Web interface and static resources.
- `test/`: Automated tests.
- `data/`: Local application data.

## Technical Documentation

- [API Documentation](API.md)
- [REST Framework](FRAMEWORK.md)
- [Project Overview](README.md)

## Project Origin and Attribution

I originally developed the HMA Rating System as a software development project at the University of British Columbia (UBC) for Course CPSC 210.

The initial repository included a course-provided REST framework, utility types, and development configuration. The rating system, application features, and project-specific implementation were developed as part of my project.

The original course repository explicitly permits public sharing after the term. Private course materials, such as the project phase descriptions, are not included in this public version.
