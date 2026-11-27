# Feria Andina

Plataforma de comercio electrónico para cooperativas de productores y consumidores, diseñada con una arquitectura desacoplada y escalable.

## Stack Tecnológico

- **Frontend (`/web`)**:
  - React + TypeScript
  - Redux Toolkit (gestión de estado global)
  - Material UI (MUI) (diseño de componentes e interfaz)
- **Backend (`/api`)**:
  - Node.js + Express + TypeScript
  - PostgreSQL (base de datos relacional)
  - Arquitectura MVC con capa intermedia de Servicios
- **Autenticación y Seguridad**:
  - JSON Web Tokens (JWT)
  - Hash de contraseñas con bcrypt
  - Consultas parametrizadas y validación de esquemas

## Estructura del Proyecto

```text
curso_alkemy/
├── .github/
│   └── copilot-instructions.md  # Instrucciones para GitHub Copilot
├── api/                         # Backend (API REST)
│   └── src/
│       ├── config/              # Configuraciones de BD y entorno
│       ├── controllers/         # Controladores HTTP
│       ├── middlewares/         # Autenticación, autorización, validación y errores
│       ├── models/              # Modelos y consultas a PostgreSQL
│       ├── routes/              # Definición de rutas y endpoints
│       ├── services/            # Lógica de negocio y reglas del dominio
│       ├── types/               # Tipos e interfaces de TypeScript
│       └── utils/               # Utilidades generales
├── web/                         # Frontend (SPA)
│   └── src/
│       ├── components/          # Componentes reutilizables
│       ├── hooks/               # Custom hooks de React
│       ├── pages/               # Páginas y vistas principales
│       ├── services/            # Clientes para peticiones HTTP
│       ├── store/               # Redux Toolkit (slices y store)
│       ├── theme/               # Tema y estilos MUI
│       └── types/               # Tipos e interfaces de TypeScript
├── AGENTS.md                    # Reglas y directivas para agentes IA
└── README.md                    # Este archivo
```

## Comandos Principales

- **Instalar dependencias**: `npm install`
- **Ejecutar tests**: `npm test`
- **Revisar estilo y linting**: `npm run lint`

## Convenciones

- TypeScript en modo estricto (sin uso de `any`).
- Nomenclatura del dominio en español (`producto`, `pedido`, `cooperativa`).
- Commits siguiendo [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`).
