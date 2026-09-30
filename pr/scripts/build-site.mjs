import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'public');

const required = name => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Variável obrigatória ausente: ${name}`);
  return value;
};

const environment = required('COURSE_ENVIRONMENT');
if (!['production', 'preview'].includes(environment)) {
  throw new Error('COURSE_ENVIRONMENT deve ser production ou preview.');
}

const validHttpsUrl = name => {
  const value = required(name);
  let url;
  try { url = new URL(value); } catch { throw new Error(`${name} deve ser uma URL válida.`); }
  if (url.protocol !== 'https:') throw new Error(`${name} deve usar HTTPS em ${environment}.`);
  return url.href.replace(/\/$/, '');
};

const publicKey = required('PUBLIC_SUPABASE_ANON_KEY');
if (publicKey.length < 20 || /COLE_|SEU_PROJETO|EXEMPLO/i.test(publicKey)) {
  throw new Error('PUBLIC_SUPABASE_ANON_KEY ainda não contém uma chave pública válida.');
}

const whatsappNumber = required('PUBLIC_WHATSAPP_NUMBER');
if (!/^55\d{10,11}$/.test(whatsappNumber)) {
  throw new Error('PUBLIC_WHATSAPP_NUMBER deve conter somente DDI, DDD e número.');
}

const config = {
  environment,
  apiUrl: validHttpsUrl('PUBLIC_API_URL'),
  siteUrl: validHttpsUrl('PUBLIC_SITE_URL'),
  courseId: process.env.PUBLIC_COURSE_ID?.trim() || '4b39feb9-0a46-41a7-90f7-cb14d5bb91a1',
  supabaseUrl: validHttpsUrl('PUBLIC_SUPABASE_URL'),
  supabaseAnonKey: publicKey,
  courseSlug: process.env.PUBLIC_COURSE_SLUG?.trim() || 'guitarra-essencial',
  whatsappNumber
};

const staticFiles = [
  'index.html', 'style.css', 'responsive.css', 'script.js', 'booking-time.js',
  'curso.html', 'curso.css', 'curso.js',
  'aluno.html', 'aluno.js', 'admin.html', 'admin.js'
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await Promise.all(staticFiles.map(file => cp(resolve(root, file), resolve(output, file))));
await writeFile(
  resolve(output, 'course-config.js'),
  `// Gerado no build. Não editar manualmente.\nwindow.COURSE_CONFIG = Object.freeze(${JSON.stringify(config, null, 2)});\n`,
  'utf8'
);

console.log(`Site ${environment} gerado em ${output}`);
