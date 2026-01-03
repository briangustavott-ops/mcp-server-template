#!/usr/bin/env node
/**
 * Generic MCP Server Template
 *
 * This is a template for creating custom MCP (Model Context Protocol) servers.
 * It demonstrates how to:
 * - Set up a basic MCP server
 * - Parse CLI arguments and environment variables
 * - Register and implement tools
 * - Handle errors gracefully
 * - Communicate with Claude via stdio
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';
import { Command } from 'commander';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
// Get __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// ============================================================================
// Load Server Configuration from JSON
// ============================================================================
function loadServerConfig() {
    const configPath = path.join(__dirname, 'server-config.json');
    try {
        const configData = fs.readFileSync(configPath, 'utf-8');
        return JSON.parse(configData);
    }
    catch (error) {
        console.error('Warning: Could not load server-config.json:', error);
        return { options: [] };
    }
}
// ============================================================================
// Parse Command Line Arguments
// ============================================================================
function parseArguments() {
    const program = new Command();
    const serverConfig = loadServerConfig();
    program
        .name(serverConfig.name || 'generic-mcp-server')
        .description(serverConfig.description || 'Generic MCP Server')
        .version('1.0.0');
    // Dynamically add options from server-config.json
    serverConfig.options?.forEach((option) => {
        program.option(option.flag, option.description, option.default);
        // Also check environment variable
        if (option.env && process.env[option.env]) {
            const envValue = process.env[option.env];
            // Convert to appropriate type
            if (option.type === 'boolean') {
                process.env[option.env] = envValue === 'true' ? 'true' : 'false';
            }
        }
    });
    program.parse(process.argv);
    const opts = program.opts();
    return {
        apiKey: opts.apiKey || process.env.API_KEY,
        apiUrl: opts.apiUrl || process.env.API_URL || 'https://api.example.com',
        debugMode: opts.debug === true || process.env.DEBUG_MODE === 'true'
    };
}
// ============================================================================
// Logger Utility
// ============================================================================
class Logger {
    debugMode;
    constructor(debugMode) {
        this.debugMode = debugMode;
    }
    debug(...args) {
        if (this.debugMode) {
            console.error('[DEBUG]', ...args);
        }
    }
    info(...args) {
        console.error('[INFO]', ...args);
    }
    error(...args) {
        console.error('[ERROR]', ...args);
    }
}
// ============================================================================
// Example API Client
// ============================================================================
class ApiClient {
    config;
    logger;
    client;
    constructor(config, logger) {
        this.config = config;
        this.logger = logger;
        this.client = axios.create({
            baseURL: config.apiUrl,
            headers: config.apiKey ? {
                'Authorization': `Bearer ${config.apiKey}`
            } : {}
        });
    }
    async exampleRequest(endpoint) {
        try {
            this.logger.debug(`Making request to: ${endpoint}`);
            const response = await this.client.get(endpoint);
            return response.data;
        }
        catch (error) {
            this.logger.error('API request failed:', error.message);
            throw error;
        }
    }
}
// ============================================================================
// Tool Definitions
// ============================================================================
const TOOLS = [
    {
        name: 'echo',
        description: 'Echoes back the input text. Useful for testing the MCP connection.',
        inputSchema: {
            type: 'object',
            properties: {
                message: {
                    type: 'string',
                    description: 'The message to echo back'
                }
            },
            required: ['message']
        }
    },
    {
        name: 'get_server_info',
        description: 'Returns information about the MCP server configuration and status',
        inputSchema: {
            type: 'object',
            properties: {},
            required: []
        }
    },
    {
        name: 'example_api_call',
        description: 'Makes an example API call to demonstrate external integrations',
        inputSchema: {
            type: 'object',
            properties: {
                endpoint: {
                    type: 'string',
                    description: 'The API endpoint to call (e.g., /users, /posts)'
                }
            },
            required: ['endpoint']
        }
    }
];
// ============================================================================
// Tool Handlers
// ============================================================================
class ToolHandlers {
    config;
    logger;
    apiClient;
    constructor(config, logger, apiClient) {
        this.config = config;
        this.logger = logger;
        this.apiClient = apiClient;
    }
    async handleEcho(args) {
        this.logger.debug('Executing echo tool with:', args);
        return {
            content: [
                {
                    type: 'text',
                    text: `Echo: ${args.message}`
                }
            ]
        };
    }
    async handleGetServerInfo(args) {
        this.logger.debug('Executing get_server_info tool');
        const info = {
            serverName: 'Generic MCP Server',
            version: '1.0.0',
            apiUrl: this.config.apiUrl,
            hasApiKey: !!this.config.apiKey,
            debugMode: this.config.debugMode,
            uptime: process.uptime(),
            nodeVersion: process.version,
            platform: process.platform
        };
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(info, null, 2)
                }
            ]
        };
    }
    async handleExampleApiCall(args) {
        this.logger.debug('Executing example_api_call tool with endpoint:', args.endpoint);
        try {
            const data = await this.apiClient.exampleRequest(args.endpoint);
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify(data, null, 2)
                    }
                ]
            };
        }
        catch (error) {
            throw new McpError(ErrorCode.InternalError, `API call failed: ${error.message}`);
        }
    }
    async handleToolCall(name, args) {
        switch (name) {
            case 'echo':
                return this.handleEcho(args);
            case 'get_server_info':
                return this.handleGetServerInfo(args);
            case 'example_api_call':
                return this.handleExampleApiCall(args);
            default:
                throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
        }
    }
}
// ============================================================================
// Main Server Setup
// ============================================================================
async function main() {
    // Parse configuration
    const config = parseArguments();
    const logger = new Logger(config.debugMode);
    logger.info('Starting Generic MCP Server...');
    logger.debug('Configuration:', config);
    // Initialize API client
    const apiClient = new ApiClient(config, logger);
    // Initialize tool handlers
    const toolHandlers = new ToolHandlers(config, logger, apiClient);
    // Create MCP server instance
    const server = new Server({
        name: 'generic-mcp-server',
        version: '1.0.0',
    }, {
        capabilities: {
            tools: {},
        },
    });
    // ========================================================================
    // Register ListTools Handler
    // ========================================================================
    server.setRequestHandler(ListToolsRequestSchema, async () => {
        logger.debug('Listing available tools');
        return {
            tools: TOOLS
        };
    });
    // ========================================================================
    // Register CallTool Handler
    // ========================================================================
    server.setRequestHandler(CallToolRequestSchema, async (request) => {
        const { name, arguments: args } = request.params;
        logger.debug(`Tool called: ${name}`);
        logger.debug('Arguments:', args);
        try {
            return await toolHandlers.handleToolCall(name, args || {});
        }
        catch (error) {
            logger.error(`Error executing tool ${name}:`, error);
            if (error instanceof McpError) {
                throw error;
            }
            throw new McpError(ErrorCode.InternalError, `Tool execution failed: ${error.message}`);
        }
    });
    // ========================================================================
    // Start Server with stdio Transport
    // ========================================================================
    const transport = new StdioServerTransport();
    await server.connect(transport);
    logger.info('Generic MCP Server is running');
    logger.debug('Waiting for requests via stdio...');
}
// ============================================================================
// Error Handling and Startup
// ============================================================================
main().catch((error) => {
    console.error('Fatal error starting server:', error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map