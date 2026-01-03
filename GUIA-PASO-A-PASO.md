# Guía Paso a Paso: Construcción de un Servidor MCP

## 🎯 Objetivo

Crear un servidor MCP (Model Context Protocol) funcional desde cero, entendiendo cada componente y su propósito.

---

## 📚 PASO 1: Entender la Estructura del .mcpb

### ¿Qué es un .mcpb?

Un archivo `.mcpb` es esencialmente un **archivo ZIP** que contiene:

```
nombre-servidor.mcpb
├── manifest.json          # Configuración y metadatos
├── package.json          # Info del paquete NPM
└── server/               # El servidor empaquetado
    ├── index.js          # Código ejecutable (bundleado)
    ├── package.json      # Dependencias incluidas
    ├── server-config.json # Config de opciones CLI
    └── node_modules/     # Dependencias instaladas
```

### ¿Por qué esta estructura?

- **Portabilidad**: Todo lo necesario está incluido
- **Auto-contenido**: No requiere instalación externa de dependencias
- **Configuración declarativa**: manifest.json describe todo
- **Instalación simple**: Claude Desktop puede instalarlo directamente

---

## 📝 PASO 2: Crear el manifest.json

Este es el **corazón** del servidor MCP. Define TODO sobre tu servidor.

### 2.1 Identificación Básica

```json
{
  "manifest_version": "0.2",
  "name": "mi-servidor-unico",        // Nombre único (kebab-case)
  "display_name": "Mi Servidor Cool", // Nombre mostrado al usuario
  "version": "1.0.0",                 // Versión semántica
  "description": "Qué hace mi servidor en una línea"
}
```

**💡 Consejo**: Usa nombres descriptivos y únicos para evitar conflictos.

### 2.2 Información del Autor

```json
{
  "author": {
    "name": "Tu Nombre",
    "email": "tu@email.com",
    "url": "https://tu-web.com"
  },
  "repository": {
    "type": "git",
    "url": "https://github.com/tu-usuario/tu-repo"
  }
}
```

### 2.3 Configuración del Servidor ⭐ CRÍTICO

Esta sección le dice a Claude Desktop **cómo ejecutar tu servidor**:

```json
{
  "server": {
    "type": "node",                      // Runtime: "node", "python", etc
    "entry_point": "server/index.js",    // Archivo principal
    "mcp_config": {
      "command": "node",                 // Comando a ejecutar
      "args": [
        "${__dirname}/server/index.js"   // Ruta al archivo
      ],
      "env": {
        // Variables de entorno que recibirá el servidor
        "API_KEY": "${user_config.API_KEY}",
        "DATABASE_URL": "${user_config.DATABASE_URL}"
      }
    }
  }
}
```

**Variables Mágicas**:
- `${__dirname}`: Se reemplaza con la ruta de instalación
- `${user_config.NOMBRE}`: Se reemplaza con valores de configuración del usuario

### 2.4 Capacidades

```json
{
  "tools_generated": true,     // ¿Proporciona herramientas?
  "prompts_generated": false   // ¿Proporciona prompts?
}
```

### 2.5 Configuración de Usuario ⭐ IMPORTANTE

Define qué puede configurar el usuario:

```json
{
  "user_config": {
    "API_KEY": {
      "type": "string",              // string, number, boolean
      "title": "API Key",            // Mostrado al usuario
      "description": "Tu clave API",
      "required": true,              // ¿Obligatorio?
      "sensitive": true,             // ¿Ocultar el valor?
      "default": ""
    },
    "PORT": {
      "type": "number",
      "title": "Puerto",
      "description": "Puerto del servidor",
      "required": false,
      "default": 3000
    }
  }
}
```

**💡 Consejo**: Marca como `sensitive: true` cualquier clave, token o contraseña.

---

## 🔧 PASO 3: Crear el server-config.json

Este archivo mapea las opciones de línea de comandos con variables de entorno:

```json
{
  "name": "Mi Servidor",
  "description": "Descripción breve",
  "options": [
    {
      "flag": "--api-key <key>",        // Argumento CLI
      "description": "Tu API key",
      "env": "API_KEY",                 // Variable de entorno
      "type": "string",
      "required": true
    },
    {
      "flag": "--port <number>",
      "description": "Puerto",
      "env": "PORT",
      "type": "number",
      "default": "3000"
    },
    {
      "flag": "--debug",
      "description": "Modo debug",
      "env": "DEBUG_MODE",
      "type": "boolean",
      "default": false
    }
  ]
}
```

**Relación con manifest.json**:
```
server-config.json → env: "API_KEY"
                     ↓
manifest.json → env: { "API_KEY": "${user_config.API_KEY}" }
                     ↓
index.js → process.env.API_KEY = "valor-del-usuario"
```

---

## 💻 PASO 4: Crear el Servidor (index.ts)

### 4.1 Estructura General

```typescript
#!/usr/bin/env node

// 1. Imports
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

// 2. Parsear configuración
function parseConfig() {
  return {
    apiKey: process.env.API_KEY,
    // ... más opciones
  };
}

// 3. Crear servidor MCP
const server = new Server(
  { name: 'mi-servidor', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

// 4. Definir herramientas
const TOOLS = [
  {
    name: 'nombre_herramienta',
    description: 'Qué hace',
    inputSchema: {
      type: 'object',
      properties: {
        parametro: { type: 'string' }
      },
      required: ['parametro']
    }
  }
];

// 5. Registrar handler de ListTools
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOLS
}));

// 6. Registrar handler de CallTool
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  if (name === 'nombre_herramienta') {
    return {
      content: [{ type: 'text', text: 'Resultado' }]
    };
  }
});

// 7. Iniciar con transporte stdio
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main();
```

### 4.2 Anatomía de una Herramienta

```typescript
{
  name: 'buscar_usuario',              // Nombre único
  description: 'Busca un usuario',    // Descripción clara
  inputSchema: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        description: 'ID del usuario'
      },
      includeDetails: {
        type: 'boolean',
        description: 'Incluir detalles completos'
      }
    },
    required: ['id']                   // Parámetros obligatorios
  }
}
```

### 4.3 Implementar el Handler

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  if (name === 'buscar_usuario') {
    try {
      // 1. Validar input
      if (!args.id) {
        throw new McpError(ErrorCode.InvalidParams, 'ID requerido');
      }
      
      // 2. Ejecutar lógica
      const usuario = await buscarUsuarioEnAPI(args.id);
      
      // 3. Devolver resultado
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(usuario, null, 2)
          }
        ]
      };
    } catch (error) {
      throw new McpError(
        ErrorCode.InternalError,
        `Error: ${error.message}`
      );
    }
  }
});
```

---

## 📦 PASO 5: Configurar package.json

### package.json Raíz (desarrollo)

```json
{
  "name": "@tuorg/mi-servidor-mcp",
  "version": "1.0.0",
  "type": "module",                    // Usar ES modules
  "main": "dist/index.js",
  
  "scripts": {
    "build": "tsc",                    // Compilar TypeScript
    "start": "node dist/index.js",     // Ejecutar
    "dev": "tsc --watch"               // Desarrollo
  },
  
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.0.4",  // Esencial
    "axios": "^1.12.1",                     // HTTP client
    "zod": "^3.24.4"                        // Validación
  },
  
  "devDependencies": {
    "typescript": "^5.0.0"
  }
}
```

### server/package.json (producción)

```json
{
  "name": "@tuorg/mi-servidor-mcp-server",
  "version": "1.0.0",
  "main": "index.js",
  "dependencies": {
    // Solo dependencias de producción
    "@modelcontextprotocol/sdk": "^1.0.4",
    "axios": "^1.12.1"
  }
}
```

---

## 🏗️ PASO 6: Compilar el Proyecto

### 6.1 Configurar TypeScript (tsconfig.json)

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### 6.2 Compilar

```bash
npm run build
```

Esto genera:
```
dist/
├── index.js           # Código compilado
├── index.d.ts         # Tipos TypeScript
└── server-config.json # Copiado automáticamente
```

---

## 📦 PASO 7: Empaquetar como .mcpb

### 7.1 Crear Estructura de Bundle

```bash
mkdir -p bundle/server

# Copiar archivos
cp manifest.json bundle/
cp package.json bundle/
cp -r dist/* bundle/server/
cp package.json bundle/server/
```

### 7.2 Instalar Dependencias

```bash
cd bundle/server
npm install --production  # Solo dependencias de producción
cd ../..
```

### 7.3 Crear ZIP

```bash
cd bundle
zip -r ../mi-servidor.mcpb *
cd ..
```

### 7.4 Automatizar con Script

El template incluye `scripts/package-mcpb.js` que hace todo esto automáticamente:

```bash
node scripts/package-mcpb.js
```

---

## 🚀 PASO 8: Probar el Servidor

### 8.1 Prueba Local

```bash
# Ejecutar directamente
node dist/index.js --api-key "test123" --debug

# Con variables de entorno
API_KEY="test123" DEBUG_MODE=true node dist/index.js
```

### 8.2 Prueba con Claude Desktop

1. **Instalar el .mcpb** en Claude Desktop
2. **Configurar variables** en la UI de Claude
3. **Verificar** que Claude puede ver las herramientas
4. **Probar** llamando a una herramienta desde el chat

---

## ✅ PASO 9: Checklist Final

Antes de distribuir tu servidor:

- [ ] El `manifest.json` tiene toda la info correcta
- [ ] Las versiones son consistentes en todos los archivos
- [ ] Las herramientas están bien documentadas
- [ ] Los errores se manejan apropiadamente
- [ ] Los valores sensibles están marcados como `sensitive: true`
- [ ] El README explica cómo usar el servidor
- [ ] Has probado todas las herramientas
- [ ] El .mcpb se crea sin errores
- [ ] El servidor funciona en Claude Desktop

---

## 🎓 Conceptos Clave

### Flujo de Ejecución

```
Usuario instala .mcpb
        ↓
Claude lee manifest.json
        ↓
Solicita user_config al usuario
        ↓
Ejecuta: node ${__dirname}/server/index.js
        ↓
Pasa variables de entorno
        ↓
Servidor inicia y escucha en stdio
        ↓
Claude puede llamar herramientas
```

### Comunicación MCP

```
Claude → request → ListTools
              ↓
        Servidor → response → Lista de herramientas

Claude → request → CallTool (nombre, args)
              ↓
        Servidor → executa lógica
              ↓
        Servidor → response → Resultado
```

### Variables de Entorno

```
manifest.json:
  env: { "API_KEY": "${user_config.API_KEY}" }
              ↓
Usuario configura: API_KEY = "mi-clave-secreta"
              ↓
process.env.API_KEY = "mi-clave-secreta"
```

---

## 📚 Recursos Adicionales

- **MCP SDK**: https://github.com/modelcontextprotocol/sdk
- **Documentación**: https://docs.claude.com
- **Template Completo**: En este directorio tienes un ejemplo funcional

---

## 🎯 Próximos Pasos

1. **Personaliza** el template con tus propias herramientas
2. **Prueba** exhaustivamente cada herramienta
3. **Documenta** claramente cómo usar tu servidor
4. **Empaqueta** como .mcpb
5. **Comparte** con la comunidad

¡Ahora tienes todo lo necesario para crear servidores MCP potentes! 🚀
