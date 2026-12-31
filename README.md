# Simple Task Manager

## About the App

Simple Task Manager is a personal productivity app designed to help busy students organize their everyday responsibilities. Users can add tasks and view their task list in one place to keep track of what they need to accomplish.

## Backend API

- API Name: fe103-reference-api
- Base URL: http://localhost:8000

## Running Locally

To install the project dependencies for the first time, run:

`npm install`

To start the development server, run:

`npm run dev`

Open the local URL displayed in the terminal to use the app.

## Planning Documents

Project planning documents, including the project scope and user stories, are stored in the `docs/` folder.
# tasks-frontend

## Security & Authentication

- The frontend stores the JWT access token in `localStorage` so users can stay logged in after refreshing the page.
- If someone gains access to the browser's local storage, they could use the token to access that user's account.
- The `VITE_API_BASE_URL` environment variable is public frontend configuration, not a secret. The backend provides the real protection by verifying JWT tokens and checking authorization for protected endpoints.

