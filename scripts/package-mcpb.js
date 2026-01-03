#!/usr/bin/env node

/**
 * Script para empaquetar el servidor MCP como archivo .mcpb
 * 
 * Uso: node scripts/package-mcpb.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');

console.log('🚀 Empaquetando servidor MCP...\n');

// 1. Verificar que dist/ existe
console.log('📦 Paso 1: Verificando build...');
const distDir = path.join(rootDir, 'dist');
if (!fs.existsSync(distDir)) {
  console.error('❌ Error: El directorio dist/ no existe. Ejecuta "npm run build" primero.');
  process.exit(1);
}
console.log('✅ Build encontrado\n');

// 2. Crear directorio bundle
console.log('📁 Paso 2: Creando estructura de bundle...');
const bundleDir = path.join(rootDir, 'bundle');
const serverDir = path.join(bundleDir, 'server');

if (fs.existsSync(bundleDir)) {
  fs.rmSync(bundleDir, { recursive: true, force: true });
}
fs.mkdirSync(bundleDir);
fs.mkdirSync(serverDir);
console.log('✅ Estructura creada\n');

// 3. Copiar archivos necesarios
console.log('📋 Paso 3: Copiando archivos...');

// Copiar manifest.json
fs.copyFileSync(
  path.join(rootDir, 'manifest.json'),
  path.join(bundleDir, 'manifest.json')
);
console.log('  ✓ manifest.json');

// Copiar package.json raíz
fs.copyFileSync(
  path.join(rootDir, 'package.json'),
  path.join(bundleDir, 'package.json')
);
console.log('  ✓ package.json');

// Copiar contenido de dist/ a server/
const copyRecursive = (src, dest) => {
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
};

copyRecursive(distDir, serverDir);
console.log('  ✓ Código compilado (dist/ -> server/)');

// Copiar package.json a server/
fs.copyFileSync(
  path.join(rootDir, 'package.json'),
  path.join(serverDir, 'package.json')
);
console.log('  ✓ package.json (server/)');

console.log('✅ Archivos copiados\n');

// 4. Instalar dependencias de producción
console.log('📦 Paso 4: Instalando dependencias de producción...');
process.chdir(serverDir);
try {
  execSync('npm install --production --no-package-lock', { stdio: 'inherit' });
  console.log('✅ Dependencias instaladas\n');
} catch (error) {
  console.error('❌ Error instalando dependencias:', error.message);
  process.exit(1);
}

// 5. Crear archivo .mcpb (ZIP)
console.log('🗜️  Paso 5: Creando archivo .mcpb...');
process.chdir(bundleDir);

// Leer el nombre del manifest
const manifestPath = path.join(bundleDir, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
const outputName = `${manifest.name}-${manifest.version}.mcpb`;
const outputPath = path.join(rootDir, outputName);

// Eliminar .mcpb anterior si existe
if (fs.existsSync(outputPath)) {
  fs.unlinkSync(outputPath);
}

try {
  // Usar zip nativo
  execSync(`zip -r "${outputPath}" *`, { stdio: 'inherit' });
  console.log(`✅ Archivo creado: ${outputName}\n`);
} catch (error) {
  console.error('❌ Error creando archivo ZIP:', error.message);
  console.log('\nIntenta manualmente:');
  console.log(`cd ${bundleDir}`);
  console.log(`zip -r ../${outputName} *`);
  process.exit(1);
}

// 6. Limpiar directorio bundle
console.log('🧹 Paso 6: Limpiando archivos temporales...');
process.chdir(rootDir);
fs.rmSync(bundleDir, { recursive: true, force: true });
console.log('✅ Limpieza completada\n');

// 7. Mostrar resumen
console.log('═══════════════════════════════════════════════');
console.log('🎉 ¡Empaquetado completado exitosamente!');
console.log('═══════════════════════════════════════════════');
console.log(`\n📦 Archivo: ${outputName}`);
console.log(`📂 Ubicación: ${rootDir}`);
console.log(`📏 Tamaño: ${(fs.statSync(outputPath).size / 1024 / 1024).toFixed(2)} MB`);
console.log('\n💡 Próximos pasos:');
console.log('   1. Instala el .mcpb en Claude Desktop');
console.log('   2. Configura las variables de entorno');
console.log('   3. ¡Empieza a usar tu servidor MCP!\n');
