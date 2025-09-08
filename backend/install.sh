#!/bin/bash

echo "🚀 Instalando WhatsApp CRM Backend..."

# Verificar se o Node.js está instalado
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado. Instale o Node.js 16+ primeiro."
    exit 1
fi

# Verificar se o npm está instalado
if ! command -v npm &> /dev/null; then
    echo "❌ npm não encontrado. Instale o npm primeiro."
    exit 1
fi

echo "✅ Node.js e npm encontrados"

# Instalar dependências
echo "📦 Instalando dependências..."
npm install

# Criar arquivo .env se não existir
if [ ! -f .env ]; then
    echo "📝 Criando arquivo .env..."
    cp env.example .env
    echo "⚠️  Configure as variáveis de ambiente no arquivo .env"
fi

# Verificar se o MongoDB está rodando
echo "🔍 Verificando conexão com MongoDB..."
if command -v mongod &> /dev/null; then
    echo "✅ MongoDB encontrado"
else
    echo "⚠️  MongoDB não encontrado. Instale o MongoDB ou use MongoDB Atlas"
fi

echo ""
echo "🎉 Instalação concluída!"
echo ""
echo "📋 Próximos passos:"
echo "1. Configure as variáveis de ambiente no arquivo .env"
echo "2. Inicie o MongoDB (se local)"
echo "3. Execute: npm run dev"
echo ""
echo "🌐 O servidor estará disponível em: http://localhost:3000"
echo "📊 Health check: http://localhost:3000/health"
