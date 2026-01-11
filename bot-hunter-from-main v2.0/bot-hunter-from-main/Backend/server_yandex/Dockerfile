FROM node:20-slim

# Устанавливаем system deps, нужные Playwright
RUN apt-get update && apt-get install -y \
    libnss3 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libx11-6 \
    libx11-xcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libgtk-3-0 \
    libasound2 \
    wget \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./

# Устанавливаем зависимости проекта
RUN npm install

# Устанавливаем браузеры Playwright
RUN npx playwright install --with-deps chromium

COPY . .

EXPOSE 3001

CMD ["npm", "run", "dev"]
