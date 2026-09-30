import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative } from 'node:path';

const root = process.cwd();
const skippedDirectories = new Set(['.git', 'node_modules', 'public', 'target', '.codex-tools']);
const files = [];

function collect(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (skippedDirectories.has(entry.name) || entry.name.startsWith('.git-codex')) continue;
      collect(join(directory, entry.name));
      continue;
    }
    const file = join(directory, entry.name);
    const relativeFile = relative(root, file).replaceAll('\\', '/');
    const name = basename(file);
    if ((name === '.env' || name.startsWith('.env.') || name.endsWith('.env')) && !name.endsWith('.example')) continue;
    files.push(relativeFile);
  }
}

collect(root);

const textExtensions = /\.(?:html?|css|js|mjs|ts|json|ya?ml|toml|md|sql|properties|example|gitignore|dockerignore)$/i;
const findings = [];
const add = (file, label) => findings.push(`${file}: ${label}`);

for (const file of files) {
  if (!textExtensions.test(file) || statSync(file).size > 1_000_000) continue;
  const text = readFileSync(file, 'utf8');

  if (/\b(?:APP_USR|TEST)-[A-Za-z0-9_-]{20,}\b/.test(text)) add(file, 'possível access token do Mercado Pago');
  if (/\bsb_secret_[A-Za-z0-9_-]{16,}\b/.test(text)) add(file, 'possível chave secreta do Supabase');
  if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text)) add(file, 'chave privada');

  for (const match of text.matchAll(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g)) {
    try {
      const payload = JSON.parse(Buffer.from(match[0].split('.')[1], 'base64url').toString('utf8'));
      if (payload.role === 'service_role') add(file, 'JWT service_role do Supabase');
    } catch {}
  }

  const assignment = /\b(MERCADO_PAGO_ACCESS_TOKEN|MERCADO_PAGO_WEBHOOK_SECRET|SUPABASE_SERVICE_ROLE_KEY|DATABASE_PASSWORD|JWT_SECRET)[ \t]*=[ \t]*([^\s#]*)/g;
  for (const match of text.matchAll(assignment)) {
    const value = match[2].replace(/^['"]|['"]$/g, '');
    if (value && !/[<$]|COLE|EXEMPLO|Deno\.env|process\.env/i.test(value)) {
      add(file, `${match[1]} possui valor literal`);
    }
  }
}

const browserFiles = ['course-config.js', 'script.js', 'curso.js', 'aluno.js', 'admin.js'];
for (const file of browserFiles) {
  const text = readFileSync(file, 'utf8');
  if (/MERCADO_PAGO_ACCESS_TOKEN|MERCADO_PAGO_WEBHOOK_SECRET|SUPABASE_SERVICE_ROLE_KEY|DATABASE_PASSWORD|JWT_SECRET/.test(text)) {
    add(file, 'nome de segredo reservado apareceu no frontend');
  }
}

if (findings.length) {
  console.error(`Verificação de segredos falhou:\n- ${[...new Set(findings)].join('\n- ')}`);
  process.exit(1);
}

console.log(`Verificação de segredos concluída em ${files.length} arquivos.`);
