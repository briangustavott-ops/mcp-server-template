/**
 * EJEMPLO: Herramienta Avanzada con Validación
 *
 * Este archivo muestra cómo crear herramientas más complejas con:
 * - Validación robusta de inputs usando Zod
 * - Manejo de errores detallado
 * - Llamadas a APIs externas
 * - Transformación de datos
 * - Múltiples tipos de respuesta
 */
import { z } from 'zod';
import axios from 'axios';
import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';
// ============================================================================
// Definición de Schemas con Zod
// ============================================================================
const UserSearchSchema = z.object({
    query: z.string().min(1, 'La búsqueda no puede estar vacía'),
    limit: z.number().min(1).max(100).default(10),
    includeInactive: z.boolean().default(false)
});
const DataAnalysisSchema = z.object({
    data: z.array(z.number()).min(1, 'Se requiere al menos un número'),
    operation: z.enum(['sum', 'average', 'min', 'max', 'median']),
    roundTo: z.number().min(0).max(10).default(2)
});
// ============================================================================
// Definición de Herramientas Avanzadas
// ============================================================================
export const ADVANCED_TOOLS = [
    {
        name: 'search_users',
        description: 'Busca usuarios en la base de datos con filtros avanzados',
        inputSchema: {
            type: 'object',
            properties: {
                query: {
                    type: 'string',
                    description: 'Término de búsqueda (nombre, email, etc.)'
                },
                limit: {
                    type: 'number',
                    description: 'Número máximo de resultados (1-100)',
                    default: 10
                },
                includeInactive: {
                    type: 'boolean',
                    description: 'Incluir usuarios inactivos en los resultados',
                    default: false
                }
            },
            required: ['query']
        }
    },
    {
        name: 'analyze_data',
        description: 'Realiza operaciones estadísticas sobre un conjunto de números',
        inputSchema: {
            type: 'object',
            properties: {
                data: {
                    type: 'array',
                    items: { type: 'number' },
                    description: 'Array de números a analizar'
                },
                operation: {
                    type: 'string',
                    enum: ['sum', 'average', 'min', 'max', 'median'],
                    description: 'Operación a realizar'
                },
                roundTo: {
                    type: 'number',
                    description: 'Decimales para redondear el resultado (0-10)',
                    default: 2
                }
            },
            required: ['data', 'operation']
        }
    },
    {
        name: 'fetch_external_data',
        description: 'Obtiene datos de una API externa con manejo de errores robusto',
        inputSchema: {
            type: 'object',
            properties: {
                endpoint: {
                    type: 'string',
                    description: 'Endpoint de la API (ej: /posts/1)'
                },
                method: {
                    type: 'string',
                    enum: ['GET', 'POST'],
                    description: 'Método HTTP',
                    default: 'GET'
                },
                body: {
                    type: 'object',
                    description: 'Cuerpo de la petición (solo para POST)'
                }
            },
            required: ['endpoint']
        }
    }
];
// ============================================================================
// Implementación de Handlers Avanzados
// ============================================================================
export class AdvancedToolHandlers {
    apiClient;
    logger;
    constructor(config, logger) {
        this.logger = logger;
        this.apiClient = axios.create({
            baseURL: config.apiUrl,
            timeout: 10000,
            headers: config.apiKey ? {
                'Authorization': `Bearer ${config.apiKey}`
            } : {}
        });
    }
    /**
     * Buscar Usuarios
     * Ejemplo de herramienta que valida inputs y simula búsqueda en BD
     */
    async handleSearchUsers(args) {
        // 1. Validar input con Zod
        let validatedArgs;
        try {
            validatedArgs = UserSearchSchema.parse(args);
        }
        catch (error) {
            throw new McpError(ErrorCode.InvalidParams, `Parámetros inválidos: ${error.errors.map((e) => e.message).join(', ')}`);
        }
        this.logger.debug('Buscando usuarios con criterio:', validatedArgs);
        // 2. Simular búsqueda (en producción sería una query a BD)
        const mockUsers = [
            { id: 1, name: 'Alice Johnson', email: 'alice@example.com', active: true },
            { id: 2, name: 'Bob Smith', email: 'bob@example.com', active: false },
            { id: 3, name: 'Charlie Brown', email: 'charlie@example.com', active: true },
        ];
        // 3. Filtrar resultados
        let results = mockUsers.filter(user => user.name.toLowerCase().includes(validatedArgs.query.toLowerCase()) ||
            user.email.toLowerCase().includes(validatedArgs.query.toLowerCase()));
        if (!validatedArgs.includeInactive) {
            results = results.filter(u => u.active);
        }
        results = results.slice(0, validatedArgs.limit);
        // 4. Formatear respuesta
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify({
                        query: validatedArgs.query,
                        found: results.length,
                        users: results
                    }, null, 2)
                }
            ]
        };
    }
    /**
     * Analizar Datos
     * Ejemplo de operaciones matemáticas con validación
     */
    async handleAnalyzeData(args) {
        // 1. Validar
        let validatedArgs;
        try {
            validatedArgs = DataAnalysisSchema.parse(args);
        }
        catch (error) {
            throw new McpError(ErrorCode.InvalidParams, `Parámetros inválidos: ${error.errors.map((e) => e.message).join(', ')}`);
        }
        this.logger.debug('Analizando datos:', validatedArgs);
        const { data, operation, roundTo } = validatedArgs;
        // 2. Realizar operación
        let result;
        switch (operation) {
            case 'sum':
                result = data.reduce((a, b) => a + b, 0);
                break;
            case 'average':
                result = data.reduce((a, b) => a + b, 0) / data.length;
                break;
            case 'min':
                result = Math.min(...data);
                break;
            case 'max':
                result = Math.max(...data);
                break;
            case 'median':
                const sorted = [...data].sort((a, b) => a - b);
                const mid = Math.floor(sorted.length / 2);
                result = sorted.length % 2 === 0
                    ? (sorted[mid - 1] + sorted[mid]) / 2
                    : sorted[mid];
                break;
            default:
                throw new McpError(ErrorCode.InvalidParams, `Operación desconocida: ${operation}`);
        }
        // 3. Redondear
        const rounded = Number(result.toFixed(roundTo));
        // 4. Respuesta detallada
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify({
                        operation,
                        dataPoints: data.length,
                        result: rounded,
                        details: {
                            min: Math.min(...data),
                            max: Math.max(...data),
                            count: data.length
                        }
                    }, null, 2)
                }
            ]
        };
    }
    /**
     * Obtener Datos Externos
     * Ejemplo de llamada a API con manejo de errores
     */
    async handleFetchExternalData(args) {
        const { endpoint, method = 'GET', body } = args;
        this.logger.debug(`Fetching ${method} ${endpoint}`);
        try {
            // 1. Validar endpoint
            if (!endpoint.startsWith('/')) {
                throw new McpError(ErrorCode.InvalidParams, 'El endpoint debe comenzar con /');
            }
            // 2. Hacer petición
            const config = { method, url: endpoint };
            if (body && method === 'POST') {
                config.data = body;
            }
            const response = await this.apiClient.request(config);
            // 3. Respuesta exitosa
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            status: response.status,
                            statusText: response.statusText,
                            data: response.data
                        }, null, 2)
                    }
                ]
            };
        }
        catch (error) {
            // 4. Manejo de errores HTTP
            if (error.response) {
                // Error de respuesta del servidor
                throw new McpError(ErrorCode.InternalError, `API error ${error.response.status}: ${error.response.statusText}`);
            }
            else if (error.request) {
                // No se recibió respuesta
                throw new McpError(ErrorCode.InternalError, 'No se recibió respuesta del servidor (timeout o red)');
            }
            else {
                // Error en la configuración
                throw new McpError(ErrorCode.InternalError, `Error en la petición: ${error.message}`);
            }
        }
    }
    /**
     * Handler principal que delega a las funciones específicas
     */
    async handleToolCall(name, args) {
        switch (name) {
            case 'search_users':
                return this.handleSearchUsers(args);
            case 'analyze_data':
                return this.handleAnalyzeData(args);
            case 'fetch_external_data':
                return this.handleFetchExternalData(args);
            default:
                throw new McpError(ErrorCode.MethodNotFound, `Herramienta desconocida: ${name}`);
        }
    }
}
// ============================================================================
// Uso en el servidor principal
// ============================================================================
/*
En tu index.ts, puedes importar y usar estas herramientas:

import { ADVANCED_TOOLS, AdvancedToolHandlers } from './advanced-tools.js';

const advancedHandlers = new AdvancedToolHandlers(config, logger);

// Combinar con herramientas básicas
const ALL_TOOLS = [...BASIC_TOOLS, ...ADVANCED_TOOLS];

// En el CallTool handler:
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  // Intentar con handlers avanzados primero
  if (['search_users', 'analyze_data', 'fetch_external_data'].includes(name)) {
    return advancedHandlers.handleToolCall(name, args);
  }
  
  // Fallback a handlers básicos
  return basicHandlers.handleToolCall(name, args);
});
*/
//# sourceMappingURL=advanced-tools-example.js.map