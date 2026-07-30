# React + Vite

This project is built with **React** and **Vite**.

## Prerequisites

Before running the project, make sure you have:

- Node.js (version 18 or later recommended)
- npm (comes with Node.js)

To verify your installation:

```bash
node -v
npm -v
```

## Installation

Clone the repository:

```bash
git clone <repository-url>
cd <project-folder>
```

Install the project dependencies:

```bash
npm install
```

This will create the `node_modules` folder automatically.

## Running the Development Server

Start the development server:

```bash
npm run dev
```

Vite will display a local URL similar to:

```
http://localhost:5173
```

Open this URL in your browser.

## Building for Production

To create an optimized production build:

```bash
npm run build
```

The generated files will be placed in the `dist` folder.

## Previewing the Production Build

To preview the production build locally:

```bash
npm run preview
```

## Available Scripts

- `npm run dev` – Starts the development server.
- `npm run build` – Builds the application for production.
- `npm run preview` – Previews the production build.
- `npm run lint` – Runs the linter (if configured).

## Notes

- The `node_modules` folder is not included in the repository. Run `npm install` after cloning the project to install all dependencies.
- Environment variables (if any) should be defined in a `.env` file.
