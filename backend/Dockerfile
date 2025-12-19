FROM node:18-alpine

WORKDIR /app

# Copia apenas os ficheiros de dependências primeiro (aproveita cache do Docker)
COPY package*.json ./

RUN npm install

# Copia o resto do código
COPY . .

# Expõe a porta que usamos
EXPOSE 5000

# Comando para iniciar
CMD ["npm", "start"]