# Runs the Vite dev server (HMR) rather than a production build+static
# serve — this is a local dev/iteration environment for the team, not a
# deployment target (cloud deployment is explicitly out of scope for v1,
# see docs/DESIGN_SPEC.md §2). Swap for a build+nginx stage if/when this
# needs to run anywhere besides a developer's machine.
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]
