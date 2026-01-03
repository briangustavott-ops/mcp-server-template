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
export declare const ADVANCED_TOOLS: ({
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            query: {
                type: string;
                description: string;
            };
            limit: {
                type: string;
                description: string;
                default: number;
            };
            includeInactive: {
                type: string;
                description: string;
                default: boolean;
            };
            data?: undefined;
            operation?: undefined;
            roundTo?: undefined;
            endpoint?: undefined;
            method?: undefined;
            body?: undefined;
        };
        required: string[];
    };
} | {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            data: {
                type: string;
                items: {
                    type: string;
                };
                description: string;
            };
            operation: {
                type: string;
                enum: string[];
                description: string;
            };
            roundTo: {
                type: string;
                description: string;
                default: number;
            };
            query?: undefined;
            limit?: undefined;
            includeInactive?: undefined;
            endpoint?: undefined;
            method?: undefined;
            body?: undefined;
        };
        required: string[];
    };
} | {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: {
            endpoint: {
                type: string;
                description: string;
            };
            method: {
                type: string;
                enum: string[];
                description: string;
                default: string;
            };
            body: {
                type: string;
                description: string;
            };
            query?: undefined;
            limit?: undefined;
            includeInactive?: undefined;
            data?: undefined;
            operation?: undefined;
            roundTo?: undefined;
        };
        required: string[];
    };
})[];
export declare class AdvancedToolHandlers {
    private apiClient;
    private logger;
    constructor(config: any, logger: any);
    /**
     * Buscar Usuarios
     * Ejemplo de herramienta que valida inputs y simula búsqueda en BD
     */
    handleSearchUsers(args: any): Promise<{
        content: {
            type: string;
            text: string;
        }[];
    }>;
    /**
     * Analizar Datos
     * Ejemplo de operaciones matemáticas con validación
     */
    handleAnalyzeData(args: any): Promise<{
        content: {
            type: string;
            text: string;
        }[];
    }>;
    /**
     * Obtener Datos Externos
     * Ejemplo de llamada a API con manejo de errores
     */
    handleFetchExternalData(args: any): Promise<{
        content: {
            type: string;
            text: string;
        }[];
    }>;
    /**
     * Handler principal que delega a las funciones específicas
     */
    handleToolCall(name: string, args: any): Promise<{
        content: {
            type: string;
            text: string;
        }[];
    }>;
}
//# sourceMappingURL=advanced-tools-example.d.ts.map