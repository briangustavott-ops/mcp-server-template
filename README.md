# Generic MCP Server Template

Este es un template completo para crear servidores MCP (Model Context Protocol) personalizados que pueden integrarse con Claude.

## 📋 Tabla de Contenidos

- [Características](#características)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Prerequisitos](#prerequisitos)
- [Instalación](#instalación)
- [Desarrollo](#desarrollo)
- [Construcción](#construcción)
- [Configuración](#configuración)
- [Uso](#uso)
- [Herramientas Incluidas](#herramientas-incluidas)
- [Personalización](#personalización)
- [Empaquetado](#empaquetado)

## ✨ Características

- ✅ Servidor MCP completamente funcional
- ✅ Escrito en TypeScript con tipos completos
- ✅ Configuración flexible vía CLI y variables de entorno
- ✅ Tres herramientas de ejemplo pre-implementadas
- ✅ Sistema de logging con modo debug
- ✅ Cliente HTTP configurado (axios)
- ✅ Manejo de errores robusto
- ✅ Listo para empaquetar como .mcpb

## 📁 Estructura del Proyecto

```
mcp-server-template/
├── manifest.json              # Configuración del servidor MCP
├── package.json              # Dependencias y scripts npm
├── tsconfig.json             # Configuración de TypeScript
├── README.md                 # Este archivo
├── src/                      # Código fuente
│   ├── index.ts             # Punto de entrada principal
│   └── server-config.json   # Configuración de opciones CLI
└── dist/                     # Código compilado (generado)
    ├── index.js
    ├── index.d.ts
    └── server-config.json
```

## 🔧 Prerequisitos

- **Node.js** >= 20.0.0
- **npm** o **yarn**
- **TypeScript** (instalado automáticamente como dev dependency)

## 📦 Instalación

1. **Clonar o descargar este template**

```bash
cd mcp-server-template
```

2. **Instalar dependencias**

```bash
npm install
```

## 🛠️ Desarrollo

### Compilar TypeScript

```bash
npm run build
```

### Modo desarrollo (watch mode)

```bash
npm run dev
```

### Ejecutar el servidor

```bash
npm start
```

### Limpiar archivos compilados

```bash
npm run clean
```

## ⚙️ Configuración

### Variables de Entorno

El servidor acepta las siguientes variables de entorno:

| Variable | Descripción | Por Defecto | Requerido |
|----------|-------------|-------------|-----------|
| `API_KEY` | Clave API para autenticación | - | No |
| `API_URL` | URL base de la API | `https://api.example.com` | No |
| `DEBUG_MODE` | Habilitar logs de debug | `false` | No |

### Argumentos de Línea de Comandos

```bash
node dist/index.js --help
node dist/index.js --api-key YOUR_KEY --api-url https://api.example.com --debug
```

### Configuración en manifest.json

El archivo `manifest.json` define:
- Metadatos del servidor
- Configuración de usuario (user_config)
- Compatibilidad y requisitos
- Variables de entorno mapeadas

## 🎯 Uso

### Integración con Claude Desktop

1. Compilar el servidor: `npm run build`
2. Añadir a la configuración de Claude Desktop
3. Claude podrá llamar las herramientas definidas

### Configuración en Claude Desktop

Añade esto a tu configuración de Claude:

```json
{
  "mcpServers": {
    "generic-server": {
      "command": "node",
      "args": ["/ruta/a/mcp-server-template/dist/index.js"],
      "env": {
        "API_KEY": "tu-api-key",
        "API_URL": "https://api.example.com",
        "DEBUG_MODE": "false"
      }
    }
  }
}
```

## 🔨 Herramientas Incluidas

### 1. echo
Devuelve el mensaje proporcionado. Útil para probar la conexión MCP.

**Parámetros:**
- `message` (string): El mensaje a devolver

**Ejemplo:**
```json
{
  "message": "¡Hola desde MCP!"
}
```

### 2. get_server_info
Devuelve información sobre el servidor y su configuración.

**Parámetros:** Ninguno

**Respuesta:**
```json
{
  "serverName": "Generic MCP Server",
  "version": "1.0.0",
  "apiUrl": "https://api.example.com",
  "hasApiKey": true,
  "debugMode": false,
  "uptime": 123.45,
  "nodeVersion": "v20.0.0",
  "platform": "darwin"
}
```

### 3. example_api_call
Hace una llamada de ejemplo a una API externa.

**Parámetros:**
- `endpoint` (string): El endpoint a llamar (ej: `/users`)

**Ejemplo:**
```json
{
  "endpoint": "/users/1"
}
```

## 🎨 Personalización

### Añadir Nuevas Herramientas

1. **Definir la herramienta en `TOOLS`:**

```typescript
{
  name: 'mi_nueva_herramienta',
  description: 'Descripción de lo que hace',
  inputSchema: {
    type: 'object',
    properties: {
      parametro1: {
        type: 'string',
        description: 'Descripción del parámetro'
      }
    },
    required: ['parametro1']
  }
}
```

2. **Implementar el handler en `ToolHandlers`:**

```typescript
async handleMiNuevaHerramienta(args: any) {
  // Tu lógica aquí
  return {
    content: [
      {
        type: 'text',
        text: 'Resultado'
      }
    ]
  };
}
```

3. **Añadir el case en `handleToolCall`:**

```typescript
case 'mi_nueva_herramienta':
  return this.handleMiNuevaHerramienta(args);
```

### Modificar Configuración

Edita `src/server-config.json` para añadir nuevas opciones CLI:

```json
{
  "flag": "--nueva-opcion <valor>",
  "description": "Descripción de la opción",
  "env": "NUEVA_OPCION",
  "type": "string",
  "default": "valor-por-defecto"
}
```

## 📦 Empaquetado

### Crear un archivo .mcpb

1. **Compilar el proyecto:**
```bash
npm run build
```

2. **Crear estructura para empaquetar:**
```bash
mkdir -p bundle/server
cp manifest.json bundle/
cp package.json bundle/
cp -r dist/* bundle/server/
cp package.json bundle/server/
```

3. **Instalar dependencias de producción:**
```bash
cd bundle/server
npm install --production
cd ../..
```

4. **Crear archivo .mcpb (ZIP):**
```bash
cd bundle
zip -r ../my-mcp-server.mcpb *
cd ..
```

Tu servidor MCP ahora está empaquetado en `my-mcp-server.mcpb` y listo para distribuir.

## 🐛 Debug

Para activar logs de debug:

```bash
# Vía variable de entorno
DEBUG_MODE=true node dist/index.js

# Vía argumento CLI
node dist/index.js --debug
```

## 📝 Notas Importantes

1. **Seguridad**: Nunca incluyas API keys en el código. Usa siempre variables de entorno o configuración de usuario.

2. **Manejo de Errores**: Todas las herramientas deben manejar errores apropiadamente y devolver mensajes claros.

3. **Validación**: Usa Zod o esquemas JSON para validar inputs.

4. **Logging**: Usa el sistema de logging incluido para debug y troubleshooting.

## 🤝 Contribuir

Este es un template abierto. Siéntete libre de:
- Añadir más herramientas de ejemplo
- Mejorar la documentación
- Reportar bugs
- Sugerir mejoras

## 📄 Licencia

MIT License - Ver archivo LICENSE para más detalles

## 🔗 Enlaces Útiles

- [MCP SDK Documentation](https://github.com/modelcontextprotocol/sdk)
- [Claude Desktop](https://claude.ai/desktop)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)

---

**¡Feliz desarrollo de servidores MCP! 🚀**
