# Ambientes e variáveis

O projeto usa três ambientes isolados. Nunca reutilize tokens do Mercado Pago ou o segredo do webhook entre preview e produção.

| Ambiente | Frontend | Supabase | Mercado Pago |
| --- | --- | --- | --- |
| Local | `course-config.js` e `supabase/functions/.env` | Supabase local ou projeto de teste | credenciais `TEST-` |
| Preview | serviço de preview e projeto Supabase de preview | banco e Edge Functions de preview | credenciais de teste próprias |
| Produção | serviço oficial e projeto Supabase de produção | banco e Edge Functions oficiais | credenciais de produção |

## O que pode chegar ao navegador

Estas variáveis são públicas e o build as grava no `public/course-config.js`:

- `PUBLIC_SUPABASE_URL`
- `PUBLIC_SUPABASE_ANON_KEY` — chave pública/anon; a segurança dos dados continua nas políticas RLS
- `PUBLIC_API_URL`
- `PUBLIC_SITE_URL`
- `PUBLIC_WHATSAPP_NUMBER`
- `PUBLIC_COURSE_ID` e `PUBLIC_COURSE_SLUG` (opcionais)

O build aceita somente `COURSE_ENVIRONMENT=production` ou `preview`, exige HTTPS e falha se uma variável obrigatória estiver ausente. Use os modelos:

- `config/frontend.production.env.example`
- `config/frontend.preview.env.example`

No Render, cadastre as variáveis em **Environment** no serviço estático correspondente. O `render.yaml` declara os nomes de produção com `sync: false`, portanto os valores ficam no painel e não no Git. Em Blueprints já existentes, o Render não preenche novas variáveis `sync: false` automaticamente: cadastre-as manualmente antes do próximo deploy.

Os previews automáticos estão desativados de propósito. Crie um serviço estático separado para preview, apontado para a branch de trabalho, e cadastre nele somente os valores do modelo de preview. Assim um preview nunca herda silenciosamente o Supabase ou a API de produção.

## Segredos das Edge Functions

Estes valores são exclusivos do servidor e nunca podem usar o prefixo `PUBLIC_` nem aparecer em `course-config.js`:

- `MERCADO_PAGO_ACCESS_TOKEN`
- `MERCADO_PAGO_WEBHOOK_SECRET`
- `SITE_URL`
- `MERCADO_PAGO_WEBHOOK_TOLERANCE_SECONDS` (opcional; padrão: 300)

O Supabase fornece automaticamente `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` às Edge Functions. Não copie a `service_role` para o frontend.

Crie dois arquivos locais a partir de `supabase/functions/.env.example`:

```text
supabase/functions/.env.preview
supabase/functions/.env.production
```

Eles são ignorados pelo Git. Preencha cada arquivo com as credenciais do ambiente correspondente e envie os segredos ao projeto correto:

```bash
supabase secrets set --env-file supabase/functions/.env.preview --project-ref REF_DO_PREVIEW
supabase secrets set --env-file supabase/functions/.env.production --project-ref REF_DA_PRODUCAO
supabase secrets list --project-ref REF_DO_PREVIEW
supabase secrets list --project-ref REF_DA_PRODUCAO
```

Em `SITE_URL`, informe a URL exata daquele frontend: preview no projeto de preview e domínio oficial no projeto de produção. Publique as funções separadamente com o `--project-ref` correspondente.

## Backend Java

No serviço Java, mantenha no painel do provedor:

- `DATABASE_URL`, `DATABASE_USER` e `DATABASE_PASSWORD`
- `JWT_SECRET`
- `APP_ALLOWED_ORIGINS` — URL exata do frontend daquele ambiente
- `VIDEO_STORAGE_PATH`

O `render.yaml` gera `JWT_SECRET` e referencia as credenciais do Postgres sem gravá-las no repositório. `APP_ALLOWED_ORIGINS` usa `sync: false` e deve ser preenchida manualmente.

## Verificações antes de enviar código

```bash
npm run check:secrets
npm test
```

`check:secrets` examina os arquivos versionados e bloqueia tokens do Mercado Pago, chaves `service_role`, chaves privadas e valores literais nas principais variáveis secretas.
