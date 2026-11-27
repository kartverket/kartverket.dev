import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { CatalogClient } from '@backstage/catalog-client';
import express from 'express';
import { jwtDecode } from 'jwt-decode';

const CATALOG_BATCH_SIZE = 500;
export const CATALOG_READ_ROLE = 'Catalog.Read';

type EntraClaims = {
  roles?: unknown;
  scp?: unknown;
  idtyp?: unknown;
};

/**
 * Only Entra ID app-only tokens (client credentials) carrying the
 * Catalog.Read app role may call the endpoint. Delegated user tokens carry
 * `scp`, so they are rejected even if the user has been assigned the role.
 */
export function isCatalogReaderToken(token: string | undefined): boolean {
  if (!token) {
    return false;
  }
  let claims: EntraClaims;
  try {
    claims = jwtDecode<EntraClaims>(token);
  } catch {
    return false;
  }
  if (claims.scp !== undefined) {
    return false;
  }
  if (claims.idtyp !== undefined && claims.idtyp !== 'app') {
    return false;
  }
  return (
    Array.isArray(claims.roles) && claims.roles.includes(CATALOG_READ_ROLE)
  );
}

function getBearerToken(request: express.Request): string | undefined {
  const match = request.headers.authorization?.match(/^Bearer\s+(\S+)$/i);
  return match?.[1];
}

function getRepository(annotations: Record<string, string> | undefined) {
  const projectSlug = annotations?.['github.com/project-slug'];
  if (projectSlug) {
    return projectSlug;
  }

  const location = annotations?.['backstage.io/managed-by-location'];
  if (!location?.startsWith('url:')) {
    return null;
  }

  const target = location.slice('url:'.length);
  if (!URL.canParse(target)) {
    return null;
  }

  const url = new URL(target);
  const [, owner, repo] = url.pathname.split('/');
  return owner && repo ? `${owner}/${repo}` : null;
}

export const catalogIntegrationPlugin = createBackendPlugin({
  pluginId: 'catalog-integration',
  register(env) {
    env.registerInit({
      deps: {
        httpRouter: coreServices.httpRouter,
        httpAuth: coreServices.httpAuth,
        auth: coreServices.auth,
        discovery: coreServices.discovery,
        logger: coreServices.logger,
      },
      async init({ httpRouter, httpAuth, auth, discovery, logger }) {
        const catalogApi = new CatalogClient({ discoveryApi: discovery });
        const router = express.Router();

        router.get('/components', async (request, response) => {
          let credentials;
          try {
            credentials = await httpAuth.credentials(request, {
              allow: ['service'],
            });
          } catch {
            response.status(403).json({
              error: { name: 'NotAllowedError', message: 'Forbidden' },
            });
            return;
          }

          // The Backstage JWKS handler has already verified signature, issuer
          // and audience of this bearer token; here we check the app role.
          if (
            !credentials.principal.subject.startsWith('external:') ||
            !isCatalogReaderToken(getBearerToken(request))
          ) {
            logger.warn('Catalog integration request denied', {
              subject: credentials.principal.subject,
            });
            response.status(403).json({
              error: { name: 'NotAllowedError', message: 'Forbidden' },
            });
            return;
          }

          try {
            const { token } = await auth.getPluginRequestToken({
              onBehalfOf: await auth.getOwnServiceCredentials(),
              targetPluginId: 'catalog',
            });

            const items: {
              repository: string | null;
              componentName: string;
              owner: string;
              type: string;
            }[] = [];
            let offset = 0;
            let hasMore = true;

            while (hasMore) {
              const result = await catalogApi.getEntities(
                {
                  filter: { kind: 'Component' },
                  fields: [
                    'metadata.name',
                    'spec.type',
                    'metadata.annotations',
                    'spec.owner',
                  ],
                  limit: CATALOG_BATCH_SIZE,
                  offset,
                },
                { token },
              );

              items.push(
                ...result.items.map(entity => ({
                  repository: getRepository(entity.metadata.annotations),
                  componentName: entity.metadata.name,
                  type:
                    typeof entity.spec?.type === 'string'
                      ? entity.spec.type
                      : 'unknown',
                  owner:
                    typeof entity.spec?.owner === 'string'
                      ? entity.spec.owner
                      : 'unknown',
                })),
              );

              hasMore = result.items.length === CATALOG_BATCH_SIZE;
              offset += result.items.length;
            }

            response.json({
              componentCount: items.length,
              items,
            });
          } catch (error) {
            const message =
              error instanceof Error ? error.message : String(error);
            logger.error('Catalog integration request failed', {
              error: message,
            });
            response.status(500).json({
              error: {
                name: 'CatalogIntegrationError',
                message: 'Catalog integration request failed',
              },
            });
          }
        });
        httpRouter.use(router);
      },
    });
  },
});
